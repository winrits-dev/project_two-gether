import { describe, expect, it } from 'vitest';
import { badge, buildPlan } from '../src/features/report/plan';

describe('badge', () => {
  it.each([
    [7, 8, 'strong'], [6, 6, 'strong'], [5, 5, 'check'], [8, 5, 'check'], [9, 4, 'gap'], [3, 8, 'gap'], [2, 3, 'gap'], [4, 4, 'gap'],
  ])('%i vs %i is %s', (a, b, tone) => expect(badge(a, b)).toBe(tone));
});

describe('buildPlan', () => {
  const rows = [
    { key: 'romance' as const, a: 9, b: 8 }, { key: 'comms' as const, a: 3, b: 8 }, { key: 'fun' as const, a: 5, b: 6 },
    { key: 'health' as const, a: 8, b: 8 }, { key: 'money' as const, a: 7, b: 7 },
  ];
  it('puts gaps in Priority 1 (Q1), check-ins in Priority 2, strong + top coin buckets in Priority 3', () => {
    const p = buildPlan(rows, { travel: 40, dates: 30, gifts: 10, hobbies: 0, staycations: 20 });
    expect(p.p1.map((x) => x.title)).toEqual(['Talk it out, kindly']);
    expect(p.p1[0]).toMatchObject({ priority: 'p1-immediate', quarter: 'Q1' });
    expect(p.p2.map((x) => x.title)).toEqual(['Protect our fun time']);
    expect(p.p3.map((x) => x.title)).toEqual(['Celebrate what works in romance', 'Stay strong together', 'Take our big trip', 'Date-night budget plan']);
  });
  it('works with no vibe data and no coins', () => {
    expect(buildPlan([], {})).toEqual({ p1: [], p2: [], p3: [] });
  });
});
