import { create } from 'zustand';
import { initialRequestDraft, type RequestDraft } from './requestStore';

export interface RequestTab {
  id: string;
  title: string;
  draft: RequestDraft;
}

interface TabState {
  tabs: RequestTab[];
  activeTabId: string;
  addTab: (draft?: RequestDraft) => RequestTab;
  updateTabDraft: (id: string, draft: RequestDraft) => void;
  setActiveTabId: (id: string) => void;
}

let nextScratchTabId = 1;

export const useTabStore = create<TabState>((set) => ({
  tabs: [{ id: 'scratch', title: 'Untitled request', draft: initialRequestDraft() }],
  activeTabId: 'scratch',
  addTab: (draft = initialRequestDraft()) => {
    const tab = {
      id: `scratch-${nextScratchTabId}`,
      title: draft.name,
      draft,
    };
    nextScratchTabId += 1;
    set((state) => ({
      tabs: [...state.tabs, tab],
      activeTabId: tab.id,
    }));
    return tab;
  },
  updateTabDraft: (id, draft) =>
    set((state) => ({
      tabs: state.tabs.map((tab) =>
        tab.id === id ? { ...tab, title: draft.name, draft } : tab,
      ),
    })),
  setActiveTabId: (id) => set({ activeTabId: id }),
}));
