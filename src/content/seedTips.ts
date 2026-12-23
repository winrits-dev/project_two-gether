import type { TipDoc } from '../types';
import { PLAN_YEAR } from '../lib/year';

type Seed = Omit<TipDoc, 'actionLabel' | 'source' | 'active'>;
const A = ['18-24', '25-29', '30-35', '36+'] as const;
const t = (category: TipDoc['category'], ageGroups: TipDoc['ageGroups'], title: string, body: string): Seed => ({ category, ageGroups, title, body });

// Starter tips shown until you add your own in the /dev Tips CMS. Live tips in Firestore replace these entirely.
export const SEED_TIPS: TipDoc[] = ([
  t('money', ['18-24', '25-29'], 'Start a tiny emergency fund', 'Even ₱500 a payday adds up. Aim for one month of expenses first, then build toward three. Put it in a separate account so it is harder to touch.'),
  t('money', ['25-29', '30-35'], 'Hold a monthly money date', 'Pick one evening a month to look at spending together, with snacks. Keep it to 30 minutes and end with one thing you are proud of.'),
  t('money', ['30-35', '36+'], 'Make a guilt-free fun budget', 'Agree on a monthly amount each of you can spend with zero explanations. It protects savings and removes the little arguments.'),
  t('money', [...A], 'Name your top 3 shared money goals', 'Write them down together, in order. When you both know what you are saving for, saying no to small things gets easier.'),
  t('money', ['36+'], 'Check your safety net', 'Review insurance, beneficiaries and your emergency fund once a year. Ten calm minutes now beat a stressful scramble later.'),
  t('travel', ['18-24', '25-29'], 'Plan one budget trip', 'Pick a place within a few hours of home and split the cost evenly. Short trips build the memories and the saving habit.'),
  t('travel', ['25-29', '30-35'], 'Book the big trip early', 'Set a date and a budget, then save toward it every payday. Early booking usually means lower fares and a real deadline.'),
  t('travel', [...A], 'Try a staycation weekend', 'Switch off notifications and treat your own city like a trip: new cafe, new neighborhood, one proper dinner out.'),
  t('fitness', ['18-24', '25-29'], 'Walk together three evenings a week', 'Twenty minutes is enough. Walking side by side makes it easier to talk, and you only need to start.'),
  t('fitness', ['30-35', '36+'], 'Pick one shared fitness goal', 'A 5K, a weekly class or a hiking trail. A shared goal means someone is counting on you to show up.'),
  t('fitness', [...A], 'Cook one healthy meal together weekly', 'Choose a recipe each, take turns leading, and keep dishes simple. It counts as a date too.'),
  t('relationship', ['18-24', '25-29'], 'Share one thing you appreciated today', 'Say it at bedtime. Appreciation said out loud, even small, is one of the strongest habits couples can keep.'),
  t('relationship', ['25-29', '30-35'], 'Try a Sunday 10-minute check-in', 'Ask: what felt good this week, and what do you need next week? Listen first, fix later.'),
  t('relationship', ['36+'], 'Protect a ritual you love', 'A morning coffee, an evening walk, a Sunday meal. Name it and guard it from the calendar.'),
  t('planning', ['25-29', '30-35', '36+'], 'Set one boundary for the year', 'Work hours, screen time or social plans. Choose it together and write it down so it sticks.'),
  t('planning', [...A], 'Do a quarterly check-in', 'Four times a year, review your goals together: what is done, what is stuck, what to drop. Small adjustments beat annual overhauls.'),
] as Seed[]).map((s) => ({ ...s, actionLabel: `Add to ${PLAN_YEAR} Plan`, source: '', active: true }));
