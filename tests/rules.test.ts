import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';

const RID = 'c1_2026';
let env: RulesTestEnvironment;

const db = (uid: string) => env.authenticatedContext(uid).firestore();
const photo = (uid: string, over: object = {}) => ({
  dataUrl: 'data:image/webp;base64,AAAA', caption: 'hi', month: '2026-01', tag: 'random',
  uploadedBy: uid, frameStyle: 'polaroid', rotation: 3, createdAt: new Date(), ...over,
});

async function seed(status = 'in-progress', submitted = false, ready = false) {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore();
    for (const [u, role] of [['alice', 'user'], ['bob', 'user'], ['carol', 'user'], ['dev', 'developer'], ['devpartner', 'developer']])
      await setDoc(doc(d, 'users', u), { role, coupleId: null });
    await setDoc(doc(d, 'couples/c1'), { inviteCode: 'ABC123', partnerIds: ['alice', 'bob'], partnerNames: {} });
    await setDoc(doc(d, 'couples/c2'), { inviteCode: 'XYZ789', partnerIds: ['devpartner', 'carol'], partnerNames: {} });
    await setDoc(doc(d, 'couples/solo'), { inviteCode: 'SOLO11', partnerIds: ['alice'], partnerNames: {} });
    await setDoc(doc(d, 'yearReviews', RID), { status, year: 2026 });
    await setDoc(doc(d, 'yearReviews/c2_2026'), { status: 'in-progress', year: 2026 });
    for (const u of ['alice', 'bob']) {
      await setDoc(doc(d, `yearReviews/${RID}/partners/${u}`), { submitted, lockedRevealReady: ready, currentCardIndex: 1 });
      await setDoc(doc(d, `yearReviews/${RID}/answers/${u}`), { reflections: { q1: { chips: ['x'], note: u } } });
    }
    await setDoc(doc(d, `yearReviews/${RID}/photos/slot-01`), photo('alice'));
    await setDoc(doc(d, 'goals2027/c1'), { checkIns: {} });
    await setDoc(doc(d, 'goals2027/c1/items/g1'), { title: 'x' });
    await setDoc(doc(d, 'analytics/summary'), { totalUsers: 5, totalPhotosStored: 0 });
    await setDoc(doc(d, 'analyticsDaily/2026-12-01'), { visits: 3 });
    await setDoc(doc(d, 'tipsLibrary/t0'), { active: false, title: 'draft' });
    await setDoc(doc(d, 'feedback/f1'), { uid: null, category: 'bug', message: 'm', status: 'new' });
  });
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'two-gether-test',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => seed());

describe('blind answers', () => {
  it('partner cannot read the other answers while in-progress', async () => {
    await assertFails(getDoc(doc(db('bob'), `yearReviews/${RID}/answers/alice`)));
    await assertSucceeds(getDoc(doc(db('bob'), `yearReviews/${RID}/answers/bob`)));
  });
  it('partner can read the other answers once ready-to-reveal', async () => {
    await seed('ready-to-reveal');
    await assertSucceeds(getDoc(doc(db('bob'), `yearReviews/${RID}/answers/alice`)));
  });
  it('answers are read-only after in-progress', async () => {
    await seed('ready-to-reveal');
    await assertFails(setDoc(doc(db('alice'), `yearReviews/${RID}/answers/alice`), { reflections: {} }));
  });
  it('partner presence doc is always readable by the other partner', async () => {
    await assertSucceeds(getDoc(doc(db('bob'), `yearReviews/${RID}/partners/alice`)));
  });
  it('cannot write the other partner presence doc', async () => {
    await assertFails(updateDoc(doc(db('bob'), `yearReviews/${RID}/partners/alice`), { currentCardIndex: 9 }));
  });
});

describe('developer role is blocked from private couple data', () => {
  const paths = [
    `yearReviews/${RID}`, `yearReviews/${RID}/partners/alice`, `yearReviews/${RID}/answers/alice`,
    `yearReviews/${RID}/photos/slot-01`, 'goals2027/c1', 'goals2027/c1/items/g1', 'couples/c1',
  ];
  for (const p of paths)
    it(`dev cannot read ${p}`, () => assertFails(getDoc(doc(db('dev'), p))));
  it('dev who is a partner reads only their own couple', async () => {
    await assertSucceeds(getDoc(doc(db('devpartner'), 'couples/c2')));
    await assertFails(getDoc(doc(db('devpartner'), 'couples/c1')));
    await assertFails(getDoc(doc(db('devpartner'), `yearReviews/${RID}/answers/alice`)));
  });
});

