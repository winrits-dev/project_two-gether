import { describe, expect, it } from 'vitest';
import { yearsFor } from '../src/lib/year';

describe('yearsFor', () => {
  it('reviews the previous year until Nov 1, then rolls over', () => {
    expect(yearsFor(new Date(2027, 9, 31))).toEqual({ review: 2026, plan: 2027 });
    expect(yearsFor(new Date(2027, 10, 1))).toEqual({ review: 2027, plan: 2028 });
    expect(yearsFor(new Date(2027, 11, 31))).toEqual({ review: 2027, plan: 2028 });
    expect(yearsFor(new Date(2028, 0, 1))).toEqual({ review: 2027, plan: 2028 });
  });
});
