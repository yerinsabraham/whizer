import { useMemo } from 'react';

import { getTheme, themes, type Theme } from '@/constants/global-theme';
import { useSettingsStore } from '@/stores/settings-store';

export function useTheme(): Theme {
  const themeMode = useSettingsStore(state => state.theme);

  return useMemo(() => getTheme(themeMode), [themeMode]);
}

export function useIsDarkMode() {
  const themeMode = useSettingsStore(state => state.theme);
  return themeMode === 'dark';
}

export const AVAILABLE_THEME_MODES = Object.keys(themes);
