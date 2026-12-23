import { PLAN_YEAR, REVIEW_YEAR } from '../../lib/year';
/** What each output needs before it opens, and what "ready" means for locking answers and for each step of the journey.
 *  Pure functions so the rules live in one place (and are tested). */

export const MIN_PHOTOS = 3;
export const MIN_PERSONAL_SHARE = 0.5; // share of your personal cards you must answer before you can lock

export const VIBE_MIN = 3; // rate at least 3 of the 5 areas to count as having done the Vibe Check
export const vibeCount = (a?: { vibeRatings?: Record<string, number | undefined> }) => Object.values(a?.vibeRatings ?? {}).filter((v) => v != null).length;

export type OutputId = 'answers' | 'report' | 'wrapped' | 'vision';
export interface Facts { revealed: boolean; photos: number; word: string; goals: number; vibeBoth: boolean }
export interface Need { id: 'reveal' | 'vibe' | 'photos' | 'word' | 'goal'; label: string; done: boolean; to: string; cta: string }

/** The one order everything follows: output pages, their Next buttons, the journey and the full deck. */
export const OUTPUT_ORDER: OutputId[] = ['answers', 'wrapped', 'report', 'vision'];

export const OUTPUT_INFO: Record<OutputId, { title: string; blurb: string; to: string }> = {
  answers: { title: 'Our answers', blurb: "Everything you each answered, side by side.", to: '/together' },
  report: { title: 'Blueprint Report', blurb: 'Where you align, where to talk, and a 3-tier plan.', to: '/report' },
  wrapped: { title: `${REVIEW_YEAR} Wrapped`, blurb: 'A 6-slide story of your year, made for sharing.', to: '/wrapped' },
  vision: { title: 'Vision Board', blurb: `A paper-cut collage of your ${PLAN_YEAR}, for wallpaper or print.`, to: '/vision-board' },
};

export function needsFor(id: OutputId, f: Facts): Need[] {
  const reveal: Need = { id: 'reveal', label: 'Reveal your answers together', done: f.revealed, to: '/reveal', cta: 'Go to the reveal' };
  const vibe: Need = { id: 'vibe', label: `Both of you rate at least ${VIBE_MIN} Vibe Check areas`, done: f.revealed && f.vibeBoth, to: '/cards', cta: 'Open the cards' };
  const photos: Need = { id: 'photos', label: `Pin at least ${MIN_PHOTOS} photos (${Math.min(f.photos, MIN_PHOTOS)}/${MIN_PHOTOS})`, done: f.photos >= MIN_PHOTOS, to: '/scrapbook', cta: 'Add photos' };
  const word: Need = { id: 'word', label: 'Choose your Word of the Year', done: !!f.word.trim(), to: '/plan', cta: 'Choose a word' };
  const goal: Need = { id: 'goal', label: `Add at least 1 goal to your ${PLAN_YEAR} plan`, done: f.goals >= 1, to: '/plan', cta: `Plan ${PLAN_YEAR}` };
  switch (id) {
    case 'answers': return [reveal];
    case 'report': return [reveal, vibe];
    case 'wrapped': return [reveal, photos];
    case 'vision': return [reveal, word, photos, goal];
  }
}
export const isReady = (needs: Need[]) => needs.every((n) => n.done);

export function lockRequirements(personalDone: number, personalTotal: number, vibeDone: boolean) {
  const needed = Math.ceil(personalTotal * MIN_PERSONAL_SHARE);
  const enough = personalDone >= needed;
  return { needed, enough, vibeOk: vibeDone, ok: enough && vibeDone };
}

// ---- the journey shown on Home ----
export type StepState = 'done' | 'now' | 'todo' | 'locked';
export interface Step { id: string; title: string; detail: string; state: StepState; optional?: boolean; to?: string; cta?: string }
export interface Phase { id: string; title: string; short: string; steps: Step[] }
export interface JourneyInput {
  paired: boolean; partnerName: string; status: 'in-progress' | 'ready-to-reveal' | 'revealed' | undefined;
  personalDone: number; personalTotal: number; vibeDone: boolean; realizations: number; photos: number;
  mineLocked: boolean; theirsLocked: boolean; facts: Facts;
}

