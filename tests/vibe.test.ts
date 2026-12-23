import { describe, expect, it } from 'vitest';
import { vibeHighlights, vibeStatus } from '../src/components/VibeCheck';

describe('vibeStatus', () => {
  it('same score is a match, one apart is aligned, two or more is a check-in with the gap', () => {
    expect(vibeStatus(0)).toEqual({ text: 'Match!', tone: 'match' });
    expect(vibeStatus(1)).toEqual({ text: 'Aligned', tone: 'aligned' });
    expect(vibeStatus(2)).toEqual({ text: 'Check in · Δ2', tone: 'check' });
    expect(vibeStatus(5).text).toBe('Check in · Δ5');
  });
});

describe('vibeHighlights', () => {
  const r = (key: string, a: number, b: number) => ({ key, a, b });
  it('closest = smallest gap (ties: the happier pillar), talk = biggest gap of 2+', () => {
    const h = vibeHighlights([r('romance', 7, 3), r('fun', 8, 8), r('money', 6, 6), r('comms', 5, 3)]);
    expect(h.closest?.key).toBe('fun');
    expect(h.talk?.key).toBe('romance');
  });
  it('nothing to talk about when every gap is 0 or 1', () => {
    expect(vibeHighlights([r('a', 5, 6), r('b', 7, 7)]).talk).toBeNull();
  });
  it('empty list has no closest', () => {
    expect(vibeHighlights([])).toEqual({ closest: undefined, talk: null });
  });
});
