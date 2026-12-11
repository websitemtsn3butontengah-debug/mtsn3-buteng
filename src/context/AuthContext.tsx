import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isTransientOfflineError,
  OperationType,
} from '../firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  UserPrivateInfo,
  UserProfile,
} from '../types/academic';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  isTeacher: boolean;
  isStaff: boolean;
  isStudent: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const syncUserDocument = useCallback(async (firebaseUser: User) => {
    setAuthError(null);
    const uid = firebaseUser.uid;
    const isBootstrapped =
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

    try {
      const adminRef = doc(db, 'admins', uid);
      let hasAdminDoc = false;
      try {
        const adminSnap = await getDoc(adminRef);
        hasAdminDoc = adminSnap.exists();
      } catch {
        hasAdminDoc = false;
      }

      if (isBootstrapped && !hasAdminDoc && firebaseUser.email) {
        await setDoc(adminRef, {
          uid,
          email: firebaseUser.email,
          createdAt: serverTimestamp(),
        });
        hasAdminDoc = true;
      }
      setIsAdminDoc(hasAdminDoc);

      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        const safeDisplayName = (firebaseUser.displayName || 'Pengguna Baru')
          .trim()
          .slice(0, 100);
        const initialRole = isBootstrapped || hasAdminDoc ? 'admin' : 'calon_siswa';
        await setDoc(userRef, {
          uid,
          displayName: safeDisplayName.length >= 2 ? safeDisplayName : 'Pengguna Baru',
          role: initialRole,
          nisn: '',
          kelas: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const createdSnap = await getDoc(userRef);
        setProfile(createdSnap.data() as UserProfile);
      } else {
        setProfile(userSnap.data() as UserProfile);
      }

      const privRef = doc(db, 'users', uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists() && firebaseUser.email) {
        await setDoc(privRef, {
          uid,
          email: firebaseUser.email,
          phone: '',
          address: '',
          updatedAt: serverTimestamp(),
        });
        const newPriv = await getDoc(privRef);
        setPrivateInfo(newPriv.data() as UserPrivateInfo);
      } else if (privSnap.exists()) {
        setPrivateInfo(privSnap.data() as UserPrivateInfo);
      }
    } catch (error) {
      if (isTransientOfflineError(error)) {
        setAuthError(
          'Koneksi ke server data sedang lambat. Silakan segarkan halaman atau coba masuk kembali beberapa saat lagi.'
        );
        return;
      }
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await syncUserDocument(firebaseUser);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Gagal memuat profil pengguna.');
        }
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdminDoc(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [syncUserDocument]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Proses masuk dibatalkan atau terjadi kendala jaringan. Silakan coba lagi.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUserDocument(auth.currentUser);
    }
  }, [syncUserDocument]);

  const isBootstrappedAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );
  const isAdmin = isBootstrappedAdmin || isAdminDoc || profile?.role === 'admin';
  const isTeacher = profile?.role === 'guru';
  const isStaff = isAdmin || isTeacher;
  const isStudent = profile?.role === 'siswa';

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        privateInfo,
        isAdmin,
        isTeacher,
        isStaff,
        isStudent,
        authError,
        signingIn,
        signInWithGoogle,
        signOutUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
