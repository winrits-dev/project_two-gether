import { doc, increment, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { AnalyticsDaily, AnalyticsSummary } from '../types';

type SummaryKey = Exclude<keyof AnalyticsSummary, 'updatedAt'>;

// Best-effort anonymous counters: never block or break the UI if a write is denied.
export function bump(field: SummaryKey, by: 1 | -1 = 1) {
  updateDoc(doc(db, 'analytics', 'summary'), { [field]: increment(by), updatedAt: serverTimestamp() }).catch(() => {});
}

export function bumpDaily(field: keyof AnalyticsDaily) {
  const ref = doc(db, 'analyticsDaily', new Date().toISOString().slice(0, 10));
  updateDoc(ref, { [field]: increment(1) }).catch(() => setDoc(ref, { [field]: 1 }).catch(() => {}));
}
