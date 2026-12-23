import type { Photo } from './api';

const TORN = 'polygon(0% 2%,6% 0%,14% 2%,22% 0%,31% 2%,40% 0%,50% 2%,61% 0%,72% 2%,83% 0%,92% 2%,100% 0%,100% 97%,94% 100%,85% 97%,74% 100%,62% 97%,51% 100%,40% 97%,28% 100%,17% 97%,7% 100%,0% 97%)';
const SPROCKETS = 'repeating-linear-gradient(to bottom, transparent 0 10px, #fff 10px 18px, transparent 18px 28px)';

const INK = '#2B2623', CREAM = '#F5EFE6';
/** The one rule for what a photo says about itself, used by every frame in every view (Scrapbook, Wrapped, Presentation, Vision Board). */
export const captionOf = (p: Pick<Photo, 'caption'>) => p.caption?.trim() || null;
const monthLabel = (m: string) => { const [y, mo] = m.split('-').map(Number); return y && mo ? new Date(y, mo - 1).toLocaleDateString('en', { month: 'short', year: 'numeric' }) : ''; };

/** The caption, or, when there is none, the month in small type (no blank strip). The colour is set inline so no inherited or theme colour can ever turn it light-on-light;
 *  long text wraps to two lines instead of being cut off. */
function Caption({ photo, dark = false, mono = false }: { photo: Photo; dark?: boolean; mono?: boolean }) {
  const text = captionOf(photo), color = dark ? CREAM : INK;
  if (!text) { const m = monthLabel(photo.month); return m ? <p className="mt-1.5 text-center font-mono text-[11px] uppercase tracking-wider" style={{ color, opacity: 0.6 }}>{m}</p> : null; }
  return <p title={text} className={`mt-2 min-w-0 text-center leading-tight ${mono ? 'font-mono text-xs' : 'font-hand text-lg'}`} style={{ color, opacity: 1, overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{text}</p>;
}

/** drop-shadow sits on the wrapper because clip-path would cut off a box-shadow. */
export function PhotoFrame({ photo, onClick }: { photo: Photo; onClick?: () => void }) {
  const img = <img src={photo.dataUrl} alt={captionOf(photo) || `Photo from ${photo.month}`} loading="lazy" className="aspect-square w-full object-cover" />;
  const cap = <Caption photo={photo} />;
  return (
    <button onClick={onClick} aria-label={`Open ${captionOf(photo) || 'photo'}`} style={{ transform: `rotate(${photo.rotation}deg)`, filter: 'drop-shadow(0 6px 10px rgba(43,38,35,0.22))' }}
      className="relative block w-full text-left transition-transform hover:z-10 hover:scale-[1.03] active:scale-95">
      {photo.frameStyle === 'polaroid' && <div className="bg-white p-2.5 pb-3">{img}{cap}</div>}
      {photo.frameStyle === 'washi-tape' && (
        <div className="bg-[#FAF6F0] p-2 pt-3">
          <span aria-hidden className="absolute -top-2 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 rounded-[3px] bg-lavender/80" />
          {img}{cap}
        </div>
      )}
      {photo.frameStyle === 'film-strip' && (
        <div className="relative bg-[#2B2623] px-6 py-3">
          {[0, 1].map((s) => <span key={s} aria-hidden className={`absolute inset-y-2 w-2.5 ${s ? 'right-1.5' : 'left-1.5'}`} style={{ background: SPROCKETS }} />)}
          {img}<Caption photo={photo} dark mono />
        </div>
      )}
      {photo.frameStyle === 'torn-paper' && (
        <div className="bg-[#F4ECD9] px-2.5 pb-4 pt-4" style={{ clipPath: TORN }}>{img}{cap}</div>
      )}
    </button>
  );
}
