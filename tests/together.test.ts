import { describe, expect, it } from 'vitest';
import { absolute, compareIcebreakers } from '../src/features/together/compare';
import { isAnswered } from '../src/features/cards/cardTypes';
import type { AnswersDoc } from '../src/types';

const ans = (icebreakers: AnswersDoc['icebreakers'], rest: Partial<AnswersDoc> = {}) =>
  ({ deck: [], icebreakers, vibeRatings: {}, reflections: {}, financials: { savedAmount: null, debtStatus: '', guiltFreeBudget: null }, ...rest }) as AnswersDoc;

describe('absolute', () => {
  it('"me" is the answerer, "partner" is the other person', () => {
    expect(absolute('me', 'A')).toBe('A'); expect(absolute('partner', 'A')).toBe('B');
    expect(absolute('me', 'B')).toBe('B'); expect(absolute('partner', 'B')).toBe('A');
    expect(absolute('both', 'A')).toBe('both');
  });
});

describe('compareIcebreakers', () => {
  it('A says "me" and B says "partner" => both mean A => same', () => {
    const r = compareIcebreakers(ans({ ib1: 'me' }), ans({ ib1: 'partner' }));
    expect(r).toHaveLength(1); expect(r[0]).toMatchObject({ pa: 'A', pb: 'A', same: true });
  });
  it('A says "me" and B says "me" => each picked themselves => different', () => {
    expect(compareIcebreakers(ans({ ib2: 'me' }), ans({ ib2: 'me' }))[0].same).toBe(false);
  });
  it('"both" matches "both"; unanswered or one-sided questions are skipped', () => {
    const r = compareIcebreakers(ans({ ib3: 'both', ib4: 'me', ib6: 'me' }), ans({ ib3: 'both', ib5: 'me' }));
    expect(r.map((x) => x.q.id)).toEqual(['ib3']); expect(r[0].same).toBe(true);
  });
});

describe('isAnswered', () => {
  it('icebreaker, reflection (chips or note), vibe, money; co-op cards are null', () => {
    const a = ans({ ib1: 'both' }, { reflections: { '25-29-1': { chips: [], note: '  ' }, '25-29-2': { chips: ['x'], note: '' } }, vibeRatings: { fun: 7 } });
    expect(isAnswered('ib1', a)).toBe(true); expect(isAnswered('ib2', a)).toBe(false);
    expect(isAnswered('25-29-1', a)).toBe(false); expect(isAnswered('25-29-2', a)).toBe(true);
    expect(isAnswered('vibe', a)).toBe(true); expect(isAnswered('vibe', ans({}))).toBe(false);
    expect(isAnswered('money', ans({}, { financials: { savedAmount: 0, debtStatus: '', guiltFreeBudget: null } }))).toBe(true);
    expect(isAnswered('half', a)).toBeNull(); expect(isAnswered('coins', a)).toBeNull();
  });
});
