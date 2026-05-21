import { create } from 'zustand';
import type { Collection } from '../types/collection';
import type { Request } from '../types/request';

interface CollectionState {
  collections: Collection[];
  requestsByCollectionId: Record<string, Request[]>;
  activeCollectionId: string | null;
  activeRequestId: string | null;
  setCollections: (collections: Collection[]) => void;
  setRequests: (collectionId: string, requests: Request[]) => void;
  setActiveCollectionId: (id: string | null) => void;
  setActiveRequestId: (id: string | null) => void;
}

export const useCollectionStore = create<CollectionState>((set) => ({
  collections: [],
  requestsByCollectionId: {},
  activeCollectionId: null,
  activeRequestId: null,
  setCollections: (collections) =>
    set((state) => {
      const activeCollectionStillExists = collections.some(
        (collection) => collection.id === state.activeCollectionId,
      );
      return {
        collections,
        activeCollectionId: activeCollectionStillExists ? state.activeCollectionId : null,
        activeRequestId: activeCollectionStillExists ? state.activeRequestId : null,
      };
    }),
  setRequests: (collectionId, requests) =>
    set((state) => ({
      requestsByCollectionId: {
        ...state.requestsByCollectionId,
        [collectionId]: requests,
      },
    })),
  setActiveCollectionId: (id) => set({ activeCollectionId: id }),
  setActiveRequestId: (id) => set({ activeRequestId: id }),
}));
