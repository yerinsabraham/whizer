"use client";

import { create } from 'zustand';
import { User, AuthState } from '@/types';
import { authService } from '@/services/api';

interface AuthStore extends AuthState {
  signUp: (email: string, password: string, name: string, country: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  clearError: () => void;
  initAuth: () => () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  loading: true,
  error: null,
  initialized: false,

  signUp: async (email, password, name, country) => {
    set({ loading: true, error: null });
    try {
      const user = await authService.signUp(email, password, name, country);
      set({ user, loading: false });
    } catch (err: any) {
      const message = getAuthErrorMessage(err.code || err.message);
      set({ error: message, loading: false });
      throw err;
    }
  },

  signIn: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const user = await authService.signIn(email, password);
      set({ user, loading: false });
    } catch (err: any) {
      const message = getAuthErrorMessage(err.code || err.message);
      set({ error: message, loading: false });
      throw err;
    }
  },

  signOut: async () => {
    set({ loading: true });
    try {
      await authService.signOut();
      set({ user: null, loading: false });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  resetPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      await authService.resetPassword(email);
      set({ loading: false });
    } catch (err: any) {
      const message = getAuthErrorMessage(err.code || err.message);
      set({ error: message, loading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null }),

  initAuth: () => {
    const unsubscribe = authService.onAuthStateChanged((user) => {
      set({ user, loading: false, initialized: true });
    });
    return unsubscribe;
  },
}));

/**
 * Map Firebase error codes to user-friendly messages
 */
function getAuthErrorMessage(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
      return 'Incorrect password. Try again.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection.';
    default:
      return code || 'An unexpected error occurred.';
  }
}
