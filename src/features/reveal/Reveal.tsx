import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { doc, getDoc, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { db } from '../../lib/firebase';
import { bumpDaily } from '../../lib/analytics';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import type { Couple } from '../../hooks/useCouple';
import type { AnswersDoc, YearReviewDoc } from '../../types';
import { Button, Card } from '../../components/ui';
import { useNow, usePartnerDocs } from '../cards/usePresence';
import { coupleStats } from './stats';

const LEAD_MS = 4000; // 1s "get ready" + 3-2-1

export function Reveal({ couple, uid }: { couple: Couple; uid: string }) {
  const rid = reviewId(couple.id);
  const review = useYearReview(couple.id);
  const partners = usePartnerDocs(rid);
  const now = useNow(100);
  const [go, setGo] = useState(false);
  const fired = useRef(false);

  const iAmA = couple.partnerIds[0] === uid;
  const partnerId = couple.partnerIds.find((p) => p !== uid)!;
  const partnerName = couple.partnerNames[partnerId] ?? 'Your partner';
  const mine = partners[uid], theirs = partners[partnerId];
  const bothReady = !!mine?.lockedRevealReady && !!theirs?.lockedRevealReady;
  const at = review?.revealCountdownAt?.toMillis() ?? null;
  const remaining = at === null ? null : at - now; // shortcut: compares device clocks, so a skewed phone clock shifts its countdown by the skew; upgrade: offset from a server timestamp
  const reviewRef = doc(db, 'yearReviews', rid);

  // Only Partner A starts the clock, so the two clients can't write competing timestamps.
  useEffect(() => {
    if (iAmA && review?.status === 'ready-to-reveal' && bothReady && at === null)
      updateDoc(reviewRef, { revealCountdownAt: Timestamp.fromMillis(Date.now() + LEAD_MS) }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iAmA, review?.status, bothReady, at]);

  useEffect(() => {
    if (remaining === null || remaining > 0 || fired.current || review?.status !== 'ready-to-reveal') return;
    fired.current = true;
    confetti({ disableForReducedMotion: true, particleCount: 160, spread: 90, origin: { y: 0.6 }, colors: ['#D9826C', '#8FA998', '#F4D37B', '#C5B4E3'] });
    // A finalizes; B steps in 2.5s later only if A didn't (e.g. A closed the tab).
    setTimeout(async () => {
      const cur = (await getDoc(reviewRef)).data() as YearReviewDoc | undefined;
      if (cur?.status !== 'ready-to-reveal') return;
      const [a, b] = await Promise.all(couple.partnerIds.map(async (id) => (await getDoc(doc(db, 'yearReviews', rid, 'answers', id))).data() as AnswersDoc | undefined));
      await updateDoc(reviewRef, { status: 'revealed', revealedAt: serverTimestamp(), coupleArchetype: coupleStats(a, b).archetype });
      bumpDaily('wrapsUnlocked');
    }, iAmA ? 0 : 2500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, review?.status]);

  useEffect(() => {
    if (review?.status !== 'revealed') return;
    const t = setTimeout(() => setGo(true), fired.current ? 1500 : 0); // let the confetti land first
    return () => clearTimeout(t);
  }, [review?.status]);

  if (go) return <Navigate to="/together" replace />;
  if (!review) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">Warming up the projector…</p>;

  const count = remaining === null ? null : remaining > 3000 ? 'Get ready…' : remaining > 0 ? String(Math.ceil(remaining / 1000)) : '🎉';

  let body;
  if (review.status === 'in-progress') {
    body = <>
      <p className="text-5xl">🔒</p>
      <h1 className="font-serif text-2xl font-extrabold">Not quite yet</h1>
      <p className="text-muted">The reveal opens when you <em>both</em> lock your answers. {theirs?.submitted ? 'Your partner is done, just you left!' : `${partnerName} is still on the cards.`}</p>
      <Link to="/cards" className="inline-flex min-h-11 items-center rounded-2xl bg-terracotta px-5 font-bold text-on-accent">Back to the cards</Link>
    </>;
  } else if (count) {
    body = <AnimatePresence mode="wait">
      <motion.p key={count} initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
        className="font-serif text-8xl font-extrabold text-terracotta" role="status">{count}</motion.p>
    </AnimatePresence>;
  } else {
    body = <>
      <p className="text-5xl">🎬</p>
      <h1 className="font-serif text-2xl font-extrabold">Double-key vault</h1>
      <p className="text-muted">Both of you tap Ready. Then the 3-2-1 starts on both screens at once.</p>
      <div className="flex justify-center gap-6 text-sm font-semibold" aria-live="polite">
        <span>{mine?.lockedRevealReady ? '✅' : '⬜'} You</span><span>{theirs?.lockedRevealReady ? '✅' : '⬜'} {partnerName}</span>
      </div>
      <Button className="w-full" disabled={!!mine?.lockedRevealReady}
        onClick={() => updateDoc(doc(db, 'yearReviews', rid, 'partners', uid), { lockedRevealReady: true })}>
        {mine?.lockedRevealReady ? `Waiting for ${partnerName}…` : 'Ready to Reveal'}
      </Button>
    </>;
  }
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4 pb-24">
      <Card className="w-full space-y-4 py-10 text-center">{body}</Card>
    </main>
  );
}
