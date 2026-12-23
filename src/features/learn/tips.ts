import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { SEED_TIPS } from '../../content/seedTips';
import type { AgeGroup, GoalItem, TipDoc } from '../../types';
import type { NewGoal } from '../tracker/api';

export type Tip = TipDoc & { id: string };
const CATEGORY_TO_GOAL: Record<TipDoc['category'], GoalItem['category']> = { money: 'savings', travel: 'travel', fitness: 'fitness', relationship: 'us', planning: 'us' };

/** Live tips from Firestore; the built-in starter set is used when the collection is empty or unreadable. */
export function useTips() {
  const [state, setState] = useState<{ tips: Tip[]; starter: boolean } | null>(null);
  useEffect(() => {
    const starter = { tips: SEED_TIPS.map((t, i) => ({ ...t, id: `starter-${i}` })), starter: true };
    return onSnapshot(query(collection(db, 'tipsLibrary'), where('active', '==', true)),
      (s) => setState(s.empty ? starter : { tips: s.docs.map((d) => ({ id: d.id, ...(d.data() as TipDoc) })), starter: false }),
      () => setState(starter));
  }, []);
  return state;
}

export const visibleTips = (tips: Tip[], age: AgeGroup | 'all', category: TipDoc['category'] | 'all') =>
  tips.filter((t) => (age === 'all' || t.ageGroups.includes(age)) && (category === 'all' || t.category === category));

/** What the Goal Planner opens with when you tap "+ Add as 2027 Goal". */
export const toPrefill = (t: TipDoc): Partial<NewGoal> => ({ title: t.title.slice(0, 80), category: CATEGORY_TO_GOAL[t.category], quarter: 'Q1', priority: 'p2-consistency' });
