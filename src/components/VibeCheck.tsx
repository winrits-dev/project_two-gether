import type { CSSProperties } from 'react';

/** The one Vibe Check comparison used on Our answers, the Blueprint Report (every layout) and the Presentation slide.
 *  Change it here and every output follows. All sizes are px x `scale`, so one component fits a 360px Story slide, an A4 page and a 1280px slide. */
export interface VibeRow { key: string; label: string; emoji: string; a: number; b: number }

export const vibeStatus = (diff: number) =>
  diff === 0 ? { text: 'Match!', tone: 'match' as const } : diff <= 1 ? { text: 'Aligned', tone: 'aligned' as const } : { text: `Check in · Δ${diff}`, tone: 'check' as const };

/** The closest pillar, and the biggest gap worth a chat (only when it is 2 or more points). */
export function vibeHighlights<T extends { a: number; b: number }>(rows: T[]) {
  const byGap = [...rows].sort((x, y) => Math.abs(x.a - x.b) - Math.abs(y.a - y.b) || y.a + y.b - (x.a + x.b));
  const last = byGap[byGap.length - 1];
  return { closest: byGap[0] as T | undefined, talk: last && Math.abs(last.a - last.b) >= 2 ? last : null };
}

// 'theme' follows the live page (light, dark, couple themes). 'fixed' is the palette the exports already use, so a saved PNG/PDF never changes with the theme.
const PALETTES = {
  theme: { A: 'var(--terracotta)', B: 'var(--sage)', sage: 'var(--sage)', butter: 'var(--butter)', ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)', card: 'var(--card)', on: 'var(--on-accent)', edge: 'var(--edge)' },
  fixed: { A: '#D9826C', B: '#8FA998', sage: '#8FA998', butter: '#F4D37B', ink: '#2B2623', muted: '#655C54', line: 'rgba(43,38,35,.1)', card: '#FFFFFF', on: '#2B2623', edge: 'rgba(43,38,35,.32)' },
};
type Palette = keyof typeof PALETTES;
const tint = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;
const initial = (n: string) => (n.trim()[0] ?? '?').toUpperCase();
const pos = (v: number) => ((v - 1) / 9) * 100; // 1…10 → 0…100%

