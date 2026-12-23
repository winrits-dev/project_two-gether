import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import pkg from '../../package.json';
import { auth, db } from './firebase';

export const APP_VERSION = pkg.version;

/** Coarse device label only: no raw user-agent string, to keep logs anonymous. */
export function deviceLabel() {
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  const pwa = matchMedia('(display-mode: standalone)').matches ? 'pwa' : 'browser';
  return `${mobile} · ${navigator.platform || 'unknown'} · ${pwa}`;
}
export const appMeta = () => ({ route: location.pathname, device: deviceLabel(), appVersion: APP_VERSION });

let sent = 0;
const seen = new Set<string>();
/** At most 5 distinct messages per session, so a render loop can't flood the database. */
export function logError(message: string) {
  if (!auth.currentUser || sent >= 5 || !message || seen.has(message)) return;
  seen.add(message); sent++;
  addDoc(collection(db, 'errorLogs'), { message: message.slice(0, 1000), ...appMeta(), createdAt: serverTimestamp() }).catch(() => {});
}

export function installErrorLogging() {
  addEventListener('error', (e) => logError(e.message));
  addEventListener('unhandledrejection', (e) => logError(String(e.reason?.message ?? e.reason)));
}
