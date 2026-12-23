import { useEffect, useState } from 'react';
import { addDoc, collection, deleteDoc, deleteField, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { GoalItem, GoalsDoc } from '../../types';
import { GOALS } from '../../lib/year';

export type Goal = GoalItem & { id: string };
export type NewGoal = Omit<GoalItem, 'completedAt'>;
const PRIORITY_ORDER: Record<GoalItem['priority'], number> = { 'p1-immediate': 0, 'p2-consistency': 1, 'p3-big-dream': 2 };

export function usePlan(cid: string) {
  const [items, setItems] = useState<Goal[] | null>(null);
  const [checkIns, setCheckIns] = useState<GoalsDoc['checkIns']>({});
  useEffect(() => onSnapshot(collection(db, GOALS, cid, 'items'), (s) =>
    setItems(s.docs.map((d) => ({ id: d.id, ...(d.data() as GoalItem) })).sort((a, b) => a.quarter.localeCompare(b.quarter) || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.title.localeCompare(b.title)))), [cid]);
  useEffect(() => onSnapshot(doc(db, GOALS, cid), (s) => setCheckIns((s.data() as GoalsDoc | undefined)?.checkIns ?? {})), [cid]);
  return { items, checkIns };
}

// Firestore rejects `undefined`, so optional fields are only included when set.
export const addGoal = (cid: string, g: NewGoal) =>
  addDoc(collection(db, GOALS, cid, 'items'), Object.fromEntries(Object.entries(g).filter(([, v]) => v !== undefined)));

export const setStatus = (cid: string, id: string, status: GoalItem['status']) =>
  updateDoc(doc(db, GOALS, cid, 'items', id), { status, completedAt: status === 'done' ? serverTimestamp() : deleteField() });
/** Firestore rejects `undefined`, so only the fields you pass are written. */
export const updateGoal = (cid: string, id: string, patch: Partial<NewGoal>) =>
  updateDoc(doc(db, GOALS, cid, 'items', id), Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));

/** One-line add: everything but the title and quarter gets a sensible default. */
export const quickAdd = (cid: string, title: string, quarter: GoalItem['quarter'], over: Partial<NewGoal> = {}) =>
  addGoal(cid, { category: 'us', owner: 'both', priority: 'p2-consistency', firstTinyStep: '', supportChip: '', status: 'planned', ...over, title: title.trim().slice(0, 80), quarter });

export const setProgress = (cid: string, id: string, currentValue: number) => updateDoc(doc(db, GOALS, cid, 'items', id), { currentValue });
export const removeGoal = (cid: string, id: string) => deleteDoc(doc(db, GOALS, cid, 'items', id));
export const saveCheckIn = (cid: string, q: 'q1' | 'q2' | 'q3', note: string) => setDoc(doc(db, GOALS, cid), { checkIns: { [q]: note } }, { merge: true });
