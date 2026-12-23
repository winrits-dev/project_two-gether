import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check } from 'lucide-react';

/** The app's icon mark (two overlapping hearts), for places too narrow for the wordmark. */
export function LogoMark({ className = '' }: { className?: string }) {
  return <img src="/favicon.svg" alt="" aria-hidden width={36} height={36} className={`size-9 rounded-xl ${className}`} />;
}

export function Wordmark({ className = 'text-3xl' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-extrabold tracking-tight ${className}`}>
      <span className="-rotate-2 rounded-xl bg-terracotta/15 px-2.5 py-0.5 text-terracotta shadow-[0_2px_0_rgba(0,0,0,0.05)]">Two</span>
      <span className="h-1.5 w-3 rotate-12 rounded-full bg-butter" aria-hidden />
      <span className="font-serif text-ink">Gether</span>
    </span>
  );
}

// Dark text on the accent fill: white on #D9826C is only ~2.9:1, ink is ~5.3:1.
export function Button({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'outline' }) {
  const base = 'min-h-11 rounded-2xl px-5 py-2.5 font-bold transition active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100';
  const v = variant === 'primary'
    ? 'bg-terracotta text-on-accent shadow-[0_4px_0_rgba(43,38,35,0.22)]'
    : variant === 'outline'
      ? 'border-[1.5px] border-edge bg-tray text-ink hover:border-ink/60'
      : 'bg-transparent text-muted hover:text-ink';
  return <button className={`${base} ${v} ${className}`} {...p} />;
}

/** A choice you can see is pressable: visible border + tray fill; selected = solid fill, check mark, heavier border.
 *  className is merged (it used to replace the styles, which left some options as bare text). */
export function Chip({ active, reserveCheck = false, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; reserveCheck?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={!!active}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-[1.5px] px-4 py-2 text-sm font-semibold transition active:scale-95 ${
        active ? 'border-ink bg-sage text-on-accent shadow-[0_2px_0_rgba(43,38,35,0.25)]' : 'border-edge bg-tray text-ink hover:border-ink/60'} ${className}`}
      {...p}
    >{reserveCheck ? <span className="grid size-4 shrink-0 place-items-center">{active && <Check size={16} strokeWidth={3} aria-hidden />}</span> : active && <Check size={16} strokeWidth={3} aria-hidden />}{children}</button>
  );
}

/** Badge for status, category and quarter: never wraps, never shrinks. */
export const pill = 'inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 text-[11px] font-bold';

/** A titled group of fields inside a drawer or sheet. */
export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-baseline gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">{title}{hint && <span className="normal-case tracking-normal">· {hint}</span>}</h3>
      {children}
    </section>
  );
}

/** An input with its label above it (a placeholder is not a label). */
export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 text-sm font-semibold ${className}`}>
      <span className="mb-1 block">{label}{hint && <span className="font-normal text-muted"> {hint}</span>}</span>
      {children}
    </label>
  );
}

/** A row of chips with a visible label above it. */
export function ChipGroup({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <div>
      <p id={id} className="mb-1 text-sm font-semibold">{label}{hint && <span className="font-normal text-muted"> {hint}</span>}</p>
      <div role="group" aria-labelledby={id} className={`flex flex-wrap gap-2 ${className}`}>{children}</div>
    </div>
  );
}

export function Card({ children, className = '', tilt = 0 }: { children: ReactNode; className?: string; tilt?: number }) {
  return (
    <div style={{ transform: `rotate(${tilt}deg)` }}
      className={`rounded-3xl border border-line bg-card p-4 shadow-card md:p-5 ${className}`}>{children}</div>
  );
}

/** Back/Next row pinned to the bottom of the window (above the phone tab bar). Give the page ~pb-44 so nothing hides behind it. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-canvas/95 backdrop-blur md:bottom-0 md:left-[var(--sidebar)]">
      <div className="flex items-center justify-between gap-3 px-4 py-2 md:px-8 lg:px-10">{children}</div>
    </div>
  );
}

/** Sticky page header: stays visible while the page scrolls. Full-bleed to match every page's <main> padding. */
export function PageHeader({ kicker, title, actions, hint }: { kicker?: ReactNode; title: ReactNode; actions?: ReactNode; hint?: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-canvas/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 lg:-mx-10 lg:px-10">
      <div className="min-w-0">
        {kicker && <p className="font-hand text-lg leading-tight text-terracotta md:text-2xl">{kicker}</p>}
        <div className="flex items-center gap-2"><h1 className="text-2xl font-extrabold leading-tight md:text-3xl">{title}</h1>{hint}</div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Washi({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`absolute h-5 w-16 -rotate-3 rounded-[3px] bg-lavender/70 ${className}`} />;
}