describe('photos', () => {
  const p = (id: string) => doc(db('alice'), `yearReviews/${RID}/photos/${id}`);
  it('slot-20 allowed', () => assertSucceeds(setDoc(p('slot-20'), photo('alice'))));
  it('slot-21 / slot-00 / free-form ids denied', async () => {
    await assertFails(setDoc(p('slot-21'), photo('alice')));
    await assertFails(setDoc(p('slot-00'), photo('alice')));
    await assertFails(setDoc(p('abc'), photo('alice')));
  });
  it('rotation 7, non-webp, long caption, spoofed uploader denied', async () => {
    await assertFails(setDoc(p('slot-02'), photo('alice', { rotation: 7 })));
    await assertFails(setDoc(p('slot-02'), photo('alice', { dataUrl: 'data:image/png;base64,AAAA' })));
    await assertFails(setDoc(p('slot-02'), photo('alice', { caption: 'x'.repeat(81) })));
    await assertFails(setDoc(p('slot-02'), photo('bob')));
  });
});

describe('users and role', () => {
  it('cannot create self as developer', () =>
    assertFails(setDoc(doc(db('newbie'), 'users/newbie'), { role: 'developer' })));
  it('cannot promote self by update', () =>
    assertFails(updateDoc(doc(db('alice'), 'users/alice'), { role: 'developer' })));
  it('can update own non-role fields', () =>
    assertSucceeds(updateDoc(doc(db('alice'), 'users/alice'), { ageGroup: '25-29' })));
  it('cannot read another user doc', () => assertFails(getDoc(doc(db('alice'), 'users/bob'))));
});

describe('pairing', () => {
  it('outsider can join a one-partner couple', () =>
    assertSucceeds(updateDoc(doc(db('bob'), 'couples/solo'), { partnerIds: ['alice', 'bob'] })));
  it('third user cannot join a full couple', () =>
    assertFails(updateDoc(doc(db('carol'), 'couples/c1'), { partnerIds: ['alice', 'bob', 'carol'] })));
  it('joiner cannot touch anything but membership', () =>
    assertFails(updateDoc(doc(db('bob'), 'couples/solo'), { partnerIds: ['alice', 'bob'], inviteCode: 'HACK00' })));
  it('member cannot remove partner', () =>
    assertFails(updateDoc(doc(db('alice'), 'couples/c1'), { partnerIds: ['alice'] })));
  it('invite code can be fetched by exact id', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'inviteCodes/ABC123'), { coupleId: 'c1' }));
    await assertSucceeds(getDoc(doc(db('carol'), 'inviteCodes/ABC123')));
  });
});

describe('reveal gating', () => {
  const rev = (u: string) => doc(db(u), `yearReviews/${RID}`);
  it('cannot go ready-to-reveal unless both submitted', () =>
    assertFails(updateDoc(rev('alice'), { status: 'ready-to-reveal' })));
  it('can go ready-to-reveal when both submitted', async () => {
    await seed('in-progress', true);
    await assertSucceeds(updateDoc(rev('alice'), { status: 'ready-to-reveal' }));
  });
  it('cannot go revealed unless both lockedRevealReady', async () => {
    await seed('ready-to-reveal', true, false);
    await assertFails(updateDoc(rev('alice'), { status: 'revealed' }));
  });
  it('can reveal when both ready; cannot go backwards', async () => {
    await seed('ready-to-reveal', true, true);
    await assertSucceeds(updateDoc(rev('alice'), { status: 'revealed' }));
    await assertFails(updateDoc(rev('alice'), { status: 'in-progress' }));
  });
});

