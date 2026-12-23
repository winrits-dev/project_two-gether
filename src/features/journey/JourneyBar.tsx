import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Popover } from '../../components/Popover';
import { PhaseStepper } from './Journey';
import { useReadiness } from './ReadinessProvider';
import { currentPhaseId, doneCount, phaseTarget } from './readiness';

const ROUTES = ['/cards', '/realizations', '/scrapbook', '/plan', '/tracker'];

/** "Where am I?" on the inner pages: current phase and next action, with the full stepper one tap away. */
export function JourneyBar() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { phases, next, loading } = useReadiness();
  if (loading || !ROUTES.includes(pathname)) return null;
  const cur = phases.find((p) => p.id === currentPhaseId(phases))!;
  return (
    <div className="flex min-h-11 shrink-0 items-center justify-between gap-3 border-b border-line bg-card/70 px-4 md:px-8 lg:px-10">
      <Popover label="Where am I in the journey? Open the steps" buttonClassName="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-bold" panelClassName="w-[min(30rem,calc(100vw-2rem))] !p-3"
        button={(open) => <><span className="font-mono text-xs text-muted">Step {phases.indexOf(cur) + 1}/{phases.length}</span> · {cur.short} <span className="font-mono text-xs text-muted">({doneCount(cur)}/{cur.steps.length})</span><ChevronDown size={16} className={open ? 'rotate-180' : ''} aria-hidden /></>}>
        {(close) => (<>
          <PhaseStepper phases={phases} selectedId={cur.id} onSelect={(p) => { close(); nav(phaseTarget(p)); }} />
          <p className="px-1 pt-1 text-xs text-muted">Tap a step to jump there.</p>
        </>)}
      </Popover>
      {next.to && next.cta && <Link to={next.to} className="inline-flex min-h-11 min-w-0 items-center text-sm font-bold text-terracotta"><span className="truncate">Next: {next.title} →</span></Link>}
    </div>
  );
}
