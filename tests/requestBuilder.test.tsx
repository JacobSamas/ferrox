// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestBuilder } from '../src/components/features/RequestBuilder/RequestBuilder';
import { useCollectionStore } from '../src/store/collectionStore';
import { useEnvironmentStore } from '../src/store/environmentStore';
import { useRequestStore } from '../src/store/requestStore';
import { useResponseStore } from '../src/store/responseStore';
import { useTabStore } from '../src/store/tabStore';

const saveRequest = vi.hoisted(() => vi.fn());

vi.mock('../src/hooks/useCollections', () => ({
  useCollections: () => ({
    saveRequest,
  }),
}));

describe('RequestBuilder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saveRequest.mockResolvedValue(undefined);
    useRequestStore.getState().loadHistoryRequest(
      {
        method: 'GET',
        url: 'https://api.example.com/users?active=true',
        headers: [],
        body_type: 'none',
        body: null,
        auth_type: 'none',
        auth_config: {},
      },
      'Imported cURL',
    );
    useCollectionStore.setState({
      collections: [
        {
          id: 'collection-1',
          name: 'API',
          parent_id: null,
          sort_order: 0,
          created_at: 1,
          updated_at: 1,
        },
      ],
      requestsByCollectionId: {
        'collection-1': [
          {
            id: 'existing-request',
            collection_id: 'collection-1',
            name: 'Existing',
            method: 'GET',
            url: 'https://api.example.com/existing',
            headers: [],
            body_type: 'none',
            body: null,
            auth_type: 'none',
            auth_config: {},
            sort_order: 4,
            created_at: 1,
            updated_at: 1,
          },
        ],
      },
      activeCollectionId: null,
      activeRequestId: null,
    });
    useEnvironmentStore.setState({
      environments: [],
      activeEnvironmentId: null,
    });
    useResponseStore.setState({
      lastResponse: null,
      responsesByTabId: {},
    });
    useTabStore.setState({
      tabs: [{ id: 'tab-1', title: 'Imported cURL', draft: useRequestStore.getState().currentDraft() }],
      activeTabId: 'tab-1',
    });
  });

  it('saves detached drafts as new requests into the selected collection', async () => {
    render(<RequestBuilder />);

    await waitFor(() =>
      expect((screen.getByLabelText('Save target collection') as HTMLSelectElement).value).toBe(
        'collection-1',
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: /save as/i }));

    await waitFor(() => expect(saveRequest).toHaveBeenCalled());

    expect(saveRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        id: '',
        collection_id: 'collection-1',
        name: 'Imported cURL',
        url: 'https://api.example.com/users?active=true',
        sort_order: 5,
      }),
    );
  });
});
