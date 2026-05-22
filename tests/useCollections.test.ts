// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCollections } from '../src/hooks/useCollections';
import { api } from '../src/lib/tauri';
import { useCollectionStore } from '../src/store/collectionStore';
import { useRequestStore } from '../src/store/requestStore';
import { useResponseStore } from '../src/store/responseStore';
import { useTabStore } from '../src/store/tabStore';
import type { Request } from '../src/types/request';
import type { FeroxResponse } from '../src/types/response';

vi.mock('../src/lib/tauri', () => ({
  api: {
    deleteRequest: vi.fn(),
    getRequests: vi.fn(),
    saveRequest: vi.fn(),
  },
}));

const request = (id: string): Request => ({
  id,
  collection_id: 'collection-1',
  name: id,
  method: 'GET',
  url: `https://api.example.com/${id}`,
  headers: [],
  body_type: 'none',
  body: null,
  auth_type: 'none',
  auth_config: {},
  sort_order: 0,
  created_at: 1,
  updated_at: 1,
});

const response: FeroxResponse = {
  status: 200,
  status_text: 'OK',
  headers: [],
  body: '{}',
  body_encoding: 'text',
  body_size_bytes: 2,
  duration_ms: 10,
  is_json: true,
};

describe('useCollections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.deleteRequest).mockResolvedValue(undefined);
    vi.mocked(api.getRequests).mockResolvedValue([]);
    vi.mocked(api.saveRequest).mockImplementation(async (request) => request);
    useRequestStore.getState().newRequest();
    useCollectionStore.setState({
      collections: [],
      requestsByCollectionId: {},
      activeCollectionId: 'collection-1',
      activeRequestId: 'active-request',
    });
    useTabStore.setState({
      tabs: [{ id: 'scratch', title: 'Untitled request', draft: useRequestStore.getState().currentDraft() }],
      activeTabId: 'scratch',
    });
    useResponseStore.setState({
      lastResponse: response,
      responsesByTabId: { scratch: response },
    });
  });

  it('keeps the active request when deleting a different request', async () => {
    const { result } = renderHook(() => useCollections());
    useRequestStore.getState().loadRequest(request('active-request'));

    await act(async () => {
      await result.current.deleteRequest(request('inactive-request'));
    });

    expect(useCollectionStore.getState().activeRequestId).toBe('active-request');
    expect(useRequestStore.getState().activeRequestName).toBe('active-request');
    expect(useResponseStore.getState().lastResponse).toEqual(response);
  });

  it('clears the editor and response when deleting the active request', async () => {
    const { result } = renderHook(() => useCollections());
    useRequestStore.getState().loadRequest(request('active-request'));

    await act(async () => {
      await result.current.deleteRequest(request('active-request'));
    });

    expect(useCollectionStore.getState().activeRequestId).toBeNull();
    expect(useRequestStore.getState().activeRequestName).toBe('Untitled request');
    expect(useResponseStore.getState().lastResponse).toBeNull();
    expect(useResponseStore.getState().responsesByTabId.scratch).toBeNull();
  });

  it('renames inactive requests without replacing the active editor', async () => {
    const { result } = renderHook(() => useCollections());
    useRequestStore.getState().loadRequest(request('active-request'));

    await act(async () => {
      await result.current.renameRequest(request('inactive-request'), 'Renamed request');
    });

    expect(api.saveRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'inactive-request',
        name: 'Renamed request',
      }),
    );
    expect(useCollectionStore.getState().activeRequestId).toBe('active-request');
    expect(useRequestStore.getState().activeRequestName).toBe('active-request');
  });
});
