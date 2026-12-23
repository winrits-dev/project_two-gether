import confetti from 'canvas-confetti';
import type { Couple } from '../../hooks/useCouple';
import { Chip, ChipGroup } from '../../components/ui';
import type { GoalItem } from '../../types';

export const CATS: { id: GoalItem['category']; label: string; emoji: string }[] = [
  { id: 'savings', label: 'Savings', emoji: '🪙' }, { id: 'fitness', label: 'Fitness', emoji: '🌿' }, { id: 'travel', label: 'Travel', emoji: '✈️' },
  { id: 'us', label: 'Us', emoji: '💞' }, { id: 'career', label: 'Career', emoji: '💼' },
];
export const QS: GoalItem['quarter'][] = ['Q1', 'Q2', 'Q3', 'Q4'];
export const PRIOS: [GoalItem['priority'], string][] = [['p1-immediate', 'Do first'], ['p2-consistency', 'Keep steady'], ['p3-big-dream', 'Big dream']];
export const STATUSES: [GoalItem['status'], string][] = [['planned', 'Planned'], ['in-progress', 'In progress'], ['done', 'Done']];
export const DOT: Record<GoalItem['priority'], string> = { 'p1-immediate': 'bg-terracotta', 'p2-consistency': 'bg-butter', 'p3-big-dream': 'bg-lavender' };
export const catOf = (c: GoalItem['category']) => CATS.find((x) => x.id === c)!;
export const fmt = (n: number, unit?: string) => `${unit === '₱' ? '₱' : ''}${n.toLocaleString('en-PH')}${unit && unit !== '₱' ? ` ${unit}` : ''}`;
export const field = 'min-h-11 w-full rounded-2xl border-[1.5px] border-edge bg-tray px-4 placeholder:text-muted';

export const fireConfetti = () => confetti({ disableForReducedMotion: true, particleCount: 90, spread: 70, origin: { y: 0.7 }, colors: ['#D9826C', '#8FA998', '#F4D37B', '#C5B4E3'] });

export function OwnerChips({ value, onChange, uid, couple, label = 'Owner' }: { value: string; onChange: (v: string) => void; uid: string; couple: Couple; label?: string }) {
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const opts: [string, string][] = [['both', 'Both of us'], [uid, 'Me'], ...(partnerId ? [[partnerId, couple.partnerNames[partnerId]] as [string, string]] : [])];
  return <ChipGroup label={label}>{opts.map(([v, l]) => <Chip key={v} active={value === v} onClick={() => onChange(v)}>{l}</Chip>)}</ChipGroup>;
}


/** The quarter we're in now, for goals added from a view that isn't grouped by quarter. */
export const curQuarter = (): GoalItem['quarter'] => QS[Math.min(3, Math.floor(new Date().getMonth() / 3))];
