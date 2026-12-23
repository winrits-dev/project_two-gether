import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Lightbulb } from 'lucide-react';
import { GOAL_IDEAS } from '../../content/goalIdeas';
import type { Couple } from '../../hooks/useCouple';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import { BottomBar, Button, Card, Chip, PageHeader } from '../../components/ui';
import { PLAN_YEAR } from '../../lib/year';
import type { AgeGroup, GoalItem } from '../../types';
import { CoinsCard } from '../cards/cardTypes';
import { coupleStats } from '../reveal/stats';
import { buildPlan } from '../report/plan';
import { toPrefill, useTips, visibleTips } from '../learn/tips';
import { quickAdd, removeGoal, updateGoal, usePlan, type Goal } from '../tracker/api';
import { CATS, curQuarter, fireConfetti } from '../tracker/shared';
import { GoalWorkspace } from '../tracker/GoalViews';
import { useWrappedData } from '../wrapped/useWrappedData';
import { WordEditor } from '../wrapped/WordEditor';
import { PageHint } from '../../components/PageHint';

interface Sug { title: string; category: GoalItem['category']; firstTinyStep: string; supportChip: string; quarter?: GoalItem['quarter']; priority?: GoalItem['priority']; from: string }
const STEPS = ['Word of the year', 'Focus areas', 'Pick goals', 'Fun budget'];
const field = 'min-h-11 w-full rounded-2xl border-[1.5px] border-edge bg-tray px-4 placeholder:text-muted';

