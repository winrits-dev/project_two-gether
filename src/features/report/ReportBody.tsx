import { Fragment, type ReactNode } from 'react';
import { rng } from '../../lib/rng';
import { PLAN_YEAR } from '../../lib/year';
import type { AnswersDoc } from '../../types';
import { Paper } from '../visionBoard/layouts';
import { VibeCheckComparison } from '../../components/VibeCheck';
import { lineClamp } from '../../lib/safeArea';
import { SLIDE_H, SLIDE_PAD, SLIDE_W } from '../wrapped/slides';
import type { Plan, PlanItem, Tone } from './plan';

export type Variant = 'zine' | 'bento' | 'editorial' | 'story';
export interface ReportData {
  nameA: string; nameB: string; archetype: string; matchScore: number | null;
  rows: { key: string; label: string; emoji: string; a: number; b: number; tone: Tone }[];
  quote?: { text: string; by: string }; // a realization pulled out as the editorial headline quote
  finA?: AnswersDoc['financials']; finB?: AnswersDoc['financials']; plan: Plan; added: Set<string>; onAdd?: (i: PlanItem) => void;
}

// Fixed hex palette (not theme tokens) so exports look the same in light and dark mode.
const peso = (n: number | null | undefined) => (n == null ? '—' : `₱${n.toLocaleString('en-PH')}`);

function Box({ v, seed, bg, rot = 0, children, className = '' }: { v: Variant; seed: number; bg: string; rot?: number; children: ReactNode; className?: string }) {
  if (v === 'zine') return <div data-pdf-block><Paper r={rng(seed)} bg={bg} rot={rot} pad={16} style={{ marginBottom: 16 }}>{children}</Paper></div>;
  return <div data-pdf-block className={`mb-4 rounded-3xl p-4 ${className}`} style={{ background: bg, color: '#2B2623' }}>{children}</div>;
}


const PW = 595, PH = 842; // A4 at 72 dpi
export interface ReportPage { w: number; h: number; title: string; node: ReactNode }
/** Small label above a section, so the page reads like a summary: what this is, then the details. */
const Eyebrow = ({ children }: { children: ReactNode }) => <p className="mb-1.5 border-b border-black/15 pb-1 font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">{children}</p>;

/** "+ Add" sits beside the item (not under it) so the preview is exactly as tall as the saved file. Left out of exports via data-no-export. */
const AddBtn = ({ i, d }: { i: PlanItem; d: ReportData }) => d.onAdd ? <button data-no-export onClick={() => d.onAdd!(i)} disabled={d.added.has(i.title)} aria-label={d.added.has(i.title) ? `${i.title} is in the plan` : `Add ${i.title} to the ${PLAN_YEAR} plan`} className="min-h-9 shrink-0 self-center whitespace-nowrap rounded-xl bg-[#2B2623] px-2.5 text-xs font-bold text-white disabled:opacity-50">{d.added.has(i.title) ? 'Added ✓' : '+ Add'}</button> : null;

function Tier({ v, seed, bg, title, sub, items, d }: { v: Variant; seed: number; bg: string; title: string; sub: string; items: PlanItem[]; d: ReportData }) {
  return (
    <Box v={v} seed={seed} bg={bg} rot={v === 'zine' ? (seed % 2 ? 0.6 : -0.6) : 0}>
      <h3 className="font-serif text-lg font-extrabold">{title}</h3><p className="mb-2 font-mono text-[10px] uppercase tracking-wider">{sub}</p>
      {items.length === 0 ? <p className="font-hand text-lg">Nothing here. You&apos;re in good shape. 🎉</p> : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.title} className="flex items-start gap-2 rounded-xl bg-white/60 p-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold" style={lineClamp(2)}>{i.title} <span className="font-mono text-[10px] font-normal">{i.quarter}</span></p>
                <p className="text-xs" style={lineClamp(2)}>First tiny step: {i.firstTinyStep}</p><p className="text-xs italic" style={lineClamp(2)}>🤝 {i.supportChip}</p>
              </div>
              <AddBtn i={i} d={d} />
            </li>
          ))}
        </ul>
      )}
    </Box>
  );
}

/** One fixed A4 page. Everything inside is clipped to the page, so what you see is what is saved. */
const Page = ({ children, pad = '26px 22px 40px' }: { children: ReactNode; pad?: string }) => (
  <section data-report-page className="relative overflow-hidden" style={{ width: PW, height: PH, background: '#FAF6F0', color: '#2B2623', padding: pad }}>
    {children}
    <p className="absolute inset-x-0 text-center font-mono uppercase opacity-60" style={{ bottom: 14, fontSize: 10, letterSpacing: '.25em' }}>Two-Gether</p>
  </section>
);