/** One shared 1–10 track: both partners' dots on it, joined by a connector (sage when close, butter when there is a gap to talk about). */
export function VibeTrack({ a, b, nameA, nameB, scale: s = 1, palette = 'theme', digits = false }: { a: number; b: number; nameA: string; nameB: string; scale?: number; palette?: Palette; digits?: boolean }) {
  const P = PALETTES[palette], lo = Math.min(a, b), hi = Math.max(a, b), diff = hi - lo, same = diff === 0;
  const dot = 24 * s;
  const mid: CSSProperties = { position: 'absolute', top: '50%', transform: 'translateY(-50%)' };
  return (
    <div role="img" aria-label={`${nameA} ${a} out of 10, ${nameB} ${b} out of 10, difference ${diff}`} style={{ display: 'flex', alignItems: 'center', gap: 8 * s, color: P.muted }}>
      <span aria-hidden className="font-mono" style={{ width: 12 * s, textAlign: 'right', fontSize: 10 * s }}>1</span>
      <div style={{ position: 'relative', flex: 1, height: 32 * s, margin: `0 ${dot / 2}px` }}>
        <div style={{ ...mid, left: 0, right: 0, height: 6 * s, borderRadius: 99, background: P.line }} />
        {Array.from({ length: 10 }, (_, i) => <span key={i} aria-hidden style={{ ...mid, left: `${pos(i + 1)}%`, width: 1, height: 10 * s, background: tint(P.ink, 15) }} />)}
        <div style={{ ...mid, left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%`, height: 6 * s, borderRadius: 99, background: diff <= 1 ? tint(P.sage, 70) : P.butter }} />
        {([[a, P.A, nameA, -1], [b, P.B, nameB, 1]] as const).map(([v, bg, name, dir]) => (
          <span key={name + dir} aria-hidden className="font-bold" style={{ ...mid, display: 'grid', placeItems: 'center', left: `calc(${pos(v)}% + ${same ? dir * 7 * s : 0}px)`, marginLeft: -dot / 2, width: dot, height: dot, borderRadius: '50%', border: `${2 * s}px solid ${P.card}`, background: bg, color: P.on, fontSize: 10 * s, boxShadow: same ? `0 0 0 ${2 * s}px ${tint(P.butter, 70)}` : '0 1px 2px rgba(0,0,0,.2)', zIndex: dir > 0 ? 2 : 1 }}>{digits ? v : initial(name)}</span>
        ))}
      </div>
      <span aria-hidden className="font-mono" style={{ width: 16 * s, fontSize: 10 * s }}>10</span>
    </div>
  );
}

function Badge({ diff, s, palette }: { diff: number; s: number; palette: Palette }) {
  const P = PALETTES[palette], st = vibeStatus(diff);
  return <span className="font-bold" style={{ flexShrink: 0, whiteSpace: 'nowrap', borderRadius: 99, padding: `${2 * s}px ${10 * s}px`, fontSize: 12 * s, background: st.tone === 'check' ? tint(P.butter, 60) : tint(P.sage, st.tone === 'match' ? 50 : 40), color: P.ink }}>{st.text}</span>;
}

export function VibeCheckComparison({ rows, nameA, nameB, layout = 'stack', scale: s = 1, palette = 'theme', summary = false, legend = false }: {
  rows: VibeRow[]; nameA: string; nameB: string; layout?: 'stack' | 'compact' | 'wide'; scale?: number; palette?: Palette; summary?: boolean; legend?: boolean;
}) {
  const P = PALETTES[palette], { closest, talk } = vibeHighlights(rows);
  const dotKey = (c: string, n: string) => <span key={n} className="font-mono" title={n} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 * s, maxWidth: '48%', minWidth: 0 }}><i className="font-bold" style={{ display: 'grid', placeItems: 'center', width: 16 * s, height: 16 * s, borderRadius: '50%', background: c, color: P.on, fontSize: 9 * s, fontStyle: 'normal', flexShrink: 0 }}>{initial(n)}</i><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n}</span></span>;
  const label = (r: VibeRow) => <span className="font-bold" title={r.label} style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: (layout === 'wide' ? 20 : 14) * s }}>{r.emoji} {r.label}</span>;
  // long names shrink with an ellipsis (the full text is in the tooltip) instead of pushing the row out of its card
  const one = (n: string, v: number, c: string) => <b title={`${n}: ${v}`} style={{ color: c, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n}: {v}</b>;
  const scores = (r: VibeRow) => <span className="font-mono" style={{ display: 'flex', gap: 6 * s, minWidth: 0, justifyContent: layout === 'wide' ? 'flex-end' : 'flex-start', fontVariantNumeric: 'tabular-nums', fontSize: (layout === 'wide' ? 17 : 12) * s }}>{one(nameA, r.a, P.A)}<span style={{ flexShrink: 0 }}>·</span>{one(nameB, r.b, P.B)}</span>;
  return (
    <div style={{ color: P.ink }}>
      {(legend || summary) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 16 * s, rowGap: 4 * s, fontSize: 12 * s, marginBottom: 10 * s }}>
          {dotKey(P.A, nameA)}{dotKey(P.B, nameB)}
          {summary && closest && <span className="font-semibold" style={{ whiteSpace: 'nowrap' }}>Closest: {closest.emoji} {closest.label}</span>}
          {summary && !!rows.length && <span className="font-semibold" style={{ whiteSpace: 'nowrap' }}>{talk ? <>Talk about: {talk.emoji} {talk.label}</> : 'Nothing big to flag 🎉'}</span>}
        </div>
      )}
      <ul style={{ display: 'grid', gap: (layout === 'stack' ? 8 : layout === 'wide' ? 10 : 11) * s, margin: 0, padding: 0, listStyle: 'none' }}>
        {rows.map((r) => {
          const diff = Math.abs(r.a - r.b), close = diff <= 1;
          const track = <VibeTrack a={r.a} b={r.b} nameA={nameA} nameB={nameB} scale={s} palette={palette} digits={layout !== 'stack'} />;
          if (layout === 'wide') return (
            <li key={r.key} data-vibe-row style={{ display: 'grid', gridTemplateColumns: `${450 * s}px minmax(0,1fr) ${240 * s}px`, alignItems: 'center', gap: 22 * s, borderRadius: 18 * s, border: `1px solid ${close ? tint(P.ink, 40) : P.edge}`, background: close ? tint(P.sage, 30) : tint(P.butter, 25), padding: `${8 * s}px ${18 * s}px` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 * s, minWidth: 0 }}>{label(r)}<Badge diff={diff} s={s} palette={palette} /></div>
              {track}<div style={{ minWidth: 0 }}>{scores(r)}</div>
            </li>);
          if (layout === 'compact') return (
            <li key={r.key} data-vibe-row style={{ display: 'grid', gap: 3 * s }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 * s }}>{label(r)}<Badge diff={diff} s={s} palette={palette} /></div>{track}
            </li>);
          return (
            <li key={r.key} data-vibe-row style={{ display: 'grid', gap: 6 * s, borderRadius: 16 * s, border: `1px solid ${close ? tint(P.ink, 40) : P.edge}`, background: close ? tint(P.sage, 30) : tint(P.butter, 25), padding: 12 * s }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 * s }}>{label(r)}<Badge diff={diff} s={s} palette={palette} /></div>
              {track}{scores(r)}
            </li>);
        })}
      </ul>
    </div>
  );
}
