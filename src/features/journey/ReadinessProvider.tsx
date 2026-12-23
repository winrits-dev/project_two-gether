import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { doc, getCountFromServer, collection, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { Couple } from '../../hooks/useCouple';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import type { AnswersDoc, YearReviewDoc } from '../../types';
import { isAnswered } from '../cards/cardTypes';
import { usePartnerDocs } from '../cards/usePresence';
import { usePlan } from '../tracker/api';
import { buildJourney, isReady, needsFor, VIBE_MIN, vibeCount, type Facts, type Need, type OutputId, type Phase } from './readiness';

interface Ctx { loading: boolean; review: YearReviewDoc | null; facts: Facts; outputs: Record<OutputId, { needs: Need[]; ready: boolean }>; phases: Phase[]; next: ReturnType<typeof buildJourney>['next']; personal: { done: number; total: number; vibeDone: boolean } }
const Readiness = createContext<Ctx | null>(null);
export const useReadiness = () => useContext(Readiness)!;

/** One place that knows what is done and what is missing, shared by Home, the sidebar and the output pages. */
export function ReadinessProvider({ couple, uid, children }: { couple: Couple; uid: string; children: ReactNode }) {
  const cid = couple.id, rid = reviewId(cid);
  const review = useYearReview(cid);
  const partners = usePartnerDocs(rid);
  const { items } = usePlan(cid);
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const [mine, setMine] = useState<AnswersDoc | null>(null);
  const [vibeBoth, setVibeBoth] = useState(false);
  const revealed = review?.status === 'revealed';

  useEffect(() => onSnapshot(doc(db, 'yearReviews', rid, 'answers', uid), (s) => setMine(s.exists() ? (s.data() as AnswersDoc) : null), () => {}), [rid, uid]);

  // Counting photos by listening to the collection would download every (~160 KB) photo, so a counter lives on the review.
  // Couples that existed before the counter get it filled in once.
  useEffect(() => {
    if (!review || review.photoCount !== undefined) return;
    getCountFromServer(collection(db, 'yearReviews', rid, 'photos')).then((c) => updateDoc(doc(db, 'yearReviews', rid), { photoCount: c.data().count })).catch(() => {});
  }, [review, rid]);

  // Both Vibe Checks can only be read after the reveal.
  useEffect(() => {
    if (!revealed) { setVibeBoth(false); return; }
    Promise.all(couple.partnerIds.map(async (id) => (await getDoc(doc(db, 'yearReviews', rid, 'answers', id))).data() as AnswersDoc | undefined))
      .then(([a, b]) => setVibeBoth(vibeCount(a) >= VIBE_MIN && vibeCount(b) >= VIBE_MIN)).catch(() => {});
  }, [revealed, rid, couple.partnerIds]);

  return <Provide {...{ couple, uid, review, partners, mine, vibeBoth, goals: items?.length ?? 0, partnerId, loading: !review || !items }}>{children}</Provide>;
}

function Provide({ couple, uid, review, partners, mine, vibeBoth, goals, partnerId, loading, children }: {
  couple: Couple; uid: string; review: YearReviewDoc | null; partners: ReturnType<typeof usePartnerDocs>; mine: AnswersDoc | null; vibeBoth: boolean; goals: number; partnerId?: string; loading: boolean; children: ReactNode;
}) {
  const value = useMemo<Ctx>(() => {
    const facts: Facts = { revealed: review?.status === 'revealed', photos: review?.photoCount ?? 0, word: review?.wordOfTheYear ?? '', goals, vibeBoth };
    const personalIds = (mine?.deck ?? []).filter((id) => isAnswered(id, mine!) !== null);
    const personalDone = mine ? personalIds.filter((id) => isAnswered(id, mine) === true).length : 0;
    const vibeDone = vibeCount(mine ?? undefined) >= VIBE_MIN;
    const { phases, next } = buildJourney({
      paired: couple.partnerIds.length === 2, partnerName: (partnerId && couple.partnerNames[partnerId]) || 'your partner', status: review?.status,
      personalDone, personalTotal: personalIds.length || 12, vibeDone, realizations: mine?.realizations?.length ?? 0, photos: facts.photos,
      mineLocked: !!partners[uid]?.submitted, theirsLocked: !!(partnerId && partners[partnerId]?.submitted), facts,
    });
    const outputs = Object.fromEntries((['answers', 'report', 'wrapped', 'vision'] as OutputId[]).map((id) => { const needs = needsFor(id, facts); return [id, { needs, ready: isReady(needs) }]; })) as Ctx['outputs'];
    return { loading, review, facts, outputs, phases, next, personal: { done: personalDone, total: personalIds.length, vibeDone } };
  }, [review, goals, vibeBoth, mine, partners, couple, uid, partnerId, loading]);
  return <Readiness.Provider value={value}>{children}</Readiness.Provider>;
}
