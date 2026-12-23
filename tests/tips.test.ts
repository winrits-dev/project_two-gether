import { describe, expect, it } from 'vitest';
import { SEED_TIPS } from '../src/content/seedTips';
import { toPrefill, visibleTips, type Tip } from '../src/features/learn/tips';

const tips: Tip[] = SEED_TIPS.map((t, i) => ({ ...t, id: String(i) }));

describe('visibleTips', () => {
  it('filters by age group and category', () => {
    const r = visibleTips(tips, '36+', 'money');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((t) => t.category === 'money' && t.ageGroups.includes('36+'))).toBe(true);
  });
  it('all/all returns everything; every age group has tips', () => {
    expect(visibleTips(tips, 'all', 'all')).toHaveLength(tips.length);
    for (const a of ['18-24', '25-29', '30-35', '36+'] as const) expect(visibleTips(tips, a, 'all').length).toBeGreaterThan(2);
  });
});

describe('toPrefill', () => {
  it('maps tip categories to goal categories and caps the title at 80 chars', () => {
    expect(toPrefill({ ...tips[0], category: 'money' }).category).toBe('savings');
    expect(toPrefill({ ...tips[0], category: 'relationship' }).category).toBe('us');
    expect(toPrefill({ ...tips[0], title: 'x'.repeat(200) }).title).toHaveLength(80);
  });
  it('every seed tip has a title within the goal limit', () => {
    expect(SEED_TIPS.every((t) => t.title.length <= 80 && t.body.length > 20)).toBe(true);
  });
});