describe('feedback, errors, config, tips', () => {
  const fb = (over: object = {}) => ({ uid: null, category: 'bug', message: 'm', status: 'new', ...over });
  it('anonymous or own-uid feedback ok; spoofed uid denied', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'feedback/a'), fb()));
    await assertSucceeds(setDoc(doc(db('alice'), 'feedback/b'), fb({ uid: 'alice' })));
    await assertFails(setDoc(doc(db('alice'), 'feedback/c'), fb({ uid: 'bob' })));
  });
  it('users cannot read feedback; dev can update status only', async () => {
    await assertFails(getDoc(doc(db('alice'), 'feedback/f1')));
    await assertSucceeds(updateDoc(doc(db('dev'), 'feedback/f1'), { status: 'fixed' }));
    await assertFails(updateDoc(doc(db('dev'), 'feedback/f1'), { message: 'edited' }));
  });
  it('only dev writes appConfig and tips; everyone authed reads', async () => {
    await assertFails(setDoc(doc(db('alice'), 'appConfig/global'), { bannerActive: true }));
    await assertSucceeds(setDoc(doc(db('dev'), 'appConfig/global'), { bannerActive: true }));
    await assertSucceeds(getDoc(doc(db('alice'), 'appConfig/global')));
    await assertFails(setDoc(doc(db('alice'), 'tipsLibrary/t1'), { active: true }));
    await assertSucceeds(setDoc(doc(db('dev'), 'tipsLibrary/t1'), { active: true }));
  });
  it('error logs: users create, only dev reads', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'errorLogs/e1'), { message: 'm', route: '/' }));
    await assertFails(getDoc(doc(db('alice'), 'errorLogs/e1')));
    await assertSucceeds(getDoc(doc(db('dev'), 'errorLogs/e1')));
  });
});

describe('analytics counters', () => {
  const sum = (u: string) => doc(db(u), 'analytics/summary');
  it('+1 allowed, +2 denied, unknown field denied', async () => {
    await assertSucceeds(updateDoc(sum('alice'), { totalUsers: 6 }));
    await assertFails(updateDoc(sum('alice'), { totalUsers: 8 }));
    await assertFails(updateDoc(sum('alice'), { hacked: 1 }));
  });
  it('non-dev cannot read; dev can', async () => {
    await assertFails(getDoc(sum('alice')));
    await assertSucceeds(getDoc(sum('dev')));
  });
  it('daily doc may start at <=1 only', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), 'analyticsDaily/2026-12-22'), { visits: 1 }));
    await assertFails(setDoc(doc(db('alice'), 'analyticsDaily/2026-12-23'), { visits: 500 }));
  });
});

describe('zero-knowledge: what a developer can and cannot reach', () => {
  const list = (u: string, path: string) => getDocs(collection(db(u), path));
  it('dev cannot read any user profile (emails) or list users', async () => {
    await assertFails(getDoc(doc(db('dev'), 'users/alice')));
    await assertFails(list('dev', 'users'));
  });
  it('dev cannot list couples, reviews, or any private subcollection', async () => {
    await assertFails(list('dev', 'couples'));
    await assertFails(list('dev', 'yearReviews'));
    for (const sub of ['partners', 'answers', 'photos', 'coop', 'nudges']) await assertFails(list('dev', `yearReviews/${RID}/${sub}`));
    await assertFails(list('dev', 'goals2027/c1/items'));
  });
  it('dev can read counters, daily stats, feedback, error logs, tips and config', async () => {
    await assertSucceeds(getDoc(doc(db('dev'), 'analytics/summary')));
    await assertSucceeds(list('dev', 'analyticsDaily'));
    await assertSucceeds(list('dev', 'feedback'));
    await assertSucceeds(list('dev', 'tipsLibrary'));
  });
  it('regular users cannot read analytics, daily stats, feedback or error logs', async () => {
    await assertFails(list('alice', 'analyticsDaily'));
    await assertFails(list('alice', 'feedback'));
    await assertFails(list('alice', 'errorLogs'));
  });
  it('dev can create the analytics summary; regular users cannot', async () => {
    await env.withSecurityRulesDisabled((c) => import('firebase/firestore').then(({ deleteDoc }) => deleteDoc(doc(c.firestore(), 'analytics/summary'))));
    await assertFails(setDoc(doc(db('alice'), 'analytics/summary'), { totalUsers: 1 }));
    await assertSucceeds(setDoc(doc(db('dev'), 'analytics/summary'), { totalUsers: 0, totalPhotosStored: 0 }));
  });
  it('regular users read tips, including inactive ones, but cannot edit them', async () => {
    await assertSucceeds(getDoc(doc(db('alice'), 'tipsLibrary/t0')));
    await assertFails(updateDoc(doc(db('alice'), 'tipsLibrary/t0'), { active: true }));
  });
});

