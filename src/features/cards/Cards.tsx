import { useEffect, useRef, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHint } from '../../components/PageHint';
import { lockRequirements, MIN_PHOTOS, VIBE_MIN, vibeCount } from '../journey/readiness';
import { db } from '../../lib/firebase';
import { bumpDaily } from '../../lib/analytics';
import { shuffleCard, REFLECTION_BY_ID } from '../../content/questions';
import { reviewId, useYearReview } from '../../hooks/useYearReview';
import type { Couple } from '../../hooks/useCouple';
import type { AgeGroup } from '../../types';
import { Link, NavLink } from 'react-router-dom';
import { BottomBar, Button, Card } from '../../components/ui';
import { isOnline, useNow, usePresence } from './usePresence';
import { useAnswers } from './useAnswers';
import { Nudges } from './Nudges';
import { CoinsCard, HalfCard, IcebreakerCard, isAnswered, MoneyCard, ReflectionCard, VibeCard, type CardCtx } from './cardTypes';

function PresencePill({ name, p, total }: { name: string; p: ReturnType<typeof usePresence>[string] | undefined; total: number }) {
  const online = isOnline(p, useNow());
  return (
    <p className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-sm font-semibold shadow-card" aria-live="polite">
      <span className={`size-2.5 rounded-full ${online ? 'bg-sage' : 'bg-line'}`} />
      {!p ? `${name} hasn't joined the cards yet` : online ? `${name} is here — Card ${Math.min(p.currentCardIndex + 1, total)}/${total}` : `${name} stepped away`}
    </p>
  );
}

/** "Cards | Realizations" switcher shared by both pages. */
export function CardsTabs() {
  const tab = (to: string, label: string) => (
    <NavLink to={to} end className={({ isActive }) =>
      `inline-flex min-h-11 items-center rounded-2xl border-[1.5px] px-4 text-sm font-bold ${isActive ? 'border-ink bg-sage text-on-accent' : 'border-edge bg-tray text-ink hover:border-ink/60'}`}>{label}</NavLink>
  );
  return <nav aria-label="Cards sections" className="flex gap-2">{tab('/cards', 'Cards')}{tab('/realizations', 'Our realizations')}</nav>;
}

