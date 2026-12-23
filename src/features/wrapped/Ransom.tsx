// Ransom-note cutout lettering: each letter is its own scrap with a fixed (deterministic) style and tilt.
const SCRAPS = [
  ['#2B2623', '#FAF6F0', 'font-serif font-extrabold'], ['#F4D37B', '#2B2623', 'font-mono font-bold'],
  ['#D9826C', '#FFFFFF', 'font-sans font-extrabold'], ['#C5B4E3', '#2B2623', 'font-serif font-extrabold'],
  ['#FAF6F0', '#2B2623', 'font-mono font-bold'], ['#8FA998', '#FFFFFF', 'font-sans font-extrabold'],
] as const;

export function Ransom({ text, size = 40 }: { text: string; size?: number }) {
  return (
    <span className="inline-flex flex-wrap justify-center gap-1" aria-label={text}>
      {[...text.toUpperCase()].map((ch, i) => {
        if (ch === ' ') return <span key={i} style={{ width: size * 0.4 }} />;
        const [bg, fg, cls] = SCRAPS[(i * 5 + ch.charCodeAt(0)) % SCRAPS.length];
        return (
          <span key={i} aria-hidden className={`inline-block leading-none shadow-[0_2px_3px_rgba(0,0,0,0.25)] ${cls}`}
            style={{ background: bg, color: fg, fontSize: size, padding: `${size * 0.1}px ${size * 0.16}px`, transform: `rotate(${((i * 7) % 9) - 4}deg) translateY(${((i * 3) % 5) - 2}px)` }}>
            {ch}
          </span>
        );
      })}
    </span>
  );
}
