import { create } from 'zustand';

export type Theme = 'dark' | 'light';

interface SettingsState {
  theme: Theme;
  fontSize: number;
  setTheme: (theme: Theme) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  theme: 'dark',
  fontSize: 13,
  setTheme: (theme) => set({ theme }),
}));
