import { create } from 'zustand';
import type { FeroxResponse } from '../types/response';

interface ResponseState {
  lastResponse: FeroxResponse | null;
  responsesByTabId: Record<string, FeroxResponse | null>;
  setResponse: (response: FeroxResponse | null) => void;
  setTabResponse: (tabId: string, response: FeroxResponse | null) => void;
  loadTabResponse: (tabId: string) => void;
}

export const useResponseStore = create<ResponseState>((set) => ({
  lastResponse: null,
  responsesByTabId: {},
  setResponse: (response) => set({ lastResponse: response }),
  setTabResponse: (tabId, response) =>
    set((state) => ({
      responsesByTabId: { ...state.responsesByTabId, [tabId]: response },
    })),
  loadTabResponse: (tabId) =>
    set((state) => ({
      lastResponse: state.responsesByTabId[tabId] ?? null,
    })),
}));
