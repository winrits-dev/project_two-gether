import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const env = import.meta.env;
// No API key configured => talk to the local emulators (project id must start with "demo-").
export const useEmulator = !env.VITE_FIREBASE_API_KEY;

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'demo-key',
  // signInWithPopup refuses to start without an auth domain, even against the emulator.
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || (useEmulator ? 'localhost' : undefined),
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'demo-two-gether',
  appId: env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
// Offline drafts: reads come from the on-device cache and writes queue up until the connection returns.
export const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
