import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button, Card, Chip, Wordmark } from '../../components/ui';
import type { AgeGroup } from '../../types';

const AGES: AgeGroup[] = ['18-24', '25-29', '30-35', '36+'];

export function ProfileSetup({ uid, initialName }: { uid: string; initialName: string }) {
  const [name, setName] = useState(initialName);
  const [age, setAge] = useState<AgeGroup | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    await updateDoc(doc(db, 'users', uid), { displayName: name.trim(), ageGroup: age });
  };
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4 py-10">
      <Card className="w-full space-y-5">
        <Wordmark className="text-2xl" />
        <h1 className="text-2xl font-extrabold">Player 1, who are you?</h1>
        <label className="block space-y-1.5 text-sm font-semibold">
          What should your partner call you?
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30}
            className="min-h-11 w-full rounded-2xl border border-line bg-canvas px-4 text-base" />
        </label>
        <div className="space-y-2">
          <p className="text-sm font-semibold">Age group <span className="font-normal text-muted">(picks your cards &amp; tips)</span></p>
          <div className="flex flex-wrap gap-2">
            {AGES.map((a) => <Chip key={a} active={age === a} onClick={() => setAge(a)}>{a}</Chip>)}
          </div>
        </div>
        <Button className="w-full" disabled={!name.trim() || !age || busy} onClick={save}>Next</Button>
      </Card>
    </main>
  );
}