export function Cards({ couple, uid, name, age }: { couple: Couple; uid: string; name: string; age: AgeGroup }) {
  const rid = reviewId(couple.id);
  const review = useYearReview(couple.id);
  const { answers, update, flush } = useAnswers(rid, uid, age);
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const partnerName = (partnerId && couple.partnerNames[partnerId]) || 'Your partner';
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const total = answers?.deck.length ?? 0;
  const partners = usePresence(rid, uid, index, total);
  const controls = useDragControls();
  const started = useRef(false);

  const mine = partners[uid];
  const theirs = partnerId ? partners[partnerId] : undefined;
  const submitted = !!mine?.submitted;

  // Both locked => move the review to ready-to-reveal (rules only allow this when both submitted).
  useEffect(() => {
    if (mine?.submitted && theirs?.submitted && review?.status === 'in-progress')
      updateDoc(doc(db, 'yearReviews', rid), { status: 'ready-to-reveal' }).catch(() => {});
  }, [mine?.submitted, theirs?.submitted, review?.status, rid]);

  useEffect(() => { if (answers && !started.current) { started.current = true; bumpDaily('icebreakersStarted'); } }, [answers]);
  const cardId = answers?.deck[index];
  useEffect(() => { if (cardId && REFLECTION_BY_ID[cardId]) bumpDaily('reflectionsReached'); }, [cardId]);

  const go = (n: number) => { setDir(n > index ? 1 : -1); setIndex(Math.max(0, Math.min(total, n))); };
  useEffect(() => { // ← / → on a keyboard (not while typing)
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey || submitted) return;
      if (e.key === 'ArrowRight') go(index + 1); else if (e.key === 'ArrowLeft') go(index - 1);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  if (!answers) return <p className="grid min-h-dvh place-items-center font-hand text-3xl text-muted">Shuffling the deck…</p>;

  const ctx: CardCtx = {
    rid, cid: couple.id, uid, meName: name, partnerName, iAmA: couple.partnerIds[0] === uid, answers, update,
    shuffle: () => update((a) => ({ ...a, deck: shuffleCard(a.deck, index, age) })),
  };
  const lock = async () => { await flush(); await updateDoc(doc(db, 'yearReviews', rid, 'partners', uid), { submitted: true }); };
  const answeredNow = cardId ? isAnswered(cardId, answers) : null;
  const personal = answers.deck.filter((id) => isAnswered(id, answers) !== null); // Half & Half and the coins are shared, so they aren't "answered" in your own doc
  const doneCount = personal.filter((id) => isAnswered(id, answers) === true).length;
  const coopCount = total - personal.length;
  const req = lockRequirements(doneCount, personal.length, vibeCount(answers) >= VIBE_MIN);
  const vibeIdx = answers.deck.indexOf('vibe');
  const firstOpen = answers.deck.findIndex((id) => isAnswered(id, answers) === false);
  const photos = review?.photoCount ?? 0, rz = answers.realizations?.length ?? 0;

  const renderCard = () => {
    if (!cardId) return null;
    if (cardId.startsWith('ib')) return <IcebreakerCard id={cardId} c={ctx} />;
    if (cardId === 'vibe') return <VibeCard c={ctx} />;
    if (cardId === 'half') return <HalfCard c={ctx} />;
    if (cardId === 'money') return <MoneyCard c={ctx} />;
    if (cardId === 'coins') return <CoinsCard c={ctx} />;
    return <ReflectionCard id={cardId} c={ctx} />;
  };

  const lockScreen = (
    <div className="space-y-4 text-center">
      <p className="text-5xl">{submitted ? '🔒' : '🎬'}</p>
      <h2 className="font-serif text-2xl font-extrabold">{submitted ? 'Answers locked!' : 'That\'s the whole deck.'}</h2>
      {submitted ? (
        <p className="text-muted">
          {theirs?.submitted ? <>You both locked in! <Link to="/reveal" className="font-bold text-terracotta">Go to the reveal →</Link></> : `Waiting for ${partnerName} to lock theirs. No peeking until then.`}
        </p>
      ) : (
        <>
          <p className="text-muted">Once you lock, you can&apos;t change your answers. {partnerName} won&apos;t see a thing until you both do.</p>
          <ul id="lock-reqs" className="space-y-2 text-left" aria-label="Before you lock">
            {[
              { ok: req.vibeOk, req: true, label: `Vibe Check: rate at least ${VIBE_MIN} areas`, act: !req.vibeOk && vibeIdx >= 0 ? () => go(vibeIdx) : undefined, cta: 'Go' },
              { ok: req.enough, req: true, label: `Answer at least ${req.needed} of ${personal.length} cards (${doneCount} so far)`, act: !req.enough && firstOpen >= 0 ? () => go(firstOpen) : undefined, cta: 'Go' },
              { ok: rz > 0, req: false, label: `Realizations: ${rz} listed. Can't be added after the reveal`, to: '/realizations', cta: 'Add' },
              { ok: photos >= MIN_PHOTOS, req: false, label: `Photos: ${photos}/${MIN_PHOTOS}. Needed for Wrapped and the Vision Board`, to: '/scrapbook', cta: 'Add' },
            ].map((r) => (
              <li key={r.label} className={`flex items-center gap-3 rounded-2xl border p-3 text-sm ${r.ok ? 'border-ink/30 bg-sage/30' : 'border-edge bg-tray'}`}>
                {r.ok ? <Check size={18} strokeWidth={3} aria-label="Done" /> : <span aria-label={r.req ? 'Required' : 'Optional'} className="grid size-[18px] place-items-center rounded-full border-2 border-ink/50" />}
                <span className="flex-1 font-semibold">{r.label}{!r.req && !r.ok && <span className="font-normal text-muted"> (optional)</span>}</span>
                {!r.ok && r.act && <button onClick={r.act} className="min-h-11 rounded-xl border-[1.5px] border-ink bg-terracotta px-3 font-bold text-on-accent">{r.cta}</button>}
                {!r.ok && r.to && <Link to={r.to} className="inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-edge bg-card px-3 font-bold">{r.cta}</Link>}
              </li>
            ))}
          </ul>
          <Button onClick={lock} disabled={!req.ok} aria-describedby="lock-reqs" className="w-full">Lock My Answers 🔒</Button>
          {!req.ok && <p className="text-sm text-muted">Finish the two required items above to unlock this button.</p>}
        </>
      )}
    </div>
  );

  const minutes = Math.max(1, Math.ceil((total - index) * 0.2));
  const onLock = submitted || index >= total;
  return (
    <main className="w-full px-4 pb-44 pt-0 md:px-8 md:pb-24 lg:px-10">
      <h1 className="sr-only">Cards</h1>
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-3 bg-canvas/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 lg:-mx-10 lg:px-10">
        <CardsTabs />
        <div className="flex flex-wrap items-center gap-2">
          <PageHint id="cards">Tap an answer to choose it, then press Next. Skip anything you'd rather not answer. Your partner can't see a thing until the reveal.</PageHint>
          <PresencePill name={partnerName} p={theirs} total={total} />
          {!submitted && <span className="hidden rounded-full bg-lavender/40 px-3 py-1 font-mono text-xs sm:inline">~{minutes} min</span>}
          {partnerId && <Nudges rid={rid} uid={uid} partnerName={partnerName} />}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,44rem)_20rem] lg:justify-center">
        <div className="min-w-0 space-y-4">
          <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Deck progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(index, total)}>
            <div className="h-full rounded-full bg-terracotta transition-all" style={{ width: `${(Math.min(index, total) / total) * 100}%` }} />
          </div>

          <div className="relative">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div key={submitted ? 'lock' : index} custom={dir}
                initial={{ x: dir * 120, opacity: 0, rotate: dir * 3 }} animate={{ x: 0, opacity: 1, rotate: 0 }}
                exit={{ x: -dir * 120, opacity: 0, rotate: -dir * 3 }} transition={{ duration: 0.2 }}
                drag={submitted ? false : 'x'} dragListener={false} dragControls={controls} dragSnapToOrigin dragElastic={0.5}
                onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('input,textarea,button,select,[role=radio],[data-nodrag]')) controls.start(e); }}
                onDragEnd={(_, i) => { if (i.offset.x < -90) go(index + 1); else if (i.offset.x > 90) go(index - 1); }}
                className="touch-pan-y">
                <Card className="min-h-[18rem] sm:min-h-[22rem] lg:min-h-[26rem] lg:p-8">{onLock ? lockScreen : renderCard()}</Card>
              </motion.div>
            </AnimatePresence>
          </div>

          {!submitted && (
            <BottomBar>
              <Button variant="outline" disabled={index === 0} onClick={() => go(index - 1)} className="inline-flex items-center gap-1"><ChevronLeft size={18} aria-hidden /> Back</Button>
              <span className="font-mono text-sm text-muted" aria-live="polite">{Math.min(index + 1, total)} / {total}<span className="sm:hidden"> · ~{minutes} min</span></span>
              {index < total && (
                <Button variant={answeredNow === false ? 'outline' : 'primary'} onClick={() => go(index + 1)} className="inline-flex items-center gap-1" aria-label="Next card">
                  {index === total - 1 ? 'Review & lock' : answeredNow === false ? 'Skip' : 'Next'} <ChevronRight size={18} aria-hidden />
                </Button>
              )}
            </BottomBar>
          )}
          {!submitted && <p className="text-center text-xs text-muted md:hidden">You can also swipe the card left or right.</p>}
        </div>

        <aside className="hidden space-y-4 lg:block" aria-label="Deck overview">
          <Card>
            <h2 className="mb-1 font-bold">Your deck</h2>
            <p className="mb-3 text-sm text-muted">{doneCount} of {personal.length} answered · {coopCount} co-op</p>
            <ol className="grid grid-cols-5 gap-2">
              {answers.deck.map((id, i) => {
                const a = isAnswered(id, answers);
                return (
                  <li key={id + i}>
                    <button onClick={() => go(i)} aria-label={`Card ${i + 1}${a ? ', answered' : a === null ? ', co-op' : ''}`} aria-current={i === index && !onLock}
                      className={`grid size-11 w-full place-items-center rounded-xl border-[1.5px] font-mono text-sm font-bold ${
                        i === index && !onLock ? 'border-ink bg-butter text-on-accent' : a ? 'border-ink/40 bg-sage text-on-accent' : 'border-edge bg-tray text-ink'}`}>
                      {a && !(i === index && !onLock) ? <Check size={16} strokeWidth={3} aria-hidden /> : a === null && !(i === index && !onLock) ? <span aria-hidden>🤝</span> : i + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">{partnerName}</h2>
            <p className="text-sm text-muted">{!theirs ? "Hasn't started the cards yet." : theirs.submitted ? 'Locked their answers 🔒' : `On card ${Math.min(theirs.currentCardIndex + 1, theirs.totalCards || total)} of ${theirs.totalCards || total}`}</p>
          </Card>
        </aside>
      </div>
    </main>
  );
}