/** The report as separate pages (A4 pages, or 9:16 story slides): this is what the carousel shows and what gets saved. */
export function reportPages(v: Variant, d: ReportData): ReportPage[] {
  if (v === 'story') return storyPages(d);
  if (v === 'editorial') return editorialPages(d);
  const hasFin = !!(d.finA || d.finB);
  const row = (label: string, a: string, b: string) => <tr key={label}><td className="py-1 pr-2 text-xs font-semibold">{label}</td><td className="py-1 pr-2 text-xs">{a}</td><td className="py-1 text-xs">{b}</td></tr>;
  const header = (
    <Box v={v} seed={1} bg="#2B2623" rot={v === 'zine' ? -0.8 : 0}>
      <div style={{ color: '#FAF6F0' }}><p className="font-hand text-2xl" style={{ color: '#F4D37B', ...lineClamp(1) }}>{d.nameA} &amp; {d.nameB}</p>
        <h1 className="font-serif text-4xl font-extrabold leading-none">Couple Blueprint Report</h1>
        <p className="mt-1 font-mono text-xs">{d.archetype} · Our {PLAN_YEAR} Main Character Plan</p></div>
    </Box>
  );
  const snapshot = (
    <Box v={v} seed={2} bg="#FFFFFF" rot={v === 'zine' ? 0.5 : 0}>
      <div className="mb-3 flex items-baseline justify-between"><h2 className="font-serif text-xl font-extrabold">Couple Alignment Snapshot</h2>
        {d.matchScore !== null && <span className="whitespace-nowrap rounded-full bg-[#C5B4E3] px-3 py-1 font-mono text-xs font-bold">{d.matchScore}% match</span>}</div>
      {d.rows.length === 0 ? <p className="font-hand text-lg">No Vibe Check ratings from both of you yet.</p> : <VibeCheckComparison rows={d.rows} nameA={d.nameA} nameB={d.nameB} scale={0.8} palette="fixed" legend />}
    </Box>
  );
  const finance = hasFin && (
    <Box v={v} seed={3} bg="#F4D37B" rot={v === 'zine' ? -0.5 : 0}>
      <h2 className="font-serif text-xl font-extrabold">Financial Pulse</h2>
      <table className="mt-1 w-full text-left"><thead><tr className="font-mono text-[10px] uppercase"><th /><th>{d.nameA}</th><th>{d.nameB}</th></tr></thead>
        <tbody>{row('Saved this year', peso(d.finA?.savedAmount), peso(d.finB?.savedAmount))}{row('Debt status', d.finA?.debtStatus || '—', d.finB?.debtStatus || '—')}{row('Guilt-free fun / month', peso(d.finA?.guiltFreeBudget), peso(d.finB?.guiltFreeBudget))}</tbody></table>
    </Box>
  );
  const bg = v === 'bento' ? '' : '';
  void bg;
  return [
    <><Eyebrow>Summary</Eyebrow>{header}<Eyebrow>Vibe Check assessment</Eyebrow>{snapshot}</>,
    <>{finance}<Tier v={v} seed={4} bg="#F4B9A8" title="Priority 1: Immediate" sub="Q1" items={d.plan.p1} d={d} /></>,
    <Tier v={v} seed={5} bg="#F4D37B" title="Priority 2: Protection & Consistency" sub="Q2–Q3" items={d.plan.p2} d={d} />,
    <Tier v={v} seed={6} bg="#C5B4E3" title="Priority 3: Big Dreams & Enjoyment" sub="Q4+" items={d.plan.p3} d={d} />,
  ].map((c, i) => ({ w: PW, h: PH, title: [ 'Summary & Vibe Check', hasFin ? 'Money & Priority 1' : 'Priority 1', 'Priority 2', 'Priority 3'][i], node: <Page key={i}>{c}</Page> }));
}

/** Every page stacked in a column (used by the stress/bounds page). */
export function ReportBody({ v, d }: { v: Variant; d: ReportData }) {
  return <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: reportPages(v, d)[0].w }}>{reportPages(v, d).map((p, i) => <div key={i}>{p.node}</div>)}</div>;
}

const hasFin = (d: ReportData) => !!(d.finA || d.finB);
const FONT_SERIF = 'Fraunces, Georgia, serif';

