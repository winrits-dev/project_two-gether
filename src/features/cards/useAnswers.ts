import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { buildDeck } from '../../content/questions';
import type { AgeGroup, AnswersDoc } from '../../types';

const empty = (age: AgeGroup, coupleId: string): AnswersDoc => ({
  deck: buildDeck(age, coupleId), realizations: [], icebreakers: {}, vibeRatings: {}, reflections: {},
  financials: { savedAmount: null, debtStatus: '', guiltFreeBudget: null },
});

/** Loads my private answers once, then autosaves the whole doc (debounced) on every change. */
export function useAnswers(rid: string, uid: string, age: AgeGroup) {
  const [answers, setAnswers] = useState<AnswersDoc | null>(null);
  const ref = doc(db, 'yearReviews', rid, 'answers', uid);
  const latest = useRef<AnswersDoc | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dirty = useRef(false);

  // Only writes when something changed. After the reveal the rules lock answers, so an unconditional save on leaving the page would be denied.
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!latest.current || !dirty.current) return;
    dirty.current = false;
    try { await setDoc(ref, latest.current); } catch { dirty.current = true; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rid, uid]);

  useEffect(() => {
    getDoc(ref).then((s) => {
      const a = s.exists() ? (s.data() as AnswersDoc) : empty(age, rid.replace(/_\d{4}$/, ''));
      latest.current = a;
      setAnswers(a);
      if (!s.exists()) { dirty.current = true; flush(); }
    });
    return () => { flush(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rid, uid]);

  const update = useCallback((fn: (a: AnswersDoc) => AnswersDoc) => {
    if (!latest.current) return;
    latest.current = fn(latest.current);
    dirty.current = true;
    setAnswers(latest.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  }, [flush]);

  return { answers, update, flush };
}
