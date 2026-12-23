import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { AppConfig } from '../types';

const OFF: AppConfig = { maintenanceMode: false, bannerMessage: null, bannerActive: false };
export function useAppConfig(enabled = true) {
  const [cfg, setCfg] = useState<AppConfig>(OFF);
  useEffect(() => !enabled ? undefined : onSnapshot(doc(db, 'appConfig', 'global'), (s) => setCfg({ ...OFF, ...(s.data() as Partial<AppConfig> | undefined) }), () => setCfg(OFF)), [enabled]);
  return cfg;
}
