import { describe, expect, it } from 'vitest';
import { PLAN_YEAR } from '../src/lib/year';
import { buildJourney, OUTPUT_ORDER, currentPhaseId, phaseState, phaseTarget, isReady, lockRequirements, needsFor, type Facts, type JourneyInput } from '../src/features/journey/readiness';

const facts = (o: Partial<Facts> = {}): Facts => ({ revealed: true, photos: 0, word: '', goals: 0, vibeBoth: true, ...o });
const missing = (id: Parameters<typeof needsFor>[0], f: Facts) => needsFor(id, f).filter((n) => !n.done).map((n) => n.id);

describe('what each output needs', () => {
  it('nothing opens before the reveal', () => { for (const id of ['answers', 'report', 'wrapped', 'vision'] as const) expect(missing(id, facts({ revealed: false, photos: 9, word: 'x', goals: 3 }))).toContain('reveal'); });
  it('Our answers needs only the reveal', () => expect(isReady(needsFor('answers', facts()))).toBe(true));
  it('Report needs both Vibe Checks', () => { expect(missing('report', facts({ vibeBoth: false }))).toEqual(['vibe']); expect(isReady(needsFor('report', facts()))).toBe(true); });
  it('Wrapped needs 3 photos', () => { expect(missing('wrapped', facts({ photos: 2 }))).toEqual(['photos']); expect(isReady(needsFor('wrapped', facts({ photos: 3 })))).toBe(true); });
  it('Vision Board needs a word, 3 photos and a goal', () => {
    expect(missing('vision', facts())).toEqual(['word', 'photos', 'goal']);
    expect(missing('vision', facts({ word: '  ', photos: 3, goals: 1 }))).toEqual(['word']);
    expect(isReady(needsFor('vision', facts({ word: 'BRAVE', photos: 3, goals: 1 })))).toBe(true);
  });
});

describe('lockRequirements', () => {
  it('needs the Vibe Check and half of the personal cards', () => {
    expect(lockRequirements(0, 12, false)).toMatchObject({ ok: false, needed: 6 });
    expect(lockRequirements(6, 12, false).ok).toBe(false); // vibe missing
    expect(lockRequirements(5, 12, true).ok).toBe(false); // not enough
    expect(lockRequirements(6, 12, true).ok).toBe(true);
    expect(lockRequirements(3, 5, true)).toMatchObject({ needed: 3, ok: true }); // rounds up
  });
});

const base: JourneyInput = { paired: true, partnerName: 'Leo', status: 'in-progress', personalDone: 0, personalTotal: 12, vibeDone: false, realizations: 0, photos: 0, mineLocked: false, theirsLocked: false, facts: facts({ revealed: false }) };
const stepOf = (j: JourneyInput, id: string) => buildJourney(j).phases.flatMap((p) => p.steps).find((s) => s.id === id)!;

describe('buildJourney: the next thing to do', () => {
  it('walks the couple in order', () => {
    expect(buildJourney({ ...base, paired: false }).next.title).toBe('Invite your partner');
    expect(buildJourney(base).next).toMatchObject({ title: 'Answer the cards', to: '/cards' });
    expect(buildJourney({ ...base, personalDone: 12, vibeDone: true }).next.title).toBe('Lock your answers');
    expect(buildJourney({ ...base, personalDone: 12, vibeDone: true, mineLocked: true }).next.title).toBe('Waiting for Leo');
    expect(buildJourney({ ...base, personalDone: 12, vibeDone: true, mineLocked: true, theirsLocked: true, status: 'ready-to-reveal' }).next.to).toBe('/reveal');
  });
  it('after the reveal: plan first (the vision board is built from it), then photos, then done', () => {
    const rev = { ...base, status: 'revealed' as const, personalDone: 12, vibeDone: true, mineLocked: true, theirsLocked: true };
    expect(buildJourney({ ...rev, facts: facts() }).next).toMatchObject({ to: '/plan', title: `Plan ${PLAN_YEAR} together` });
    expect(buildJourney({ ...rev, facts: facts({ word: 'BRAVE' }) }).next.detail).toContain('at least 1 goal');
    expect(buildJourney({ ...rev, facts: facts({ word: 'BRAVE', goals: 1 }) }).next.to).toBe('/scrapbook'); // then photos
    expect(buildJourney({ ...rev, facts: facts({ word: 'BRAVE', goals: 1, photos: 3 }) }).next).toMatchObject({ done: true });
  });
  it('Plan comes before Make your outputs, and the plan step needs a word AND a goal', () => {
    const titles = buildJourney(base).phases.map((p) => p.title);
    expect(titles.indexOf(`4 · Plan ${PLAN_YEAR} together`)).toBeLessThan(titles.indexOf('5 · Make your outputs'));
    const rev = { ...base, status: 'revealed' as const };
    expect(stepOf({ ...rev, facts: facts({ word: 'BRAVE' }) }, 'plan').state).not.toBe('done');
    expect(stepOf({ ...rev, facts: facts({ word: 'BRAVE', goals: 1 }) }, 'plan').state).toBe('done');
  });
  it('marks exactly one required step as "now" and keeps outputs locked until the reveal', () => {
    const j = buildJourney(base);
    expect(j.phases.flatMap((p) => p.steps).filter((s) => s.state === 'now').map((s) => s.id)).toEqual(['cards']);
    expect(['wrapped', 'vision', 'report'].map((id) => stepOf(base, id).state)).toEqual(['locked', 'locked', 'locked']);
    expect(stepOf({ ...base, status: 'revealed', facts: facts() }, 'vision').state).not.toBe('locked');
  });
  it('outputs follow one order and end with "Present our year"', () => {
    const ids = buildJourney({ ...base, status: 'revealed', facts: facts() }).phases.find((p) => p.id === 'make')!.steps.map((x) => x.id);
    expect(ids).toEqual([...OUTPUT_ORDER, 'present']);
    expect(stepOf(base, 'present').state).toBe('locked');
    expect(stepOf({ ...base, status: 'revealed', facts: facts() }, 'present')).toMatchObject({ state: 'todo', to: '/present' });
  });
  it('lists exactly what is missing on a revealed-but-empty vision board', () => {
    expect(stepOf({ ...base, status: 'revealed', facts: facts() }, 'vision').detail).toBe(`Still needs: Choose your Word of the Year, Pin at least 3 photos, Add at least 1 goal to your ${PLAN_YEAR} plan.`);
  });
});

describe('phase helpers', () => {
  const phases = buildJourney({ paired: true, partnerName: 'Leo', status: 'in-progress', personalDone: 0, personalTotal: 12, vibeDone: false, realizations: 0, photos: 0, mineLocked: false, theirsLocked: false, facts: facts({ revealed: false }) }).phases;
  it('current phase is the one with the "now" step', () => { expect(currentPhaseId(phases)).toBe('fill'); expect(phaseState(phases[0])).toBe('done'); expect(phaseState(phases[1])).toBe('now'); expect(phaseState(phases[4])).toBe('locked'); });
  it('tapping a phase goes to its first unfinished step', () => { expect(phaseTarget(phases[1])).toBe('/cards'); expect(phaseTarget(phases[3])).toBe('/plan'); });
  it('when everything is done the last phase is the current one', () => { const done = phases.map((p) => ({ ...p, steps: p.steps.map((x) => ({ ...x, state: 'done' as const })) })); expect(currentPhaseId(done)).toBe('make'); });
});
