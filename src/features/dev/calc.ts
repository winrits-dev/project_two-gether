import type { AnalyticsDaily, FeedbackDoc } from '../../types';

export const QUOTA_MB = 1024; // Firestore free tier
export const PHOTO_MB = 0.16; // ~120 KB WebP as base64 (+33%) per photo. Photos dominate storage; other docs are tiny.
export const estimatedMB = (photos: number) => photos * PHOTO_MB;

type Day = Partial<AnalyticsDaily> & { id: string };
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Sum of one daily counter. `lastDays` = today plus the previous lastDays-1 days (UTC, matching how the counters are keyed). */
export function sumDays(rows: Day[], field: keyof AnalyticsDaily, lastDays?: number, today = new Date()) {
  const from = lastDays ? iso(new Date(today.getTime() - (lastDays - 1) * 86400000)) : '';
  return rows.filter((r) => r.id >= from && r.id <= iso(today)).reduce((n, r) => n + (r[field] ?? 0), 0);
}

export const FUNNEL: [keyof AnalyticsDaily, string][] = [
  ['newCouples', 'Paired'], ['icebreakersStarted', 'Started icebreakers'], ['reflectionsReached', 'Reached reflections'],
  ['photosUploaded', 'Uploaded photos'], ['wrapsUnlocked', 'Unlocked Wrapped'], ['visionBoardsExported', 'Exported a vision board'],
];

const esc = (v: unknown) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
// Prefix a formula-looking cell so spreadsheets don't execute user-written text.
const safe = (v: unknown) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

/** Anonymous export: deliberately has no uid column. */
export function feedbackCsv(rows: (FeedbackDoc & { date?: string })[]) {
  const head = ['date', 'category', 'status', 'rating', 'message', 'route', 'device', 'appVersion'];
  return [head.join(','), ...rows.map((r) => [r.date, r.category, r.status, r.rating, safe(r.message), r.meta?.route, r.meta?.device, r.meta?.appVersion].map((v) => esc(safe(v))).join(','))].join('\n');
}