/** Where a phase stands, from its steps. */
export const phaseState = (p: Phase): StepState =>
  p.steps.every((x) => x.state === 'done') ? 'done' : p.steps.some((x) => x.state === 'now') ? 'now' : p.steps.every((x) => x.state === 'locked') ? 'locked' : 'todo';
/** The phase you're in: the one holding the "now" step, else the first unfinished one. */
export const currentPhaseId = (phases: Phase[]) => (phases.find((p) => p.steps.some((x) => x.state === 'now')) ?? phases.find((p) => phaseState(p) !== 'done') ?? phases[phases.length - 1]).id; // all done: the last phase
export const doneCount = (p: Phase) => p.steps.filter((x) => x.state === 'done').length;
/** Where tapping a phase should take you: its first unfinished step with a link, else its first link. */
export const phaseTarget = (p: Phase) => (p.steps.find((x) => x.state !== 'done' && x.to) ?? p.steps.find((x) => x.to))?.to ?? '/';

export function buildJourney(j: JourneyInput): { phases: Phase[]; next: { title: string; detail: string; to?: string; cta?: string; done?: boolean } } {
  const lock = lockRequirements(j.personalDone, j.personalTotal, j.vibeDone);
  const revealed = j.status === 'revealed', readyToReveal = j.status === 'ready-to-reveal' || revealed;
  const outputs = OUTPUT_ORDER.map((id) => ({ id, needs: needsFor(id, j.facts) }));
  const planNeeds = [!j.facts.word.trim() && 'a Word of the Year', j.facts.goals < 1 && 'at least 1 goal'].filter(Boolean) as string[];
  const firstMissing = outputs.flatMap((o) => o.needs).find((n) => !n.done && n.id !== 'reveal');

  const s = (id: string, title: string, detail: string, done: boolean, extra: Partial<Step> = {}): Step => ({ id, title, detail, state: done ? 'done' : 'todo', ...extra });
  const phases: Phase[] = [
    { id: 'pair', short: 'Pair up', title: '1 · Pair up', steps: [s('pair', 'Invite your partner', j.paired ? `You're paired with ${j.partnerName}.` : 'Share your invite code.', j.paired, { to: '/', cta: 'Share the code' })] },
    { id: 'fill', short: 'Fill in', title: '2 · Fill in, privately', steps: [
      s('cards', 'Answer the cards', `${j.personalDone} of ${j.personalTotal} answered. Vibe Check ${j.vibeDone ? 'done' : 'still needed'}.`, lock.ok, { to: '/cards', cta: lock.ok ? 'Review the cards' : 'Open the cards' }),
      s('realizations', 'List your realizations', j.realizations ? `${j.realizations} listed.` : `What did ${REVIEW_YEAR} teach you? (optional)`, j.realizations > 0, { optional: true, to: '/realizations', cta: 'Add realizations' }),
      s('photos', 'Pin your favorite photos', `${j.photos} pinned. ${MIN_PHOTOS}+ are needed for Wrapped and the Vision Board.`, j.photos >= MIN_PHOTOS, { optional: true, to: '/scrapbook', cta: 'Add photos' }),
    ] },
    { id: 'reveal', short: 'Reveal', title: '3 · Lock and reveal together', steps: [
      s('lock', 'Lock your answers', j.mineLocked ? (j.theirsLocked ? 'You both locked in.' : `Waiting for ${j.partnerName} to lock theirs.`) : lock.ok ? 'Ready to lock.' : 'Finish the cards first.', j.mineLocked, { to: '/cards', cta: 'Lock my answers' }),
      s('reveal', 'Reveal at the same time', revealed ? 'Revealed! 🎉' : readyToReveal ? 'Both locked. Tap Ready to Reveal together.' : 'Opens when you both lock.', revealed, { to: '/reveal', cta: 'Go to the reveal' }),
    ] },
    { id: 'plan', short: `Plan ${PLAN_YEAR}`, title: `4 · Plan ${PLAN_YEAR} together`, steps: [s('plan', 'Plan your year together', planNeeds.length ? `Still needs: ${planNeeds.join(' and ')}. Your Vision Board is built from your plan.` : `Word chosen and ${j.facts.goals} goal${j.facts.goals > 1 ? 's' : ''} planned.`, planNeeds.length === 0, { to: '/plan', cta: `Plan ${PLAN_YEAR}` })] },
    { id: 'make', short: 'Outputs', title: '5 · Make your outputs', steps: (outputs.map(({ id, needs }): Step => {
      const info = OUTPUT_INFO[id], ready = isReady(needs), missing = needs.filter((n) => !n.done && n.id !== 'reveal');
      return { id, title: info.title, detail: !revealed ? 'Unlocks after the reveal.' : ready ? 'Ready!' : `Still needs: ${missing.map((m) => m.label.replace(/ \(\d\/\d\)/, '')).join(', ')}.`, state: ready ? 'done' as const : revealed ? 'todo' as const : 'locked' as const, to: ready || !revealed ? info.to : missing[0]?.to, cta: ready ? 'Open' : missing[0]?.cta };
    }) as Step[]).concat([{ id: 'present', title: 'Present our year', detail: revealed ? 'Show everything, slide by slide, on a laptop, TV or iPad.' : 'Unlocks after the reveal.', state: revealed ? 'todo' as const : 'locked' as const, to: '/present', cta: 'Present' }] as Step[]) },
  ];

  // The one thing to do next, in order.
  let next: ReturnType<typeof buildJourney>['next'];
  if (!j.paired) next = { title: 'Invite your partner', detail: 'Share your invite code to start.', to: '/', cta: 'Share the code' };
  else if (!lock.ok && !j.mineLocked) next = { title: 'Answer the cards', detail: !lock.vibeOk ? 'Start with the Vibe Check. It powers your match score.' : `Answer ${Math.max(0, lock.needed - j.personalDone)} more to be able to lock.`, to: '/cards', cta: 'Open the cards' };
  else if (!j.mineLocked) next = { title: 'Lock your answers', detail: 'Add realizations and photos first if you like (they can\'t be changed after the reveal).', to: '/cards', cta: 'Review & lock' };
  else if (!readyToReveal) next = { title: `Waiting for ${j.partnerName}`, detail: 'You\'re locked in. The reveal opens when they lock theirs too.' };
  else if (!revealed) next = { title: 'Reveal together', detail: 'You both locked. Tap Ready to Reveal at the same time.', to: '/reveal', cta: 'Go to the reveal' };
  else if (planNeeds.length) next = { title: `Plan ${PLAN_YEAR} together`, detail: `Add ${planNeeds.join(' and ')}. Your Vision Board is built from your plan.`, to: '/plan', cta: `Plan ${PLAN_YEAR}` };
  else if (j.facts.photos < MIN_PHOTOS) next = { title: `Pin ${MIN_PHOTOS - j.facts.photos} more photo${MIN_PHOTOS - j.facts.photos > 1 ? 's' : ''}`, detail: 'Photos unlock your Wrapped and Vision Board.', to: '/scrapbook', cta: 'Add photos' };
  else if (firstMissing) next = { title: firstMissing.label, detail: 'This unlocks your outputs.', to: firstMissing.to, cta: firstMissing.cta };
  else next = { title: 'You\'re all set 🎉', detail: 'Open your outputs, or keep your plan moving in the Tracker.', to: '/tracker', cta: 'Open the Tracker', done: true };

  // mark the first unfinished required step as "now"
  const flat = phases.flatMap((p) => p.steps);
  const nowId = !j.paired ? 'pair' : !lock.ok && !j.mineLocked ? 'cards' : !j.mineLocked ? 'lock' : !readyToReveal ? 'lock' : !revealed ? 'reveal' : planNeeds.length ? 'plan' : j.facts.photos < MIN_PHOTOS ? 'photos' : firstMissing ? outputs.find((o) => o.needs.includes(firstMissing))?.id : undefined;
  for (const st of flat) if (st.id === nowId && st.state !== 'done') st.state = 'now';
  return { phases, next };
}
