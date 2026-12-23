import { createContext, useContext, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '../../components/Modal';
import { GUIDE } from './guideContent';

const GuideCtx = createContext<{ open: () => void }>({ open: () => {} });
/** Open the "How it works" guide from anywhere, without leaving the page you're on. */
export const useGuide = () => useContext(GuideCtx);

export function GuideProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  return (
    <GuideCtx.Provider value={{ open: () => setShown(true) }}>
      {children}
      {shown && (
        <Modal title="How Two-Gether works" size="max-w-3xl" onClose={() => setShown(false)}>
          <p className="text-muted">Five phases, in order. Your Home page always shows where you are and the one thing to do next.</p>
          <ol className="grid gap-3 md:grid-cols-2">
            {GUIDE.map((g, i) => (
              <li key={g.title} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-tray p-4">
                <p className="font-mono text-xs uppercase tracking-widest text-muted">Phase {i + 1}</p>
                <h3 className="font-serif text-xl font-extrabold"><span aria-hidden>{g.emoji} </span>{g.title}</h3>
                <p className="flex-1 text-sm">{g.body}</p>
                <Link to={g.to} onClick={() => setShown(false)} className="inline-flex min-h-11 items-center self-start rounded-2xl border-[1.5px] border-edge bg-card px-4 font-bold hover:border-ink/60">{g.cta} →</Link>
              </li>
            ))}
          </ol>
        </Modal>
      )}
    </GuideCtx.Provider>
  );
}