export function PlanWizard({ couple, uid, age }: { couple: Couple; uid: string; age: AgeGroup }) {
  const cid = couple.id, rid = reviewId(cid);
  const nav = useNavigate();
  const review = useYearReview(cid);
  const { items } = usePlan(cid);
  const { raw } = useWrappedData(couple);
  const tips = useTips();
  const [sp] = useSearchParams();
  const [step, setStep] = useState(() => Math.min(STEPS.length - 1, Math.max(0, Number(sp.get('step')) || 0)));
  const [view, setView] = useState('list');
  const [tab, setTab] = useState<GoalItem['category'] | null>(null);
  const [ideas, setIdeas] = useState(false); // the Starter ideas rail starts tucked away so the plan gets the full width
  const [flash, setFlash] = useState<{ title: string } | null>(null);
  const [focus, setFocus] = useState<GoalItem['category'][]>([]);
  const all = items ?? [];

  const suggestions = useMemo(() => {
    const out: Sug[] = [];
    if (raw) {
      const st = coupleStats(raw.a, raw.b);
      const p = buildPlan(st.rows, raw.split);
      for (const i of [...p.p1, ...p.p2, ...p.p3]) out.push({ ...i, from: 'From your Blueprint' });
    }
    for (const c of CATS) for (const i of GOAL_IDEAS[c.id]) out.push({ ...i, from: 'Idea' });
    if (tips) for (const t of visibleTips(tips.tips, age, 'all')) { const pf = toPrefill(t); if (pf.category) out.push({ title: t.title, category: pf.category, firstTinyStep: '', supportChip: '', from: 'Tip' }); }
    const seen = new Set<string>();
    return out.filter((s) => (seen.has(s.title) ? false : (seen.add(s.title), true)));
  }, [raw, tips, age]);
  const have = new Set(all.map((g) => g.title));
  const add = (title: string, quarter: GoalItem['quarter'], owner: string, over: Partial<Omit<Goal, 'id'>> = {}) => quickAdd(cid, title, quarter, { owner, ...over });
  const toggleFocus = (c: GoalItem['category']) => setFocus((f) => (f.includes(c) ? f.filter((x) => x !== c) : f.length < 3 ? [...f, c] : f));
  /** Tap a starter chip: add it, or take it back if you haven't customised it since. */
  const toggleStarter = (sg: Sug) => {
    const g = all.find((x) => x.title === sg.title);
    if (!g) { setFlash({ title: sg.title }); return add(sg.title, sg.quarter ?? curQuarter(), 'both', { category: sg.category, firstTinyStep: sg.firstTinyStep, supportChip: sg.supportChip, priority: sg.priority ?? 'p2-consistency' }); }
    if (g.firstTinyStep === sg.firstTinyStep && g.supportChip === sg.supportChip && g.status === 'planned') removeGoal(cid, g.id);
  };

  const wide = 'lg:min-h-0 lg:flex-1 lg:overflow-y-auto'; // steps with little content scroll on their own; the header, steps and footer stay put
  return (
    <main className="w-full space-y-3 px-4 pb-44 pt-0 md:px-8 md:pb-24 lg:flex lg:h-full lg:min-h-[640px] lg:flex-col lg:space-y-0 lg:gap-3 lg:overflow-hidden lg:px-10 lg:pb-[4.5rem]">
      <PageHeader hint={<PageHint id="plan">Four short steps: your word, focus areas, goals, then the fun budget. You can change everything later in the Tracker.</PageHint>} kicker={<>Plan {PLAN_YEAR} together</>} title={<>Our {PLAN_YEAR} Main Character Plan</>} />
      <ol className="hide-scroll -mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className="shrink-0"><button onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-2xl border-[1.5px] px-3 text-sm font-bold ${i === step ? 'border-ink bg-sage text-on-accent' : i < step ? 'border-ink/40 bg-tray' : 'border-edge bg-tray text-muted'}`}>
            <span className="grid size-6 place-items-center rounded-full bg-card font-mono text-xs text-ink">{i < step ? <Check size={14} strokeWidth={3} aria-hidden /> : i + 1}</span>{s}</button></li>
        ))}
      </ol>

      {step === 0 && (
        <div className={`pt-3 lg:pt-0 ${wide}`}>
          <div><h2 className="mb-1 font-serif text-2xl font-extrabold">Choose your word</h2><p className="mb-4 text-muted">One word that sets the tone for {PLAN_YEAR}. You both see changes live.</p>
            {review ? <WordEditor rid={rid} review={review} /> : <p>Loading…</p>}</div>
        </div>
      )}

      {step === 1 && (
        <div className={`max-w-2xl space-y-4 pt-3 lg:pt-0 ${wide}`}>
          <h2 className="font-serif text-2xl font-extrabold">What matters most next year?</h2>
          <p className="text-muted">Pick up to 3 focus areas. We&apos;ll star them in your starter ideas.</p>
          <div role="group" aria-label="Focus areas" className="flex flex-wrap gap-2.5">{CATS.map((c) => <Chip key={c.id} className="!min-h-14 !px-5 text-base" active={focus.includes(c.id)} onClick={() => toggleFocus(c.id)}>{c.emoji} {c.label}</Chip>)}</div>
          <p className="text-sm font-semibold">{focus.length}/3 chosen</p>
        </div>
      )}

      {step === 2 && (() => {
        const active = tab ?? focus[0] ?? CATS[0].id;
        const list = suggestions.filter((x) => x.category === active);
        const added = list.filter((x) => have.has(x.title)).length;
        return (
          <div className="flex flex-col gap-3 pt-2 lg:min-h-0 lg:flex-1 lg:flex-row lg:gap-5 lg:pt-0">
            {/* main: your whole plan, as wide as the screen allows */}
            <section aria-label={`Your ${PLAN_YEAR} plan`} className="flex min-w-0 flex-col gap-2 lg:min-h-0 lg:flex-1">
              <div className="flex shrink-0 items-center justify-between gap-3">
                <h2 className="font-serif text-xl font-extrabold">Your {PLAN_YEAR} plan <span className="font-mono text-sm font-normal text-muted">{all.length}</span></h2>
                <button onClick={() => setIdeas(!ideas)} aria-expanded={ideas} className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-sm font-bold text-terracotta hover:bg-tray">
                  <Lightbulb size={16} aria-hidden /> Starter ideas <ChevronDown size={16} className={ideas ? 'rotate-180' : ''} aria-hidden /></button>
              </div>
              <GoalWorkspace couple={couple} uid={uid} items={items} view={view} onView={setView} tabs={[['list', 'List'], ['board', 'Board']]} flash={flash} bodyClass="lg:flex-1" />
            </section>

            {/* side rail on laptops (300px, folds away); a drawer above the plan on phones */}
            <section aria-label="Starter goals" className={`order-first flex-col rounded-2xl border border-line bg-card p-3 lg:order-none lg:min-h-0 lg:w-[300px] lg:shrink-0 ${ideas ? 'flex' : 'hidden'}`}>
              <div className="flex shrink-0 items-baseline justify-between gap-2"><h3 className="font-bold">💡 Starter ideas</h3><span className="font-mono text-xs text-muted">{added}/{list.length} added</span></div>
              <div role="tablist" aria-label="Goal category" className="mt-2 flex shrink-0 flex-wrap gap-1.5">
                {CATS.map((c) => { const n = all.filter((g) => g.category === c.id).length; return (
                  <button key={c.id} role="tab" aria-selected={active === c.id} onClick={() => setTab(c.id)}
                    className={`inline-flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-bold ${active === c.id ? 'border-ink bg-sage text-on-accent' : 'border-edge bg-tray'}`}>
                    {c.emoji} {c.label}{focus.includes(c.id) && <span aria-label="focus area">★</span>}<span className="font-mono opacity-70">{n}</span></button>); })}
              </div>
              {list.length ? (
                <ul className="mt-2 flex max-h-72 flex-col gap-1.5 scroll-quiet overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1">
                  {list.map((sg) => (
                    <li key={sg.title}><Chip active={have.has(sg.title)} onClick={() => toggleStarter(sg)} title={[sg.from, sg.firstTinyStep && `First step: ${sg.firstTinyStep}`].filter(Boolean).join(' · ')} className="!h-auto !min-h-10 w-full !justify-start !rounded-xl !py-1.5 text-left">
                      {sg.from === 'From your Blueprint' && <span aria-label="From your Blueprint">✨</span>}{sg.title}</Chip></li>))}
                </ul>
              ) : <p className="mt-2 text-sm text-muted">No starter ideas for {CATS.find((c) => c.id === active)!.label} yet. Add your own with the + in the plan.</p>}
            </section>
          </div>
        );
      })()}

      {step === 3 && (
        <div className={`max-w-2xl space-y-4 pt-3 lg:pt-0 ${wide}`}>
          <h2 className="font-serif text-2xl font-extrabold">Spend your fun budget together</h2>
          <p className="text-muted">100 coins, 5 buckets. You both tap and see each other&apos;s changes live.</p>
          <Card><CoinsCard c={{ cid }} /></Card>
        </div>
      )}

      <BottomBar>
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1"><ArrowLeft size={18} aria-hidden /> Back</Button>
        <span className="font-mono text-sm text-muted" aria-live="polite">Step {step + 1} of {STEPS.length}</span>
        {step < STEPS.length - 1
          ? <Button onClick={() => setStep(step + 1)} className="inline-flex items-center gap-1">Next <ArrowRight size={18} aria-hidden /></Button>
          : <Button onClick={() => { fireConfetti(); nav('/tracker'); }}>Finish &amp; open the Tracker 🎉</Button>}
      </BottomBar>
    </main>
  );
}