/** Editorial Spread: magazine feel. Hairline rules, big serif headline, pull-quote, two-column plan. */
function editorialPages(d: ReportData): ReportPage[] {
  const rule = { borderTop: '1.5px solid #2B2623' } as const;
  const tier = (title: string, sub: string, items: PlanItem[]) => (
    <section data-pdf-block style={{ ...rule, paddingTop: 10, marginTop: 22 }}>
      <h3 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 20 }}>{title} <span className="font-mono" style={{ fontSize: 10, fontWeight: 400 }}>{sub}</span></h3>
      {items.length === 0 ? <p className="font-hand" style={{ fontSize: 18 }}>Nothing here. You&apos;re in good shape.</p> : (
        <ul style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 22, rowGap: 12, marginTop: 8, alignItems: 'start' }}>
          {items.map((i) => (
            <li key={i.title} style={{ minWidth: 0 }}>
              <p style={{ fontFamily: FONT_SERIF, fontWeight: 700, fontSize: 14, ...lineClamp(2) }}>{i.title} <span className="font-mono" style={{ fontSize: 9, fontWeight: 400 }}>{i.quarter}</span></p>
              <p style={{ fontSize: 11.5, ...lineClamp(3) }}>First tiny step: {i.firstTinyStep}</p><p style={{ fontSize: 11.5, fontStyle: 'italic', ...lineClamp(2) }}>{i.supportChip}</p>
              <div style={{ marginTop: 4 }}><AddBtn i={i} d={d} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
  const pad = '40px 44px 40px';
  return [
    <>
      <header data-pdf-block>
        <p className="font-mono" style={{ fontSize: 10, letterSpacing: '.22em', textTransform: 'uppercase' }}>Two-Gether · The {PLAN_YEAR} issue</p>
        <h1 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 64, lineHeight: 0.92, margin: '10px 0 8px', color: '#D9826C' }}>The Blueprint</h1>
        <p style={{ fontFamily: FONT_SERIF, fontSize: 18, ...lineClamp(2) }}>{d.nameA} &amp; {d.nameB}, {d.archetype}</p>
        {d.matchScore !== null && <p className="font-mono" style={{ fontSize: 11, marginTop: 4 }}>{d.matchScore}% aligned</p>}
      </header>
      {d.quote && (
        <blockquote data-pdf-block style={{ ...rule, marginTop: 22, paddingTop: 14 }}>
          <p style={{ fontFamily: FONT_SERIF, fontStyle: 'italic', fontSize: 24, lineHeight: 1.2, ...lineClamp(5) }}>“{d.quote.text}”</p>
          <p className="font-mono" style={{ fontSize: 10, marginTop: 6 }}>— {d.quote.by}</p>
        </blockquote>
      )}
      <section data-pdf-block style={{ ...rule, paddingTop: 10, marginTop: 22 }}>
        <h3 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 20, marginBottom: 6 }}>Where we align</h3>
        {d.rows.length === 0 ? <p className="font-hand" style={{ fontSize: 18 }}>No Vibe Check ratings from both of you yet.</p> : <VibeCheckComparison rows={d.rows} nameA={d.nameA} nameB={d.nameB} layout="compact" scale={0.95} palette="fixed" legend />}
      </section>
    </>,
    <>
      {hasFin(d) && (
        <section data-pdf-block style={{ ...rule, paddingTop: 10, marginTop: 22 }}>
          <h3 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 20 }}>Financial pulse</h3>
          <table style={{ width: '100%', marginTop: 6, textAlign: 'left', fontSize: 12 }}><thead><tr className="font-mono" style={{ fontSize: 9, textTransform: 'uppercase' }}><th /><th>{d.nameA}</th><th>{d.nameB}</th></tr></thead>
            <tbody>{[['Saved this year', peso(d.finA?.savedAmount), peso(d.finB?.savedAmount)], ['Debt status', d.finA?.debtStatus || '—', d.finB?.debtStatus || '—'], ['Guilt-free fun / month', peso(d.finA?.guiltFreeBudget), peso(d.finB?.guiltFreeBudget)]].map(([k, a, b]) => <tr key={k}><td style={{ padding: '3px 0', fontWeight: 700 }}>{k}</td><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
        </section>
      )}
      {tier('Priority 1: Immediate', 'Q1', d.plan.p1)}
    </>,
    <>{tier('Priority 2: Protection & Consistency', 'Q2–Q3', d.plan.p2)}</>,
    <>{tier('Priority 3: Big Dreams & Enjoyment', 'Q4+', d.plan.p3)}</>,
  ].map((c, i) => ({ w: PW, h: PH, title: ['Summary & Vibe Check', hasFin(d) ? 'Money & Priority 1' : 'Priority 1', 'Priority 2', 'Priority 3'][i], node: <Page key={i} pad={pad}>{c}</Page> }));
}

