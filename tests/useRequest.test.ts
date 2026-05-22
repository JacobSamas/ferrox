// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useRequest } from '../src/hooks/useRequest';
import { api } from '../src/lib/tauri';
import { useCollectionStore } from '../src/store/collectionStore';
import { useEnvironmentStore } from '../src/store/environmentStore';
import { useRequestStore } from '../src/store/requestStore';
import { useResponseStore } from '../src/store/responseStore';
import type { FeroxResponse } from '../src/types/response';

vi.mock('../src/lib/tauri', () => ({
  api: {
    executeRequest: vi.fn(),
  },
}));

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

describe('useRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useRequestStore.getState().newRequest();
    useCollectionStore.setState({
      collections: [],
      requestsByCollectionId: {},
      activeCollectionId: null,
      activeRequestId: null,
    });
    useEnvironmentStore.setState({
      environments: [],
      activeEnvironmentId: null,
    });
    useResponseStore.getState().setResponse(null);
  });

  it('ignores duplicate sends while a request is pending', async () => {
    let resolveResponse: (value: FeroxResponse) => void = () => undefined;
    vi.mocked(api.executeRequest).mockReturnValue(
      new Promise((resolve) => {
        resolveResponse = resolve;
      }),
    );

    const { result } = renderHook(() => useRequest());

    await act(async () => {
      void result.current.execute();
      void result.current.execute();
    });

    expect(api.executeRequest).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveResponse(response);
    });
  });
});
