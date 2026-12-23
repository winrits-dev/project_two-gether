import { describe, expect, it } from 'vitest';
import { estimatedMB, feedbackCsv, QUOTA_MB, sumDays } from '../src/features/dev/calc';
import type { FeedbackDoc } from '../src/types';

const today = new Date('2026-12-22T10:00:00Z');
const rows = [{ id: '2026-12-22', visits: 5 }, { id: '2026-12-16', visits: 2 }, { id: '2026-12-15', visits: 7 }, { id: '2026-11-01', visits: 10 }];

describe('sumDays', () => {
  it('today, 7 days, 30 days and all-time', () => {
    expect(sumDays(rows, 'visits', 1, today)).toBe(5);
    expect(sumDays(rows, 'visits', 7, today)).toBe(7); // Dec 16..22
    expect(sumDays(rows, 'visits', 30, today)).toBe(14); // Nov 23..Dec 22, so Nov 1 is out
    expect(sumDays(rows, 'visits', undefined, today)).toBe(24);
  });
  it('missing fields count as zero', () => expect(sumDays(rows, 'signIns', undefined, today)).toBe(0));
});

describe('storage estimate', () => {
  it('2,500 photos is about 400 MB of the 1,024 MB quota', () => {
    expect(Math.round(estimatedMB(2500))).toBe(400);
    expect(estimatedMB(2500) / QUOTA_MB).toBeLessThan(0.4);
  });
});

describe('feedbackCsv', () => {
  const r = { uid: 'SECRET-UID', category: 'bug', status: 'new', rating: 4, message: 'He said "hi", then\nleft', meta: { route: '/cards', device: 'mobile', appVersion: '0.1.0' } } as FeedbackDoc;
  it('never includes the uid, escapes quotes/commas/newlines', () => {
    const csv = feedbackCsv([r]);
    expect(csv).not.toContain('SECRET-UID');
    expect(csv.split('\n')[0]).not.toContain('uid');
    expect(csv).toContain('"He said ""hi"", then\nleft"');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(feedbackCsv([{ ...r, message: '=HYPERLINK("http://evil")' }])).toContain(`"'=HYPERLINK(""http://evil"")"`);
  });
});