describe('queries the app actually runs (partners must be able to list their own data)', () => {
  const list = (u: string, path: string) => getDocs(collection(db(u), path));
  it('partner lists partners, photos, goal items', async () => {
    await assertSucceeds(list('alice', `yearReviews/${RID}/partners`));
    await assertSucceeds(list('bob', `yearReviews/${RID}/photos`));
    await assertSucceeds(list('alice', 'goals2027/c1/items'));
  });
  it('partner can merge-write shared coop and goals docs', async () => {
    await assertSucceeds(setDoc(doc(db('alice'), `yearReviews/${RID}/coop/halfAndHalf`), { aStart: 'x' }, { merge: true }));
    await assertSucceeds(setDoc(doc(db('bob'), 'goals2027/c1'), { funBudgetSplit: { travel: 5 } }, { merge: true }));
  });
  it('an outsider cannot list or write any of it', async () => {
    await assertFails(list('carol', `yearReviews/${RID}/photos`));
    await assertFails(setDoc(doc(db('carol'), 'goals2027/c1'), { funBudgetSplit: { travel: 5 } }, { merge: true }));
  });
});

describe('realizations live in the blind answers doc', () => {
  const rz = (n: number) => Array.from({ length: n }, (_, i) => ({ id: 'r' + i, text: 'we learned ' + i, tag: 'lesson' }));
  const ans = (u: string) => doc(db(u), `yearReviews/${RID}/answers/${u}`);
  it('up to 10 allowed, 11 denied', async () => {
    await assertSucceeds(setDoc(ans('alice'), { realizations: rz(10) }));
    await assertFails(setDoc(ans('alice'), { realizations: rz(11) }));
  });
  it('partner cannot read them while in-progress, can after reveal', async () => {
    await assertSucceeds(setDoc(ans('alice'), { realizations: rz(2) }));
    await assertFails(getDoc(ans('alice')).then(() => getDoc(doc(db('bob'), `yearReviews/${RID}/answers/alice`))));
    await seed('revealed');
    await assertSucceeds(getDoc(doc(db('bob'), `yearReviews/${RID}/answers/alice`)));
  });
  it('cannot add realizations after the review leaves in-progress', async () => {
    await seed('ready-to-reveal');
    await assertFails(setDoc(ans('alice'), { realizations: rz(1) }));
  });
});

describe('developer partner (no special write access any more)', () => {
  const C2 = 'c2_2026';
  it('a developer who is a partner can only write their own data, not the other partner’s or the status', async () => {
    const d = db('devpartner');
    await assertFails(setDoc(doc(d, `yearReviews/${C2}/answers/carol`), { reflections: {} }));
    await assertFails(setDoc(doc(d, `yearReviews/${C2}/partners/carol`), { submitted: true, lockedRevealReady: true }));
    await assertFails(updateDoc(doc(d, `yearReviews/${C2}`), { status: 'revealed' }));
  });
  it('a normal partner still cannot write the other partner’s data', async () => {
    await assertFails(setDoc(doc(db('alice'), `yearReviews/${RID}/answers/bob`), { reflections: {} }));
    await assertFails(setDoc(doc(db('alice'), `yearReviews/${RID}/partners/bob`), { submitted: true }));
    await assertFails(updateDoc(doc(db('alice'), `yearReviews/${RID}`), { status: 'revealed' }));
  });
  it('the developer exception does not reach other couples, and a developer outside the couple gets nothing', async () => {
    await assertFails(setDoc(doc(db('devpartner'), `yearReviews/${RID}/answers/bob`), { reflections: {} }));
    await assertFails(updateDoc(doc(db('devpartner'), `yearReviews/${RID}`), { status: 'revealed' }));
    await assertFails(setDoc(doc(db('dev'), `yearReviews/${C2}/answers/carol`), { reflections: {} }));
    await assertFails(updateDoc(doc(db('dev'), `yearReviews/${C2}`), { status: 'revealed' }));
  });
});
