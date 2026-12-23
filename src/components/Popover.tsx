import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

const PLACE = { down: 'left-0 top-full mt-1', up: 'bottom-full left-0 right-0 mb-2', 'right-up': 'bottom-0 left-full ml-2 w-60' } as const;

/** A button that toggles a floating panel. Closes on outside click and Escape; Escape returns focus to the button. */
export function Popover({ button, label, buttonClassName = '', placement = 'down', panelClassName = '', defaultOpen = false, autoCloseMs, children }: {
  button: (open: boolean) => ReactNode; label: string; buttonClassName?: string; placement?: keyof typeof PLACE; panelClassName?: string; defaultOpen?: boolean; autoCloseMs?: number; children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => { // optional self-dismiss; closing or unmounting clears the timer
    if (!open || !autoCloseMs) return;
    const t = setTimeout(() => setOpen(false), autoCloseMs);
    return () => clearTimeout(t);
  }, [open, autoCloseMs]);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={buttonClassName}>{button(open)}</button>
      {open && <div id={id} className={`absolute z-30 rounded-2xl border border-line bg-card p-2 shadow-card ${PLACE[placement]} ${panelClassName}`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
