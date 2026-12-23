/** Small seeded PRNG (mulberry32): the same seed always gives the same collage, so "Shuffle Layout" is just a new seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Whole-degree tilt in [-6, 6] (the blueprint's overlap range). */
export const tilt = (r: () => number) => Math.round(r() * 12) - 6;
export const shuffled = <T,>(arr: T[], r: () => number) => arr.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
