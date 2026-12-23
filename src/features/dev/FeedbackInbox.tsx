import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { Download } from 'lucide-react';
import { db } from '../../lib/firebase';
import { Button, Card, Chip } from '../../components/ui';
import type { FeedbackDoc } from '../../types';
import { feedbackCsv } from './calc';
import { useFeedback, when } from './data';

const STATUSES: FeedbackDoc['status'][] = ['new', 'in-review', 'planned', 'fixed'];
const EMOJI = ['', '😞', '🙁', '😐', '🙂', '😍'];
const CAT: Record<FeedbackDoc['category'], { label: string; cls: string }> = {
  bug: { label: '🐛 Bug', cls: 'bg-terracotta/25' }, feature: { label: '✨ Feature', cls: 'bg-butter/50' }, ux: { label: '🎨 UX', cls: 'bg-lavender/50' }, other: { label: '💬 Other', cls: 'bg-tray' },
};
const STATUS: Record<FeedbackDoc['status'], { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-terracotta/25' }, 'in-review': { label: 'In review', cls: 'bg-butter/50' }, planned: { label: 'Planned', cls: 'bg-lavender/50' }, fixed: { label: 'Fixed', cls: 'bg-sage/50' },
};
const Badge = ({ cls, children }: { cls: string; children: string }) => <span className={`whitespace-nowrap rounded-full border border-edge px-2.5 py-0.5 text-xs font-bold ${cls}`}>{children}</span>;

// The uid field is never rendered or exported: the inbox is anonymous by design.
export function FeedbackInbox() {
  const { rows, error } = useFeedback();
  const [cat, setCat] = useState<FeedbackDoc['category'] | 'all'>('all');
  const [st, setSt] = useState<FeedbackDoc['status'] | 'all'>('all');
  const [q, setQ] = useState('');
  const shown = (rows ?? []).filter((r) => (cat === 'all' || r.category === cat) && (st === 'all' || r.status === st) && (!q || r.message.toLowerCase().includes(q.toLowerCase())));

  const exportCsv = () => {
    const csv = feedbackCsv(shown.map((r) => ({ ...r, date: r.createdAt?.toDate?.().toISOString() })));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'two-gether-feedback.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <Card className="space-y-3 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Feedback inbox <span className="font-mono text-sm font-normal text-muted">{rows ? `${shown.length}/${rows.length}` : ''}</span></h2>
        <Button variant="ghost" className="inline-flex items-center gap-2" onClick={exportCsv} disabled={!shown.length}><Download size={16} /> Anonymous CSV</Button></div>
      <div role="group" aria-label="Filter by status" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STATUSES.map((s) => { const n = (rows ?? []).filter((r) => r.status === s).length; return (
          <button key={s} aria-pressed={st === s} onClick={() => setSt(st === s ? 'all' : s)} className={`min-h-14 rounded-2xl border-[1.5px] px-3 text-left ${st === s ? 'border-ink bg-sage/30' : 'border-edge bg-tray'}`}>
            <span className="block font-mono text-xl font-bold">{n}</span><span className="block text-xs font-bold">{STATUS[s].label}</span></button>); })}
      </div>
      <div className="flex flex-wrap gap-2">{(['all', 'bug', 'feature', 'ux', 'other'] as const).map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c === 'all' ? 'All types' : CAT[c].label}</Chip>)}</div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages…" aria-label="Search feedback" className="min-h-11 w-full rounded-2xl border border-line bg-canvas px-4" />
      {error ? <p className="text-sm text-terracotta">Couldn&apos;t load feedback.</p> : !rows ? <p>Loading…</p> : !shown.length ? <p className="text-sm text-muted">Nothing here yet.</p> : (
        <ul className="max-h-[32rem] space-y-2 overflow-y-auto">{shown.map((r) => (
          <li key={r.id} className="space-y-1.5 rounded-2xl bg-canvas p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="flex flex-wrap items-center gap-1.5"><Badge cls={CAT[r.category].cls}>{CAT[r.category].label}</Badge><Badge cls={STATUS[r.status].cls}>{STATUS[r.status].label}</Badge><span className="font-mono text-xs">{EMOJI[r.rating ?? 0]} {when(r.createdAt)}</span></span>
              <select aria-label="Status" value={r.status} onChange={(e) => updateDoc(doc(db, 'feedback', r.id), { status: e.target.value })} className="min-h-11 rounded-xl border border-line bg-card px-2 text-sm">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <p className="whitespace-pre-wrap text-sm">{r.message}</p>
            <p className="font-mono text-xs text-muted">{r.meta?.route} · {r.meta?.device} · v{r.meta?.appVersion}</p>
          </li>))}</ul>
      )}
    </Card>
  );
}
