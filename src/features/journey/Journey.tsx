import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Circle, Lock } from 'lucide-react';
import { Card } from '../../components/ui';
import { useReadiness } from './ReadinessProvider';
import { currentPhaseId, doneCount, phaseState, type Phase, type Step, type StepState } from './readiness';
import { useGuide } from '../guide/GuideModal';

const ICON: Record<StepState, JSX.Element> = {
  done: <span className="grid size-7 place-items-center rounded-full border-[1.5px] border-ink bg-sage" aria-label="Done"><Check size={16} strokeWidth={3} /></span>,
  now: <span className="grid size-7 place-items-center rounded-full border-[1.5px] border-ink bg-terracotta text-on-accent" aria-label="Do this now"><span className="size-2.5 rounded-full bg-ink" /></span>,
  todo: <span className="grid size-7 place-items-center rounded-full border-[1.5px] border-edge bg-tray" aria-label="To do"><Circle size={12} /></span>,
  locked: <span className="grid size-7 place-items-center rounded-full border-[1.5px] border-edge bg-tray" aria-label="Locked"><Lock size={14} /></span>,
};

/** The one thing to do next, as a single slim row. */
export function NextStep() {
  const { next, loading } = useReadiness();
  if (loading) return <Card><p className="text-muted">Loading…</p></Card>;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 !py-3">
      <div className="min-w-0">
        <p className="font-hand text-lg leading-none text-terracotta">{next.done ? 'All done for now' : 'Your next step'}</p>
        <h2 className="text-xl font-extrabold leading-tight">{next.title}</h2>
        <p className="text-sm text-muted">{next.detail}</p>
      </div>
      {next.to && next.cta && <Link to={next.to} className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-2xl border-[1.5px] border-ink bg-terracotta px-5 font-bold text-on-accent shadow-[0_4px_0_rgba(43,38,35,0.22)]">{next.cta} →</Link>}
    </Card>
  );
}

/** One compact card for every phase: icon, title and a one-line detail on the left, the action (or a status) as a small pill on the right. Content is centred, so short phases never look empty. */
function StepCard({ s, single = false }: { s: Step; single?: boolean }) {
  const actionable = !!(s.to && s.cta) && s.state !== 'locked' && s.state !== 'done';
  const pillCls = 'inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-full border-[1.5px] px-3 text-xs font-bold';
  return (
    <li className={`flex h-full min-w-0 items-center gap-2.5 rounded-2xl border p-2.5 ${s.state === 'now' ? 'border-ink bg-butter/30 ring-2 ring-ink/60' : 'border-line bg-tray'} ${s.state === 'locked' ? 'opacity-70' : ''}`}>
      <span className="shrink-0">{ICON[s.state]}</span>
      <div className="min-w-0 flex-1">
        <p className={`font-bold leading-tight ${single ? 'text-base' : 'text-sm'}`}>{s.title}{s.state === 'now' && <span className="sr-only"> (you are here)</span>}</p>
        <p className="line-clamp-2 text-sm text-muted lg:line-clamp-1" title={s.detail}>{s.optional && <span className="text-xs">optional · </span>}{s.detail}</p>
      </div>
      {actionable ? <Link to={s.to!} className={`${pillCls} ${s.state === 'now' ? 'border-ink bg-terracotta text-on-accent' : 'border-edge bg-card hover:border-ink/60'}`}>{s.cta}</Link>
        : single && s.state === 'done' ? <span className={`${pillCls} border-ink/30 bg-sage/40`}>✓ {s.id === 'pair' ? 'Connected' : 'Done'}</span> : null}
    </li>
  );
}

const COLS: Record<number, string> = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4', 5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 max-sm:[&>li:last-child]:col-span-2' };
const frac = (p: Phase) => `${doneCount(p)}/${p.steps.length}`;

/** The five phases as a horizontal stepper. Used on Home (select a phase) and in the Journey bar popover (jump to it). */
export function PhaseStepper({ phases, selectedId, onSelect }: { phases: Phase[]; selectedId?: string; onSelect: (p: Phase) => void }) {
  return (
    <ol className="grid grid-cols-5" aria-label="Phases">
      {phases.map((p, i) => { const st = phaseState(p); const on = p.id === selectedId; return (
        <li key={p.id} className="relative">
          {i < phases.length - 1 && <span aria-hidden className={`absolute left-1/2 top-4 h-0.5 w-full ${st === 'done' ? 'bg-sage' : 'bg-line'}`} />}
          <button onClick={() => onSelect(p)} aria-pressed={selectedId ? on : undefined} aria-label={`${p.title}, ${frac(p)} done`} className="relative z-[1] flex min-h-11 w-full flex-col items-center gap-0.5 rounded-xl pb-1">
            <span className={`grid size-8 place-items-center rounded-full border-[1.5px] text-sm font-bold ${st === 'done' ? 'border-ink bg-sage' : st === 'now' ? 'border-ink bg-terracotta text-on-accent' : 'border-edge bg-tray text-muted'} ${on ? 'ring-2 ring-ink ring-offset-2 ring-offset-card' : ''}`}>
              {st === 'done' ? <Check size={16} strokeWidth={3} aria-hidden /> : st === 'locked' ? <Lock size={13} aria-hidden /> : i + 1}</span>
            <span className={`whitespace-nowrap text-xs font-bold sm:text-sm ${on ? 'text-ink' : 'text-muted'}`}>{p.short}</span>
            <span className="font-mono text-[11px] text-muted">{frac(p)}</span>
          </button>
        </li>); })}
    </ol>
  );
}

/** Five phases as a horizontal stepper; tap one to see just its steps. Starts on the phase you're in. */
export function Journey() {
  const { phases, loading } = useReadiness();
  const guide = useGuide();
  const [picked, setPicked] = useState<string | null>(null);
  if (loading) return null;
  const steps = phases.flatMap((p) => p.steps), doneN = steps.filter((x) => x.state === 'done').length;
  const sel = phases.find((p) => p.id === (picked ?? currentPhaseId(phases))) ?? phases[0];
  return (
    <Card className="space-y-3 !py-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-serif text-lg font-extrabold">Your journey <span className="whitespace-nowrap font-mono text-xs font-normal text-muted" aria-live="polite">{doneN}/{steps.length} done</span></h2>
        <button onClick={guide.open} className="min-h-11 shrink-0 whitespace-nowrap text-sm font-bold text-terracotta">How it works</button>
      </div>
      <PhaseStepper phases={phases} selectedId={sel.id} onSelect={(p) => setPicked(p.id)} />
      {/* one fixed height on laptops: switching phases never moves what is below */}
      <ul className={`grid items-stretch gap-2 lg:h-24 ${COLS[sel.steps.length] ?? ''}`} aria-label={sel.title}>{sel.steps.map((st) => <StepCard key={st.id} s={st} single={sel.steps.length === 1} />)}</ul>
    </Card>
  );
}
