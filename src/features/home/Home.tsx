import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, MessageSquarePlus, Settings as Cog } from 'lucide-react';
import { logOut } from '../../hooks/useAuth';
import type { Couple } from '../../hooks/useCouple';
import { Button, Card, Washi, Wordmark } from '../../components/ui';
import { TeaserCarousel } from '../teaser/Teaser';
import { useYearReview } from '../../hooks/useYearReview';
import { FeedbackSheet } from '../feedback/FeedbackSheet';
import { Journey, NextStep } from '../journey/Journey';

export function Home({ couple, uid, isDev }: { couple: Couple; uid: string; isDev: boolean }) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const status = useYearReview(couple.id)?.status;
  const paired = couple.partnerIds.length === 2;
  const partnerId = couple.partnerIds.find((p) => p !== uid);
  const partner = partnerId ? couple.partnerNames[partnerId] : null;

  const share = async () => {
    const text = `Join me on Two-Gether! Code: ${couple.inviteCode}`;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch { /* cancelled */ } }
    await navigator.clipboard.writeText(couple.inviteCode);
    setCopied(true);
  };

  return (
    <main className="w-full space-y-3 px-4 pb-28 pt-4 md:space-y-4 md:px-8 md:pb-10 lg:flex lg:h-full lg:min-h-[640px] lg:flex-col lg:overflow-hidden lg:px-10 lg:py-5">
      <h1 className="sr-only">Home</h1>
      <header className="sticky top-0 z-10 -mx-4 -mt-4 flex items-center justify-between border-b border-line bg-canvas/95 px-4 py-1 backdrop-blur md:hidden">
        <Wordmark className="text-2xl" />
        <div className="flex items-center">
          {isDev && <Link to="/dev" className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-terracotta">Dev</Link>}
          <Link to="/settings" aria-label="Settings" className="grid size-11 place-items-center rounded-2xl text-muted hover:text-ink"><Cog size={22} /></Link>
          <button aria-label="Send feedback" onClick={() => setFeedback(true)} className="grid size-11 place-items-center rounded-2xl text-muted hover:text-ink"><MessageSquarePlus size={22} /></button>
          <button aria-label="Sign out" onClick={logOut} className="grid size-11 place-items-center rounded-2xl text-muted hover:text-ink"><LogOut size={22} /></button>
        </div>
      </header>

      {paired ? <NextStep /> : (
        <Card tilt={-0.5} className="relative space-y-3 text-center lg:flex lg:items-center lg:justify-between lg:space-y-0 lg:text-left !py-3">
          <Washi className="-top-2 right-8" />
          <p className="font-hand text-2xl text-terracotta">Waiting for Player 2…</p>
          <p className="font-mono text-4xl font-bold tracking-[0.3em]" aria-label={`Invite code ${couple.inviteCode.split('').join(' ')}`}>
            {couple.inviteCode}
          </p>
          <Button onClick={share}>{copied ? 'Copied ✓' : 'Share invite'}</Button>
        </Card>
      )}
      <Journey />
      <section className="min-w-0 space-y-1 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        <div className="flex items-center justify-between gap-2"><h2 className="font-bold">{status === 'revealed' ? 'Your outputs' : "What you'll unlock together"}</h2>
          {status === 'revealed' && <Link to="/present" state={{ from: '/' }} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-xl px-2 text-sm font-bold text-terracotta hover:bg-tray">▶ Present full year deck</Link>}</div>
        <div className="lg:min-h-0 lg:flex-1"><TeaserCarousel wide unlocked={status === 'revealed'} /></div>
      </section>
      {feedback && <FeedbackSheet uid={uid} onClose={() => setFeedback(false)} />}
    </main>
  );
}
