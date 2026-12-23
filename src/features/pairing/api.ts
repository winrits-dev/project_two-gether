import { arrayUnion, collection, doc, getDoc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { bump, bumpDaily } from '../../lib/analytics';
import { REVIEW_YEAR } from '../../lib/year';
import type { CoupleDoc, InviteCodeDoc, YearReviewDoc } from '../../types';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
const genCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => ALPHABET[n % ALPHABET.length]).join('');

export async function createCouple(uid: string, name: string, lifeStage: CoupleDoc['lifeStage']) {
  let cid: string | null = null;
  // An invite-code collision makes the batch fail (codes can't be overwritten), so retry with a new code.
  for (let i = 0; i < 4 && !cid; i++) {
    const code = genCode();
    const ref = doc(collection(db, 'couples'));
    const b = writeBatch(db);
    b.set(ref, { inviteCode: code, partnerIds: [uid], partnerNames: { [uid]: name }, lifeStage, createdAt: serverTimestamp() });
    b.set(doc(db, 'inviteCodes', code), { coupleId: ref.id } satisfies InviteCodeDoc);
    b.update(doc(db, 'users', uid), { coupleId: ref.id });
    try { await b.commit(); cid = ref.id; } catch (e) { if (i === 3) throw e; }
  }
  // Needs the couple to exist first (rules read it), so it can't join the batch above.
  await setDoc(doc(db, 'yearReviews', `${cid}_${REVIEW_YEAR}`), {
    year: REVIEW_YEAR, status: 'in-progress', theme: 'cream-sage', visionBoardLayout: 'paper-cut',
    reportLayout: 'paper-cut-zine', wordOfTheYear: '', coupleMantra: '', revealCountdownAt: null,
    revealedAt: null, coupleArchetype: null,
  } satisfies YearReviewDoc);
  bump('totalCouples'); bump('soloWaitingCount'); bumpDaily('newCouples');
}

export async function joinCouple(uid: string, name: string, rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  const invite = await getDoc(doc(db, 'inviteCodes', code));
  if (!invite.exists()) throw new Error("We couldn't find that code. Double-check it?");
  const { coupleId } = invite.data() as InviteCodeDoc;
  const b = writeBatch(db);
  b.update(doc(db, 'couples', coupleId), { partnerIds: arrayUnion(uid), [`partnerNames.${uid}`]: name });
  b.update(doc(db, 'users', uid), { coupleId });
  try { await b.commit(); } catch { throw new Error('That space already has two players, or the code is invalid.'); }
  bump('soloWaitingCount', -1);
}
