"use client";

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Hook to access auth state and actions.
 * Initializes the auth listener on first mount.
 */
export function useAuth() {
  const store = useAuthStore();

  useEffect(() => {
    const unsubscribe = store.initAuth();
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return store;
}
