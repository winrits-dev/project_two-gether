import { useEffect, useState, type ReactNode } from 'react';
import { Lightbulb } from 'lucide-react';
import { Popover } from './Popover';

const PREFIX = 'tg-hint-';
export const resetHints = () => { try { Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k)); } catch { /* storage blocked */ } };

/** A page's tip as a small 💡 button that floats over the page (no layout space). It opens by itself the first time you visit, then stays a button you can tap again. */
export function PageHint({ id, children }: { id: string; children: ReactNode }) {
  const [seen] = useState(() => { try { return !!localStorage.getItem(PREFIX + id); } catch { return true; } });
  useEffect(() => { try { localStorage.setItem(PREFIX + id, '1'); } catch { /* storage blocked */ } }, [id]);
  return (
    <Popover label="Page tip" defaultOpen={!seen} autoCloseMs={5000} placement="down" buttonClassName="grid size-9 place-items-center rounded-full bg-butter/40 hover:bg-butter/70" panelClassName="w-72 max-w-[85vw] bg-butter/40 !bg-card"
      button={() => <Lightbulb size={18} aria-hidden />}>
      {(close) => <div role="note" className="space-y-2 p-1 text-sm"><p className="font-semibold">{children}</p><button onClick={close} className="min-h-9 text-sm font-bold text-terracotta">Got it</button></div>}
    </Popover>
  );
}
