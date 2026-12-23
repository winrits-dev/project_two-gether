import { Link } from 'react-router-dom';
import { OUTPUT_INFO, OUTPUT_ORDER, type OutputId } from './readiness';

/** The one "what now?" link at the top of every output page: the next output in the fixed order, and after the last one, the full presentation. */
export function NextOutput({ current }: { current: OutputId }) {
  const next = OUTPUT_ORDER[OUTPUT_ORDER.indexOf(current) + 1];
  const to = next ? OUTPUT_INFO[next].to : '/present', label = next ? `Next: ${OUTPUT_INFO[next].title} →` : 'Present our year ▶';
  return <Link to={to} state={{ from: OUTPUT_INFO[current].to }} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-2xl border-[1.5px] border-ink bg-terracotta px-3 font-bold text-on-accent shadow-[0_3px_0_rgba(43,38,35,0.22)] sm:px-4">{label}</Link>;
}
