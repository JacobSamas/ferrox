import { useCallback } from 'react';
import { api } from '../lib/tauri';
import { useCollectionStore } from '../store/collectionStore';
import { useRequestStore } from '../store/requestStore';
import type { Request } from '../types/request';

export function useCollections() {
  const setCollections = useCollectionStore((state) => state.setCollections);
  const setRequests = useCollectionStore((state) => state.setRequests);
  const setActiveCollectionId = useCollectionStore((state) => state.setActiveCollectionId);
  const setActiveRequestId = useCollectionStore((state) => state.setActiveRequestId);
  const loadRequest = useRequestStore((state) => state.loadRequest);
  const refresh = useCallback(async () => {
    setCollections(await api.getCollections());
  }, [setCollections]);

  const loadRequests = useCallback(
    async (collectionId: string) => {
      const requests = await api.getRequests(collectionId);
      setRequests(collectionId, requests);
      return requests;
    },
    [setRequests],
  );

  const selectCollection = useCallback(
    async (collectionId: string) => {
      setActiveCollectionId(collectionId);
      await loadRequests(collectionId);
    },
    [loadRequests, setActiveCollectionId],
  );

  const selectRequest = useCallback(
    (request: Request) => {
      setActiveCollectionId(request.collection_id);
      setActiveRequestId(request.id);
      loadRequest(request);
    },
    [loadRequest, setActiveCollectionId, setActiveRequestId],
  );

  const saveRequest = useCallback(
    async (request: Request) => {
      const saved = await api.saveRequest(request);
      setActiveCollectionId(saved.collection_id);
      setActiveRequestId(saved.id);
      loadRequest(saved);
      await loadRequests(saved.collection_id);
      return saved;
    },
    [loadRequest, loadRequests, setActiveCollectionId, setActiveRequestId],
  );

  const deleteRequest = useCallback(
    async (request: Request) => {
      await api.deleteRequest(request.id);
      setActiveRequestId(null);
      await loadRequests(request.collection_id);
    },
    [loadRequests, setActiveRequestId],
  );

  const duplicateRequest = useCallback(
    async (request: Request) => {
      const now = Math.floor(Date.now() / 1000);
      const requests = await loadRequests(request.collection_id);
      const maxSortOrder = requests.reduce((max, item) => Math.max(max, item.sort_order), 0);
      const duplicated = await api.saveRequest({
        ...request,
        id: '',
        name: `${request.name} copy`,
        sort_order: maxSortOrder + 1,
        created_at: now,
        updated_at: now,
      });
      setActiveRequestId(duplicated.id);
      loadRequest(duplicated);
      await loadRequests(request.collection_id);
      return duplicated;
    },
    [loadRequest, loadRequests, setActiveRequestId],
  );

  const moveCollection = useCallback(
    async (collectionId: string, direction: 'up' | 'down') => {
      setCollections(await api.moveCollection(collectionId, direction));
    },
    [setCollections],
  );

  const moveRequest = useCallback(
    async (requests: Request[], request: Request, direction: 'up' | 'down') => {
      const ordered = [...requests].sort(compareRequests);
      const currentIndex = ordered.findIndex((item) => item.id === request.id);
      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      const target = ordered[targetIndex];
      if (currentIndex === -1 || !target) return;

      await api.saveRequest({
        ...request,
        sort_order: target.sort_order,
        updated_at: Math.floor(Date.now() / 1000),
      });
      await api.saveRequest({
        ...target,
        sort_order: request.sort_order,
        updated_at: Math.floor(Date.now() / 1000),
      });
      await loadRequests(request.collection_id);
    },
    [loadRequests],
  );

  return {
    refresh,
    loadRequests,
    selectCollection,
    selectRequest,
    saveRequest,
    deleteRequest,
    duplicateRequest,
    moveCollection,
    moveRequest,
  };
}

function compareRequests(first: Request, second: Request): number {
  if (first.sort_order !== second.sort_order) return first.sort_order - second.sort_order;
  return first.name.localeCompare(second.name);
}