/** Story Deck: one 9:16 slide per section (cover, alignment, money, three priorities), sized for the Story safe zone. */
function StorySlide({ bg, dark, children }: { bg: string; dark?: boolean; children: ReactNode }) {
  return (
    <section data-story-slide className="relative overflow-hidden" style={{ width: SLIDE_W, height: SLIDE_H, background: bg, color: dark ? '#FAF6F0' : '#2B2623', padding: `${SLIDE_PAD.top}px ${SLIDE_PAD.side}px ${SLIDE_PAD.bottom}px`, display: 'flex', flexDirection: 'column' }}>
      {children}
      <p className="absolute inset-x-0 text-center font-mono text-[10px] uppercase tracking-[0.25em] opacity-60" style={{ bottom: SLIDE_PAD.bottom - 26 }}>Two-Gether</p>
    </section>
  );
}
function storyPages(d: ReportData): ReportPage[] {
  const tierSlide = (title: string, sub: string, bg: string, items: PlanItem[]) => (
    <StorySlide bg={bg}>
      <h2 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 26, lineHeight: 1.1, ...lineClamp(2) }}>{title}</h2><p className="font-mono" style={{ fontSize: 10, marginBottom: 12 }}>{sub}</p>
      {items.length === 0 ? <p className="font-hand my-auto text-center" style={{ fontSize: 26 }}>Nothing here. You&apos;re in good shape.</p> : (
        <ul style={{ display: 'grid', gap: 10 }}>
          {items.slice(0, 3).map((i) => (
            <li key={i.title} style={{ background: 'rgba(255,255,255,.65)', borderRadius: 10, padding: '9px 11px' }}>
              <p style={{ fontWeight: 800, fontSize: 14, ...lineClamp(2) }}>{i.title} <span className="font-mono" style={{ fontSize: 9, fontWeight: 400 }}>{i.quarter}</span></p>
              <p style={{ fontSize: 11.5, ...lineClamp(2) }}>First step: {i.firstTinyStep}</p>
            </li>
          ))}
          {items.length > 3 && <li className="font-mono" style={{ fontSize: 10 }}>+{items.length - 3} more in the full report</li>}
        </ul>
      )}
    </StorySlide>
  );
  return [
      <StorySlide bg="#D9826C" dark>
        <div className="my-auto text-center">
          <p className="font-hand" style={{ fontSize: 26, ...lineClamp(2) }}>{d.nameA} &amp; {d.nameB}</p>
          <h1 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 40, lineHeight: 1.02, margin: '8px 0' }}>Couple Blueprint Report</h1>
          <p className="font-mono" style={{ fontSize: 11 }}>{d.archetype}</p>
          {d.matchScore !== null && <p style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 64, marginTop: 14 }}>{d.matchScore}%</p>}
        </div>
      </StorySlide>,
      <StorySlide bg="#FAF6F0">
        <h2 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 26, marginBottom: 10 }}>Where we align</h2>
        {d.rows.length === 0 ? <p className="font-hand" style={{ fontSize: 22 }}>No shared Vibe Check yet.</p> : <VibeCheckComparison rows={d.rows} nameA={d.nameA} nameB={d.nameB} layout="compact" scale={0.78} palette="fixed" legend />}
      </StorySlide>,
      ...(hasFin(d) ? [
        <StorySlide bg="#F4D37B">
          <h2 style={{ fontFamily: FONT_SERIF, fontWeight: 800, fontSize: 26, marginBottom: 12 }}>Financial pulse</h2>
          {[[d.nameA, d.finA], [d.nameB, d.finB]].map(([n, f]) => (
            <div key={n as string} style={{ background: 'rgba(255,255,255,.65)', borderRadius: 10, padding: '10px 12px', marginBottom: 10 }}>
              <p style={{ fontWeight: 800, fontSize: 14, ...lineClamp(1) }}>{n as string}</p>
              <p style={{ fontSize: 12 }}>Saved: {peso((f as ReportData['finA'])?.savedAmount)}</p><p style={{ fontSize: 12 }}>Debt: {(f as ReportData['finA'])?.debtStatus || '—'}</p><p style={{ fontSize: 12 }}>Fun / month: {peso((f as ReportData['finA'])?.guiltFreeBudget)}</p>
            </div>
          ))}
        </StorySlide>] : []),
      tierSlide('Priority 1: Immediate', 'Q1', '#F4B9A8', d.plan.p1),
      tierSlide('Priority 2: Protection & Consistency', 'Q2–Q3', '#F4D37B', d.plan.p2),
      tierSlide('Priority 3: Big Dreams', 'Q4+', '#C5B4E3', d.plan.p3),
  ].map((node, i) => ({ w: SLIDE_W, h: SLIDE_H, title: ['Cover', 'Alignment', ...(hasFin(d) ? ['Money'] : []), 'Priority 1', 'Priority 2', 'Priority 3'][i], node: <Fragment key={i}>{node}</Fragment> }));
}
