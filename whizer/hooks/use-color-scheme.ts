import { useSettingsStore } from '@/stores/settings-store';

export function useColorScheme() {
  return useSettingsStore(state => state.theme);
}
