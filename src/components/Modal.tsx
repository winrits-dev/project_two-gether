import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Accessible dialog: focus moves in on open, Tab stays inside, Escape closes, focus returns to whatever opened it, and the page behind doesn't scroll. */
export function Modal({ title, subtitle, footer, onClose, children, size = 'max-w-lg', side = false }: { title: ReactNode; subtitle?: ReactNode; footer?: ReactNode; onClose: () => void; children: ReactNode; size?: string; side?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose); close.current = onClose;
  const id = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const el = box.current!;
    (el.querySelector<HTMLElement>('[autofocus],[data-autofocus]') ?? el.querySelector<HTMLElement>('input,textarea,select') ?? el.querySelector<HTMLElement>(FOCUSABLE) ?? el).focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; opener?.focus?.(); };
  }, []);

  // Portalled to <body> so no ancestor's stacking context (sticky, transform, overflow) can trap it under the sidebar or sticky bars.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={id} className={`fixed inset-0 z-[90] grid items-end bg-ink/50 ${side ? 'sm:justify-items-end' : 'sm:place-items-center'}`} onClick={onClose}>
      <div ref={box} tabIndex={-1} className={`relative z-[100] flex max-h-[92dvh] w-full ${size} flex-col overflow-hidden rounded-t-3xl bg-card outline-none ${side ? 'sm:h-dvh sm:max-h-dvh sm:rounded-none sm:rounded-l-3xl' : 'sm:rounded-3xl'}`} onClick={(e) => e.stopPropagation()}>
        <div className={`flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-5 ${subtitle || footer ? 'border-b border-line' : ''}`}>
          <div className="min-w-0"><h2 id={id} className="break-words font-serif text-xl font-extrabold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm font-semibold text-muted">{subtitle}</p>}</div>
          <button aria-label="Close" onClick={onClose} className="-m-1 grid size-11 shrink-0 place-items-center"><X aria-hidden /></button></div>
        <div className="min-h-0 flex-1 space-y-4 scroll-quiet overflow-y-auto px-5 pb-6 pt-1">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-tray/60 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
