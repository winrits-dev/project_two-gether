import type { GoalItem } from '../types';
import type { Suggestion } from './actions';

const g = (category: GoalItem['category'], title: string, firstTinyStep: string, supportChip: string): Suggestion => ({ category, title, firstTinyStep, supportChip });

/** Starter ideas for the Plan 2027 wizard: a few per focus area. Edit freely. */
export const GOAL_IDEAS: Record<GoalItem['category'], Suggestion[]> = {
  savings: [
    g('savings', 'Build a 3-month emergency fund', 'Auto-save a fixed amount every payday', "I'll set up the transfer"),
    g('savings', 'Pay off one debt', 'List every debt and pick the smallest first', "I'll keep us honest each month"),
    g('savings', 'Save for a shared big goal', 'Open a joint savings pot', "I'll check it with you monthly"),
  ],
  fitness: [
    g('fitness', 'Walk together 3 evenings a week', 'Pick the three evenings now', "I'll go even when I'm tired"),
    g('fitness', 'Finish a 5K together', 'Sign up for a race date', "I'll train with you"),
    g('fitness', 'Cook healthier at home', 'Plan one healthy dinner a week', "I'll do the grocery list"),
  ],
  travel: [
    g('travel', 'Take our big trip', 'Pick 3 destinations and a budget', "I'll research flights"),
    g('travel', 'One weekend getaway each quarter', 'Block the first weekend on the calendar', "I'll book the stay"),
    g('travel', 'Try a staycation', 'Choose a weekend and a new neighborhood', "I'll find the spots"),
  ],
  us: [
    g('us', 'Weekly date night', 'Pick a recurring night and protect it', "I'll plan every other one"),
    g('us', 'Sunday 10-minute check-in', 'Set a phone reminder for Sunday evening', "I'll listen first and fix later"),
    g('us', 'Learn something new together', 'Choose a class or a hobby to try', "I'll book the first session"),
  ],
  career: [
    g('career', 'Take one step toward a career goal', 'Write the goal and one next action', "I'll cheer you on and cover chores that week"),
    g('career', 'Protect focus time for each other', 'Agree on work-free evenings', "I'll keep my phone away"),
    g('career', 'Learn a new skill', 'Pick a course and a start date', "I'll study with you"),
  ],
};
