import { VIBES } from '../../content/questions';
import type { AnswersDoc, VibeKey } from '../../types';

const ARCHETYPES: Record<VibeKey, string> = {
  romance: 'The Hopeless Romantics', comms: 'The Deep Talkers', fun: 'The Chaos Co-pilots',
  health: 'The Wellness Duo', money: 'The Dream Budgeters',
};

/** Match = 100 minus the mean gap between your Vibe Check ratings (max gap is 9). Archetype = the category you rated highest together. */
export function coupleStats(a?: AnswersDoc, b?: AnswersDoc) {
  const rows = VIBES.flatMap((v) => {
    const x = a?.vibeRatings?.[v.key], y = b?.vibeRatings?.[v.key];
    return x == null || y == null ? [] : [{ ...v, a: x, b: y }];
  });
  const matchScore = rows.length ? Math.round(100 - (rows.reduce((n, r) => n + Math.abs(r.a - r.b), 0) / rows.length / 9) * 100) : null;
  const top = rows.reduce<(typeof rows)[number] | null>((best, r) => (!best || r.a + r.b > best.a + best.b ? r : best), null);
  return { rows, matchScore, top, archetype: top ? ARCHETYPES[top.key] : 'The Mystery Duo' };
}
