import { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { SEED_TIPS } from '../../content/seedTips';
import { Button, Card, Chip, ChipGroup, Field } from '../../components/ui';
import type { AgeGroup, TipDoc } from '../../types';
import { useAllTips } from './data';
import { PLAN_YEAR } from '../../lib/year';

const CATS: TipDoc['category'][] = ['money', 'travel', 'fitness', 'relationship', 'planning'];
const AGES: AgeGroup[] = ['18-24', '25-29', '30-35', '36+'];
const blank: TipDoc = { category: 'money', ageGroups: [...AGES], title: '', body: '', actionLabel: `Add to ${PLAN_YEAR} Plan`, source: '', active: true };

export function TipsCms() {
  const { rows } = useAllTips();
  const [form, setForm] = useState<(TipDoc & { id?: string }) | null>(null);
  const input = 'min-h-11 w-full rounded-2xl border border-line bg-canvas px-4';

  const save = async () => {
    if (!form) return;
    const { id, ...data } = form;
    await (id ? updateDoc(doc(db, 'tipsLibrary', id), { ...data }) : addDoc(collection(db, 'tipsLibrary'), data));
    setForm(null);
  };
  // Live tips replace the built-in starter set entirely, so importing it first keeps those tips.
  const importStarter = async () => { const b = writeBatch(db); SEED_TIPS.forEach((t) => b.set(doc(collection(db, 'tipsLibrary')), t)); await b.commit(); };

  return (
    <Card className="space-y-3 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Tips CMS <span className="font-mono text-sm font-normal text-muted">{rows?.length ?? ''}</span></h2>
        <Button onClick={() => setForm({ ...blank })}>+ New tip</Button></div>
      {rows && !rows.length && <div className="rounded-2xl bg-butter/25 p-3 text-sm">Users currently see the built-in starter tips. <button onClick={importStarter} className="font-bold underline">Import them here</button> to edit them, before adding your own (live tips replace the starter set).</div>}
      {form && (
        <div className="space-y-3 rounded-2xl border border-line p-3">
          <Field label="Title"><input aria-label="Title" className={input} placeholder="Title" maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Body"><textarea aria-label="Body" className="w-full rounded-2xl border border-line bg-canvas p-3" rows={3} placeholder="Bite-sized, 2-3 sentences" maxLength={400} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <ChipGroup label="Category">{CATS.map((c) => <Chip key={c} active={form.category === c} onClick={() => setForm({ ...form, category: c })}>{c}</Chip>)}</ChipGroup>
          <ChipGroup label="Age groups">{AGES.map((a) => <Chip key={a} active={form.ageGroups.includes(a)} onClick={() => setForm({ ...form, ageGroups: form.ageGroups.includes(a) ? form.ageGroups.filter((x) => x !== a) : [...form.ageGroups, a] })}>{a}</Chip>)}</ChipGroup>
          <Field label="Source URL" hint="(optional, https only)"><input aria-label="Source URL" className={input} placeholder="Source URL (optional, https only)" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} /></Field>
          <div className="flex gap-2"><Button disabled={!form.title.trim() || !form.body.trim() || !form.ageGroups.length || (!!form.source && !/^https:\/\//.test(form.source))} onClick={save}>Save tip</Button><Button variant="ghost" onClick={() => setForm(null)}>Cancel</Button></div>
        </div>
      )}
      <ul className="max-h-96 space-y-2 overflow-y-auto">{(rows ?? []).map((t) => (
        <li key={t.id} className="flex items-center gap-2 rounded-2xl bg-canvas p-3">
          <div className="min-w-0 flex-1"><p className={`truncate font-bold ${t.active ? '' : 'line-through opacity-60'}`}>{t.title}</p><p className="font-mono text-xs text-muted">{t.category} · {t.ageGroups.join(', ')}</p></div>
          <Chip active={t.active} onClick={() => updateDoc(doc(db, 'tipsLibrary', t.id), { active: !t.active })}>{t.active ? 'Active' : 'Hidden'}</Chip>
          <Button variant="ghost" onClick={() => setForm(t)}>Edit</Button>
          <Button variant="ghost" aria-label={`Delete ${t.title}`} onClick={() => confirm('Delete this tip?') && deleteDoc(doc(db, 'tipsLibrary', t.id))}>🗑</Button>
        </li>))}</ul>
    </Card>
  );
}
