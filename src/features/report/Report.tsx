import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { Couple } from '../../hooks/useCouple';
import { Card, Chip, PageHeader } from '../../components/ui';
import { Popover } from '../../components/Popover';
import { PresentButton } from '../present/Presentation';
import { NextOutput } from '../journey/NextOutput';
import { coupleStats } from '../reveal/stats';
import { addGoal, usePlan } from '../tracker/api';
import { exportPages, exportSlide } from '../wrapped/exportPng';
import { useWrappedData } from '../wrapped/useWrappedData';
import { badge, buildPlan, type PlanItem } from './plan';
import { reportPages, type ReportData, type Variant } from './ReportBody';
import { PageHint } from '../../components/PageHint';
import { PLAN_YEAR } from '../../lib/year';

type YearLayout = 'paper-cut-zine' | 'bento-summary' | 'editorial-spread' | 'story-deck';
const LAYOUTS: [YearLayout, Variant, string][] = [['paper-cut-zine', 'zine', 'Paper-Cut Zine'], ['editorial-spread', 'editorial', 'Editorial Spread'], ['bento-summary', 'bento', 'Bento Summary'], ['story-deck', 'story', 'Story Deck']];
const RATIO = 300 / 72; // A4 at 300 DPI

export function Report({ couple }: { couple: Couple }) {
  const { review, data, error, rid, raw } = useWrappedData(couple);
  const { items } = usePlan(couple.id);
  const strip = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState('');
  const [idx, setIdx] = useState(0);
  const [view, setView] = useState({ w: innerWidth, h: innerHeight });
  useEffect(() => { const f = () => setView({ w: innerWidth, h: innerHeight }); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);

  if (review && review.status !== 'revealed') return <main className="grid min-h-dvh place-items-center px-4 text-center"><div><p className="font-hand text-3xl">Unlocks after the reveal</p><Link to="/reveal" className="font-bold text-terracotta">Go to the reveal →</Link></div></main>;
  if (!review || !data || !raw) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">{error || 'Drafting the blueprint…'}</p>;

  const st = coupleStats(raw.a, raw.b);
  const variant: Variant = LAYOUTS.find(([id]) => id === review.reportLayout)?.[1] ?? 'zine';
  const people = [[data.nameA, raw.a], [data.nameB, raw.b]] as const; // a realization to headline the editorial layout: thank-yous first
  const rz = people.flatMap(([by, a]) => (a?.realizations ?? []).map((r) => ({ text: r.text, by, tag: r.tag })));
  const pick = rz.find((r) => r.tag === 'thanks') ?? rz.find((r) => r.tag === 'lesson') ?? rz[0];
  const added = new Set((items ?? []).map((g) => g.title));
  const report: ReportData = {
    nameA: data.nameA, nameB: data.nameB, archetype: data.archetype, matchScore: st.matchScore, quote: pick && { text: pick.text, by: pick.by },
    rows: st.rows.map((r) => ({ ...r, tone: badge(r.a, r.b) })),
    finA: raw.a?.financials, finB: raw.b?.financials, plan: buildPlan(st.rows, raw.split), added,
    onAdd: (i: PlanItem) => addGoal(couple.id, { category: i.category, title: i.title, owner: 'both', quarter: i.quarter, priority: i.priority, firstTinyStep: i.firstTinyStep, supportChip: i.supportChip, status: 'planned' }),
  };
  const pages = reportPages(variant, report), { w: PW, h: PH } = pages[0], GAP = 16;
  // fit one whole page in the space left under the header (no page scroll); phones are limited by width instead
  const availW = view.w - (view.w >= 768 ? 256 : 0) - (view.w >= 1024 ? 80 + 344 : 48), availH = view.h - (view.w >= 768 ? 190 : 330);
  const s = Math.max(0.35, Math.min(1.6, availW / PW, availH / PH));
  const nodes = () => [...strip.current!.querySelectorAll<HTMLElement>('[data-report-page],[data-story-slide]')];
  const goTo = (n: number) => strip.current?.scrollTo({ left: Math.max(0, Math.min(pages.length - 1, n)) * (PW * s + GAP), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const ratio = variant === 'story' ? 3 : RATIO;
  const run = async (fn: () => Promise<void>) => { setMsg('Rendering…'); try { await fn(); setMsg(''); } catch (e) { setMsg(e instanceof Error ? e.message : 'Export failed.'); } };

  return (
    <main className="w-full space-y-3 px-4 pb-28 pt-0 md:px-8 md:pb-10 lg:px-10">
      <PageHeader hint={<PageHint id="report">This shows where you align and where to talk. Tap + Add on any suggestion to put it in your {PLAN_YEAR} plan.</PageHint>} kicker="Our alignment, honestly" title="Blueprint Report" actions={<>
        <PresentButton section="report" />
        <Popover label="Export" placement="down" buttonClassName="inline-flex min-h-11 items-center gap-2 rounded-2xl border-[1.5px] border-edge bg-tray px-3 font-bold hover:border-ink/60 sm:px-4" panelClassName="!left-auto !right-0 w-60"
          button={() => <><Download size={16} aria-hidden /><span className="sr-only sm:not-sr-only">Export</span><ChevronDown size={16} aria-hidden /></>}>
          {(close) => (
            <div role="menu" aria-label="Export">
              {([
                ['This page (PNG)', () => exportSlide(nodes()[idx], `two-gether-blueprint-${idx + 1}.png`, false, ratio)],
                [`All ${pages.length} pages (PNG)`, async () => { for (const [i, el] of nodes().entries()) await exportSlide(el, `two-gether-blueprint-${i + 1}.png`, true, ratio); }],
                ...(variant === 'story' ? [] : [['A4 PDF (all pages)', () => exportPages(nodes(), 'two-gether-blueprint-report.pdf', RATIO)] as [string, () => Promise<void>]]),
              ] as [string, () => Promise<void>][]).map(([label, fn]) => <button key={label} role="menuitem" onClick={() => { close(); void run(fn); }} className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-bold hover:bg-tray">{label}</button>)}
            </div>
          )}
        </Popover>
        <span className="hidden h-6 w-px bg-line sm:block" aria-hidden />
        <NextOutput current="report" /></>} />
      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="order-last space-y-3 lg:order-none lg:sticky lg:top-24">
          <Card className="space-y-2 !p-4"><h2 className="font-bold">Layout</h2>
            <div className="flex flex-col gap-2">
              {LAYOUTS.map(([id, , label]) => <Chip key={id} reserveCheck className="w-full !justify-start whitespace-nowrap" active={review.reportLayout === id || (id === 'paper-cut-zine' && !LAYOUTS.some(([x]) => x === review.reportLayout))} onClick={() => { setIdx(0); updateDoc(doc(db, 'yearReviews', rid), { reportLayout: id }); }}>{label}</Chip>)}
            </div></Card>
          <Card className="space-y-2 !p-4"><h2 className="font-bold">Pages</h2>
            <ol aria-label="Report pages" className="space-y-1">
              {pages.map((p, i) => <li key={i}><button onClick={() => goTo(i)} aria-current={i === Math.min(idx, pages.length - 1) ? 'page' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-bold ${i === Math.min(idx, pages.length - 1) ? 'bg-sage/40' : 'hover:bg-tray'}`}><span className="w-4 font-mono text-xs text-muted">{i + 1}</span>{p.title}</button></li>)}
            </ol></Card>
          <div className="space-y-2 border-t border-line px-1 pt-3">
            <Link to="/tracker" className="inline-flex min-h-11 items-center rounded-2xl font-bold text-muted">Open the Tracker →</Link>
            {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
            <p className="text-xs text-muted">Contains your money answers. Share it only if you both want to.</p>
          </div>
        </div>
        <div className="min-w-0">
          <div ref={strip} tabIndex={0} role="region" aria-label={`Your blueprint, ${pages.length} pages, scroll sideways`} className="hide-scroll flex snap-x snap-mandatory overflow-x-auto py-2"
            style={{ gap: GAP }} onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / (PW * s + GAP)))}>
            {pages.map((p, i) => (
              <div key={`${variant}${i}`} className="shrink-0 snap-center overflow-hidden rounded-lg shadow-card" style={{ width: p.w * s, height: p.h * s }}>
                <div style={{ width: p.w, height: p.h, transform: `scale(${s})`, transformOrigin: 'top left' }}>{p.node}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="Previous page" className="grid size-11 place-items-center rounded-full border-[1.5px] border-edge bg-tray disabled:opacity-30"><ChevronLeft aria-hidden /></button>
            <p className="font-mono text-sm text-muted" aria-live="polite">{Math.min(idx, pages.length - 1) + 1} / {pages.length}</p>
            <button onClick={() => goTo(idx + 1)} disabled={idx >= pages.length - 1} aria-label="Next page" className="grid size-11 place-items-center rounded-full border-[1.5px] border-edge bg-tray disabled:opacity-30"><ChevronRight aria-hidden /></button>
          </div>
        </div>
      </div>
    </main>
  );
}
