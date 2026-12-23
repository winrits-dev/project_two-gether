import { BUDGET_BUCKETS } from '../../content/questions';
import { DREAM_ACTIONS, VIBE_ACTIONS, type Suggestion, type Tone } from '../../content/actions';
import type { BudgetBucket, GoalItem, VibeKey } from '../../types';

export type { Tone };

/** Priority Gap = 4+ points apart, or averaging 4 or less (you agree it's bad). Strong = within 2 and averaging 6+. Otherwise Needs Check-in. */
export function badge(a: number, b: number): Tone {
  const gap = Math.abs(a - b), avg = (a + b) / 2;
  if (gap >= 4 || avg <= 4) return 'gap';
  if (gap <= 2 && avg >= 6) return 'strong';
  return 'check';
}

export interface PlanItem extends Suggestion { priority: GoalItem['priority']; quarter: GoalItem['quarter'] }
export interface Plan { p1: PlanItem[]; p2: PlanItem[]; p3: PlanItem[] }

export function buildPlan(rows: { key: VibeKey; a: number; b: number }[], split: Partial<Record<BudgetBucket, number>>): Plan {
  const mk = (sg: Suggestion, priority: PlanItem['priority'], quarter: PlanItem['quarter']): PlanItem => ({ ...sg, priority, quarter });
  const by = (t: Tone) => rows.filter((r) => badge(r.a, r.b) === t).map((r) => ({ r, sg: VIBE_ACTIONS[r.key][t] }));
  const strong = by('strong').sort((x, y) => y.r.a + y.r.b - (x.r.a + x.r.b)).slice(0, 2);
  const dreams = BUDGET_BUCKETS.filter((x) => (split[x.key] ?? 0) > 0).sort((x, y) => (split[y.key] ?? 0) - (split[x.key] ?? 0)).slice(0, 2);
  return {
    p1: by('gap').map((x) => mk(x.sg, 'p1-immediate', 'Q1')),
    p2: by('check').map((x) => mk(x.sg, 'p2-consistency', 'Q2')),
    p3: [...strong.map((x) => mk(x.sg, 'p3-big-dream', 'Q4')), ...dreams.map((x) => mk(DREAM_ACTIONS[x.key], 'p3-big-dream', 'Q4'))],
  };
}
