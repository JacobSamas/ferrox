import { useCallback } from 'react';
import { api } from '../lib/tauri';
import { useCollectionStore } from '../store/collectionStore';

export function useCollections() {
  const setCollections = useCollectionStore((state) => state.setCollections);
  const refresh = useCallback(async () => {
    setCollections(await api.getCollections());
  }, [setCollections]);

  return { refresh };
}
