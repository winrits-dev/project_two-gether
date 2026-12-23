import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { bump, bumpDaily } from '../lib/analytics';
import type { UserDoc } from '../types';

interface AuthState { user: User | null; profile: UserDoc | null; loading: boolean }
const Ctx = createContext<AuthState>({ user: null, profile: null, loading: true });
export const useAuth = () => useContext(Ctx);

export async function signInWithGoogle() {
  await signInWithPopup(auth, new GoogleAuthProvider());
  bump('totalSignIns');
  bumpDaily('signIns');
}
export const logOut = () => signOut(auth);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserDoc | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u);
    setProfile(null);
    setLoading(!!u); // stay in loading until the profile snapshot arrives
  }), []);

  useEffect(() => {
    if (!user) return;
    const ref = doc(db, 'users', user.uid);
    // Ignore snapshots that only reflect my own not-yet-confirmed writes. Otherwise a new coupleId is acted on before the
    // server has committed it, the couple listener is denied (I'm not a partner yet) and it dies for good.
    // shortcut: offline, an unconfirmed write keeps the app on the loading screen; upgrade: enable Firestore persistence.
    return onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) {
        // first sign-in: role is always 'user' (rules forbid anything else)
        setDoc(ref, {
          displayName: user.displayName ?? '', email: user.email ?? '', photoURL: user.photoURL ?? '',
          role: 'user', ageGroup: null, coupleId: null,
        } satisfies UserDoc);
        bump('totalUsers');
        return;
      }
      setProfile(snap.data() as UserDoc);
      setLoading(false);
    });
  }, [user]);

  return <Ctx.Provider value={{ user, profile, loading }}>{children}</Ctx.Provider>;
}
