import { useState } from 'react';
import { Button, Card, Chip, Wordmark } from '../../components/ui';
import { createCouple, joinCouple } from './api';
import type { CoupleDoc } from '../../types';

const STAGES: [CoupleDoc['lifeStage'], string][] = [
  ['dating', 'Dating'], ['living-in', 'Living together'], ['engaged', 'Engaged'], ['married', 'Married'],
];

export function Pairing({ uid, name }: { uid: string; name: string }) {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [stage, setStage] = useState<CoupleDoc['lifeStage']>('dating');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async () => {
    setBusy(true); setErr('');
    try { await (mode === 'create' ? createCouple(uid, name, stage) : joinCouple(uid, name, code)); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); setBusy(false); }
  };

  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4 py-10">
      <Card className="w-full space-y-5">
        <Wordmark className="text-2xl" />
        <h1 className="text-2xl font-extrabold">Player 2 joins the game</h1>
        <div className="flex gap-2">
          <Chip active={mode === 'create'} onClick={() => setMode('create')}>Start our space</Chip>
          <Chip active={mode === 'join'} onClick={() => setMode('join')}>I have a code</Chip>
        </div>
        {mode === 'create' ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold">Where are you two at?</p>
            <div className="flex flex-wrap gap-2">
              {STAGES.map(([v, l]) => <Chip key={v} active={stage === v} onClick={() => setStage(v)}>{l}</Chip>)}
            </div>
          </div>
        ) : (
          <label className="block space-y-1.5 text-sm font-semibold">
            Your partner&apos;s 6-character code
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6}
              autoCapitalize="characters" placeholder="ABC123"
              className="min-h-11 w-full rounded-2xl border border-line bg-canvas px-4 text-center font-mono text-2xl tracking-[0.3em]" />
          </label>
        )}
        {err && <p role="alert" className="text-sm text-terracotta">{err}</p>}
        <Button className="w-full" disabled={busy || (mode === 'join' && code.length !== 6)} onClick={go}>
          {mode === 'create' ? 'Get our invite code' : 'Join them'}
        </Button>
      </Card>
    </main>
  );
}
