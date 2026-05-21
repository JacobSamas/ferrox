import { create } from 'zustand';

export interface RequestTab {
  id: string;
  title: string;
}

interface TabState {
  tabs: RequestTab[];
  activeTabId: string;
  setActiveTabId: (id: string) => void;
}

export const useTabStore = create<TabState>((set) => ({
  tabs: [{ id: 'scratch', title: 'Untitled request' }],
  activeTabId: 'scratch',
  setActiveTabId: (id) => set({ activeTabId: id }),
}));
