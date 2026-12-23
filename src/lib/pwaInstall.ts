// The browser fires `beforeinstallprompt` once, early, so it is captured at startup and handed to whichever screen asks later.
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: InstallEvent | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function startPwaInstallCapture() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; emit(); });
  addEventListener('appinstalled', () => { deferred = null; emit(); });
}
export const subscribeInstall = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const canPromptInstall = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return;
  await deferred.prompt(); await deferred.userChoice; deferred = null; emit();
}
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
