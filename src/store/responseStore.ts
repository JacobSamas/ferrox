import { create } from 'zustand';
import type { FeroxResponse } from '../types/response';

interface ResponseState {
  lastResponse: FeroxResponse | null;
  setResponse: (response: FeroxResponse | null) => void;
}

export const useResponseStore = create<ResponseState>((set) => ({
  lastResponse: null,
  setResponse: (response) => set({ lastResponse: response }),
}));
