import type { BudgetBucket, GoalItem, VibeKey } from '../types';

export type Tone = 'gap' | 'check' | 'strong';
export type Suggestion = Pick<GoalItem, 'category' | 'title' | 'firstTinyStep' | 'supportChip'>;
const s = (category: GoalItem['category'], title: string, firstTinyStep: string, supportChip: string): Suggestion => ({ category, title, firstTinyStep, supportChip });

/** One suggestion per Vibe Check category and badge. Editable copy: the Action Plan is built from these. */
export const VIBE_ACTIONS: Record<VibeKey, Record<Tone, Suggestion>> = {
  romance: {
    gap: s('us', 'Rebuild our closeness', 'Book one phone-free date night this month', "I'll plan the first one"),
    check: s('us', 'Keep romance on the calendar', 'Pick a weekly 20-minute us-time slot', "I'll protect it, no rescheduling"),
    strong: s('us', 'Celebrate what works in romance', 'Plan one surprise date each quarter', "I'll plan the surprises"),
  },
  comms: {
    gap: s('us', 'Talk it out, kindly', 'Start a 10-minute Sunday check-in', "I'll listen first and fix later"),
    check: s('us', 'Make talking easier', 'Ask one "what do you need?" a week', "I'll ask before assuming"),
    strong: s('us', 'Keep our communication streak', 'Share one appreciation every night', "I'll say it out loud"),
  },
  fun: {
    gap: s('us', 'Bring play back', 'Try one new activity together this month', "I'll say yes to trying it"),
    check: s('us', 'Protect our fun time', 'Set a monthly no-agenda outing', "I'll put it in my calendar"),
    strong: s('travel', 'Level up our fun', 'Pick one adventure for the year', "I'll research the options"),
  },
  health: {
    gap: s('fitness', 'Reset our energy', 'Walk together 3 evenings a week', "I'll go even when I'm tired"),
    check: s('fitness', 'Small health wins', 'Cook one healthy meal together weekly', "I'll handle the grocery list"),
    strong: s('fitness', 'Stay strong together', 'Pick a shared goal (a 5K or a class)', "I'll sign us up"),
  },
  money: {
    gap: s('savings', 'Get on the same money page', 'Hold a 30-minute money talk and list our top 3 goals', "I'll bring my numbers, no judgment"),
    check: s('savings', 'Make money talk routine', 'Auto-save a small amount each payday', "I'll set up the transfer"),
    strong: s('savings', 'Grow what is working', 'Open a shared goal fund', "I'll track it monthly"),
  },
};

/** Big-dream suggestions for the buckets you put the most fun-budget coins into. */
export const DREAM_ACTIONS: Record<BudgetBucket, Suggestion> = {
  travel: s('travel', 'Take our big trip', 'Pick 3 destinations and a budget', "I'll research flights"),
  dates: s('us', 'Date-night budget plan', 'Set a monthly date budget', "I'll find the spots"),
  hobbies: s('us', 'Invest in our hobbies', 'Pick one class or piece of gear', "I'll book the first session"),
  staycations: s('travel', 'Plan a staycation', 'Block a weekend on the calendar', "I'll book the stay"),
  gifts: s('us', 'Celebrate each other', 'List 3 birthday and anniversary ideas', "I'll keep the list"),
};
