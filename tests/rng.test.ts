import { describe, expect, it } from 'vitest';
import { rng, shuffled, tilt } from '../src/lib/rng';

describe('rng', () => {
  it('is deterministic per seed and differs across seeds', () => {
    expect([rng(7)(), rng(7)()]).toEqual([rng(7)(), rng(7)()]);
    expect(rng(1)()).not.toBe(rng(2)());
  });
  it('tilt stays within -6..6 and is an integer', () => {
    const r = rng(42);
    for (let i = 0; i < 2000; i++) { const t = tilt(r); expect(Number.isInteger(t) && t >= -6 && t <= 6).toBe(true); }
  });
  it('shuffled keeps every element', () => {
    expect(shuffled([1, 2, 3, 4, 5], rng(3)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
