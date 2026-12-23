import { useEffect, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { appMeta } from '../../lib/errorLog';
import { Button, Chip, ChipGroup } from '../../components/ui';
import { Modal } from '../../components/Modal';
import type { FeedbackDoc } from '../../types';

const CATS: [FeedbackDoc['category'], string][] = [['bug', '🐛 Bug Report'], ['feature', '✨ Feature Idea'], ['ux', '🎨 Design / UX'], ['other', '💬 Other']];
const MOODS = ['😞', '🙁', '😐', '🙂', '😍'];

export function FeedbackSheet({ uid, onClose }: { uid: string; onClose: () => void }) {
  const [cat, setCat] = useState<FeedbackDoc['category']>('feature');
  const [rating, setRating] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [anon, setAnon] = useState(true);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const send = async () => {
    setState('sending');
    try {
      await addDoc(collection(db, 'feedback'), { uid: anon ? null : uid, category: cat, message: msg.trim(), rating, status: 'new', meta: appMeta(), createdAt: serverTimestamp() });
      setState('done');
    } catch { setState('error'); }
  };

  return (
    <Modal title="Send Feedback 💡" onClose={onClose}
      footer={state === 'done' ? undefined : <Button className="w-full" disabled={msg.trim().length < 5 || state === 'sending'} onClick={send}>{state === 'sending' ? 'Sending…' : 'Send'}</Button>}>
        {state === 'done' ? (
          <div className="space-y-3 py-6 text-center"><p className="text-5xl">💛</p><p className="font-hand text-3xl">Thank you!</p><p className="text-muted">We read every one.</p><Button onClick={onClose}>Close</Button></div>
        ) : (
          <>
            <ChipGroup label="Topic">{CATS.map(([v, l]) => <Chip key={v} active={cat === v} onClick={() => setCat(v)}>{l}</Chip>)}</ChipGroup>
            <ChipGroup label="How are you feeling about the app?" hint="(optional)" className="!gap-1">
              {MOODS.map((m, i) => <button key={m} aria-label={`${i + 1} of 5`} aria-pressed={rating === i + 1} onClick={() => setRating(rating === i + 1 ? null : i + 1)}
                className={`grid size-12 place-items-center rounded-2xl text-2xl ${rating === i + 1 ? 'bg-butter/50' : 'opacity-60'}`}>{m}</button>)}
            </ChipGroup>
            <label className="block text-sm font-semibold">What&apos;s on your mind? <span className="font-normal text-muted">({msg.length}/2000)</span>
              <textarea value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} rows={5} className="mt-1 w-full rounded-2xl border border-line bg-canvas p-3" placeholder="Please don't include private details from your answers." />
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="size-5 accent-[var(--terracotta)]" />Send anonymously</label>
            <p className="text-xs text-muted">We also attach the screen you&apos;re on, your device type and the app version. Nothing else.</p>
            {state === 'error' && <p role="alert" className="text-sm text-terracotta">Couldn&apos;t send that. Try again?</p>}
          </>
        )}
    </Modal>
  );
}
