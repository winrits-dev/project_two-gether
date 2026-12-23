import { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, type Timestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { AnalyticsDaily, AnalyticsSummary, ErrorLog, FeedbackDoc, TipDoc } from '../../types';

// undefined = still loading, null = doc missing. Every query here targets anonymous collections only.
export function useSummary() {
  const [s, setS] = useState<AnalyticsSummary | null | undefined>(undefined);
  useEffect(() => onSnapshot(doc(db, 'analytics', 'summary'), (d) => setS(d.exists() ? (d.data() as AnalyticsSummary) : null), () => setS(null)), []);
  return s;
}

function useList<T>(name: string, ...q: Parameters<typeof query>[1][]) {
  const [rows, setRows] = useState<(T & { id: string })[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => onSnapshot(query(collection(db, name), ...q), (s) => setRows(s.docs.map((d) => ({ id: d.id, ...(d.data() as T) }))), () => setError(true)), []); // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, error };
}

export const useDaily = () => useList<Partial<AnalyticsDaily>>('analyticsDaily');
export const useFeedback = () => useList<FeedbackDoc>('feedback', orderBy('createdAt', 'desc'), limit(300));
export const useAllTips = () => useList<TipDoc>('tipsLibrary');
export const useErrorLogs = () => useList<ErrorLog>('errorLogs', orderBy('createdAt', 'desc'), limit(50));

export const when = (t?: Timestamp | null) => t?.toDate?.().toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }) ?? '…';
