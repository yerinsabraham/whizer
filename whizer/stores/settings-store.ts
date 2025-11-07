import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ThemeMode } from '@/constants/global-theme';

export type WakeWord = 'hey-whizer' | 'whizer' | 'none';

type SettingsState = {
  theme: ThemeMode;
  wakeWord: WakeWord;
  hydrated: boolean;
  setTheme: (mode: ThemeMode) => void;
  setWakeWord: (wakeWord: WakeWord) => void;
  markHydrated: () => void;
};

const createNoopStorage = (): StateStorage => ({
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
});

const storage = createJSONStorage(() => {
  // When running in a non-browser environment (SSR, tests) window is undefined.
  if (typeof window === 'undefined') {
    return createNoopStorage();
  }

  return AsyncStorage;
});

export const useSettingsStore = create<SettingsState>()(
  persist(
    set => ({
      theme: 'dark',
      wakeWord: 'hey-whizer',
      hydrated: false,
      setTheme: mode => set({ theme: mode }),
      setWakeWord: wakeWord => set({ wakeWord }),
      markHydrated: () => set({ hydrated: true }),
    }),
    {
      name: 'whizer-settings',
      storage,
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.warn('Failed to rehydrate settings store', error);
        }
        state?.markHydrated();
      },
      partialize: ({ theme, wakeWord }) => ({ theme, wakeWord }),
    },
  ),
);
