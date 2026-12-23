import { useState } from 'react';
import { X } from 'lucide-react';

/** Developer announcement. Dismissal is remembered per message for this browser session. */
export function Banner({ message }: { message: string }) {
  const key = `tg-banner-${message}`;
  const [gone, setGone] = useState(() => { try { return !!sessionStorage.getItem(key); } catch { return false; } });
  if (gone) return null;
  return (
    <div role="status" className="flex items-center justify-between gap-2 bg-butter px-4 py-2 text-sm font-semibold text-[#2B2623]">
      <span>📣 {message}</span>
      <button aria-label="Dismiss announcement" onClick={() => { try { sessionStorage.setItem(key, '1'); } catch { /* private mode */ } setGone(true); }} className="grid size-11 shrink-0 place-items-center"><X size={16} /></button>
    </div>
  );
}
