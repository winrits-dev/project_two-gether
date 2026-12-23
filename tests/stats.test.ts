import { describe, expect, it } from 'vitest';
import { coupleStats } from '../src/features/reveal/stats';
import type { AnswersDoc } from '../src/types';

const ans = (vibeRatings: AnswersDoc['vibeRatings']) => ({ vibeRatings }) as AnswersDoc;

describe('coupleStats', () => {
  it('identical ratings score 100', () => {
    const v = { romance: 7, comms: 7, fun: 7, health: 7, money: 7 };
    expect(coupleStats(ans(v), ans(v)).matchScore).toBe(100);
  });
  it('maximum gap scores 0', () => {
    const lo = { romance: 1, comms: 1, fun: 1, health: 1, money: 1 };
    const hi = { romance: 10, comms: 10, fun: 10, health: 10, money: 10 };
    expect(coupleStats(ans(lo), ans(hi)).matchScore).toBe(0);
  });
  it('averages the gap: 1.5 points apart on average => 83', () => {
    expect(coupleStats(ans({ romance: 5, comms: 5 }), ans({ romance: 6, comms: 7 })).matchScore).toBe(83);
  });
  it('archetype follows the highest combined category', () => {
    const s = coupleStats(ans({ romance: 5, fun: 9 }), ans({ romance: 6, fun: 8 }));
    expect(s.top?.key).toBe('fun');
    expect(s.archetype).toBe('The Chaos Co-pilots');
  });
  it('no shared ratings => null score, mystery archetype', () => {
    const s = coupleStats(ans({ romance: 5 }), ans({}));
    expect(s.matchScore).toBeNull();
    expect(s.archetype).toBe('The Mystery Duo');
  });
});
