import { describe, expect, it } from 'vitest';
import { buildDeck, ICEBREAKERS, REFLECTIONS, REFLECTION_BY_ID } from '../src/content/questions';

const ids = (d: string[], prefix: (x: string) => boolean) => d.filter(prefix);
const ice = (d: string[]) => ids(d, (x) => x.startsWith('ib')), refl = (d: string[]) => ids(d, (x) => !!REFLECTION_BY_ID[x]);

describe('question bank', () => {
  it('is big enough to rotate: 20 icebreakers and 20 reflections per age group, all ids unique', () => {
    expect(ICEBREAKERS).toHaveLength(20);
    for (const list of Object.values(REFLECTIONS)) expect(list).toHaveLength(20);
    expect(new Set(Object.values(REFLECTIONS).flat().map((x) => x.id)).size).toBe(80);
  });
});

describe('buildDeck', () => {
  const shape = buildDeck('25-29', 'couple-a', 2026);
  it('keeps the same shape: 5 icebreakers, vibe, 5 reflections, half, money, coins', () => {
    expect(ice(shape)).toHaveLength(5); expect(refl(shape)).toHaveLength(5); expect(shape).toHaveLength(14);
    expect(shape.filter((x) => ['vibe', 'half', 'money', 'coins'].includes(x))).toEqual(['vibe', 'half', 'money', 'coins']);
  });
  it('is the same for the same couple and year', () => expect(buildDeck('25-29', 'couple-a', 2026)).toEqual(shape));
  it('both partners of a couple get the same icebreakers, even with different ages', () => expect(ice(buildDeck('18-24', 'couple-a', 2026))).toEqual(ice(shape)));
  it('gives a different set next year (no repeats for 4 years)', () => {
    const seen = [2026, 2027, 2028, 2029].map((y) => buildDeck('25-29', 'couple-a', y));
    for (const pick of [ice, refl]) expect(new Set(seen.flatMap(pick)).size).toBe(20);
    expect(ice(seen[0]).some((x) => ice(seen[1]).includes(x))).toBe(false);
  });
  it('differs between couples', () => {
    const others = ['couple-b', 'couple-c', 'couple-d'].map((c) => buildDeck('25-29', c, 2026).join());
    expect(others.some((o) => o !== shape.join())).toBe(true);
  });
});
