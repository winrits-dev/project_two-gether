import { useState } from 'react';
import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAppConfig } from '../../hooks/useAppConfig';
import { Button, Card, Chip } from '../../components/ui';
import { useErrorLogs, when } from './data';

export function Controls() {
  const cfg = useAppConfig();
  const { rows: logs, error } = useErrorLogs();
  const [msg, setMsg] = useState<string | null>(null);
  const set = (patch: object) => setDoc(doc(db, 'appConfig', 'global'), patch, { merge: true });

  return (
    <>
      <Card className="space-y-3">
        <h2 className="font-bold">App controls</h2>
        <label className="block text-sm font-semibold">Announcement banner
          <input value={msg ?? cfg.bannerMessage ?? ''} maxLength={140} onChange={(e) => setMsg(e.target.value)} onBlur={() => msg !== null && set({ bannerMessage: msg.trim() || null })}
            placeholder="Shown to everyone at the top of the app" className="mt-1 min-h-11 w-full rounded-2xl border border-line bg-canvas px-4" /></label>
        <div className="flex flex-wrap gap-2">
          <Chip active={cfg.bannerActive} onClick={() => set({ bannerActive: !cfg.bannerActive })}>Banner {cfg.bannerActive ? 'ON' : 'off'}</Chip>
          <Chip active={cfg.maintenanceMode} onClick={() => (cfg.maintenanceMode || confirm('Turn on maintenance mode? Everyone except developers will see a "back soon" screen.')) && set({ maintenanceMode: !cfg.maintenanceMode })}>Maintenance {cfg.maintenanceMode ? 'ON' : 'off'}</Chip>
        </div>
      </Card>
      <Card className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="font-bold">Client error log</h2>
          {!!logs?.length && <Button variant="ghost" onClick={() => confirm('Clear all logged errors?') && logs.forEach((l) => deleteDoc(doc(db, 'errorLogs', l.id)))}>Clear</Button>}</div>
        {error ? <p className="text-sm text-terracotta">Couldn&apos;t load the log.</p> : !logs ? <p>Loading…</p> : !logs.length ? <p className="text-sm text-muted">No errors logged. 🎉</p> : (
          <ul className="max-h-72 space-y-2 overflow-y-auto">{logs.map((l) => (
            <li key={l.id} className="rounded-2xl bg-canvas p-2.5"><p className="break-words font-mono text-xs">{l.message}</p><p className="font-mono text-xs text-muted">{when(l.createdAt)} · {l.route} · {l.device} · v{l.appVersion}</p></li>))}</ul>
        )}
      </Card>
    </>
  );
}
