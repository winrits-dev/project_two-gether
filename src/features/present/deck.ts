import type { OutputId } from '../journey/readiness';

export type SlideId = 'cover' | 'ice' | 'half' | 'archetype' | 'numbers' | 'photos' | 'words' | 'vibe' | 'plan' | 'vision' | 'closing';
export type DeckOutput = OutputId | 'full';

export const SLIDE_TITLES: Record<SlideId, string> = {
  cover: 'Cover', ice: "Who's more likely…", half: 'Half & Half', archetype: 'Our archetype', numbers: 'By the numbers', photos: 'Core memories',
  words: 'Words we said', vibe: 'Vibe Check', plan: 'The plan', vision: 'Vision Board', closing: 'Our commitment',
};

const SECTIONS: Record<OutputId, SlideId[]> = {
  answers: ['ice', 'half'],
  wrapped: ['archetype', 'numbers', 'photos', 'words'],
  report: ['vibe', 'plan'],
  vision: ['vision'],
};

/** The slides, in order. One output = the cover + that output. The full deck = every output that is ready (so nothing half-empty is shown) + the closing slide. */
export function deckFor(output: DeckOutput, ready: Partial<Record<OutputId, boolean>> = { answers: true, wrapped: true, report: true, vision: true }): SlideId[] {
  if (output !== 'full') return ['cover', ...SECTIONS[output]];
  return ['cover', ...(['answers', 'wrapped', 'report', 'vision'] as OutputId[]).flatMap((id) => (ready[id] ? SECTIONS[id] : [])), 'closing'];
}
