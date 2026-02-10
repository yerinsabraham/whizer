import { User } from '@/types';

/**
 * AuthService Interface
 * 
 * Components depend on THIS interface, never on Firebase directly.
 * To migrate away from Firebase: rewrite only the implementation below.
 */
export interface IAuthService {
  signUp(email: string, password: string, name: string, country: string): Promise<User>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  onAuthStateChanged(callback: (user: User | null) => void): () => void;
  getCurrentUser(): User | null;
  resetPassword(email: string): Promise<void>;
}

// ─── Firebase Implementation ────────────────────────────────────────────────

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

let cachedUser: User | null = null;

/**
 * Fetch user profile from Firestore
 */
async function getUserProfile(uid: string): Promise<User | null> {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { uid, ...userDoc.data() } as User;
    }
    return null;
  } catch {
    return null;
  }
}

export const authService: IAuthService = {
  async signUp(email, password, name, country) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    
    // Update display name
    await updateProfile(cred.user, { displayName: name });

    // Create user document in Firestore
    const userData: Omit<User, 'uid'> = {
      email,
      name,
      country,
      createdAt: new Date().toISOString(),
      kycStatus: 'pending',
      settings: {
        theme: 'dark',
        wakeWord: 'Hey Whizer',
      },
    };

    await setDoc(doc(db, 'users', cred.user.uid), userData);

    const user: User = { uid: cred.user.uid, ...userData };
    cachedUser = user;
    return user;
  },

  async signIn(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const user = await getUserProfile(cred.user.uid);
    
    if (!user) {
      throw new Error('User profile not found. Please contact support.');
    }

    cachedUser = user;
    return user;
  },

  async signOut() {
    await firebaseSignOut(auth);
    cachedUser = null;
  },

  onAuthStateChanged(callback) {
    return firebaseOnAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const user = await getUserProfile(firebaseUser.uid);
        cachedUser = user;
        callback(user);
      } else {
        cachedUser = null;
        callback(null);
      }
    });
  },

  getCurrentUser() {
    return cachedUser;
  },

  async resetPassword(email) {
    await sendPasswordResetEmail(auth, email);
  },
};
