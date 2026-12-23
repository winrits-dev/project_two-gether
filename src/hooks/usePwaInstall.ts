import { useEffect, useState } from 'react';
import { canPromptInstall, isInstalled, isIos, promptInstall, subscribeInstall } from '../lib/pwaInstall';

export function usePwaInstall() {
  const [, tick] = useState(0);
  useEffect(() => subscribeInstall(() => tick((n) => n + 1)), []);
  return { canInstall: canPromptInstall(), install: promptInstall, installed: isInstalled(), ios: isIos() };
}

export function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); addEventListener('online', a); addEventListener('offline', b); return () => { removeEventListener('online', a); removeEventListener('offline', b); }; }, []);
  return on;
}
