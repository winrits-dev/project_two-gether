import { ICEBREAKERS } from '../../content/questions';
import type { AnswersDoc, Who } from '../../types';

export type Side = 'A' | 'B';
/** Answers are stored relative to whoever gave them ("me" / "partner"); compare them as absolute people. */
export const absolute = (w: Who, owner: Side): Side | 'both' => (w === 'both' ? 'both' : w === 'me' ? owner : owner === 'A' ? 'B' : 'A');

/** Only the "who's more likely" questions both partners answered (shuffles mean the decks can differ). */
export function compareIcebreakers(a?: AnswersDoc, b?: AnswersDoc) {
  return ICEBREAKERS.flatMap((q) => {
    const x = a?.icebreakers[q.id], y = b?.icebreakers[q.id];
    if (!x || !y) return [];
    const pa = absolute(x, 'A'), pb = absolute(y, 'B');
    return [{ q, pa, pb, same: pa === pb }];
  });
}
