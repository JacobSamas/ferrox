// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionTree } from '../src/components/features/CollectionTree/CollectionTree';
import { useCollectionStore } from '../src/store/collectionStore';

const refresh = vi.hoisted(() => vi.fn());
const selectCollection = vi.hoisted(() => vi.fn());
const saveRequest = vi.hoisted(() => vi.fn());

vi.mock('../src/hooks/useCollections', () => ({
  useCollections: () => ({
    refresh,
    selectCollection,
    saveRequest,
  }),
}));

vi.mock('../src/hooks/useEnvironments', () => ({
  useEnvironments: () => ({
    activate: vi.fn(),
    create: vi.fn(),
    upsertVariable: vi.fn(),
  }),
}));

vi.mock('../src/lib/tauri', () => ({
  api: {
    createCollection: vi.fn(),
  },
}));

describe('CollectionTree', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    refresh.mockResolvedValue(undefined);
    useCollectionStore.setState({
      collections: [
        {
          id: 'collection-1',
          name: 'Billing',
          parent_id: null,
          sort_order: 0,
          created_at: 1,
          updated_at: 1,
        },
        {
          id: 'collection-2',
          name: 'Internal',
          parent_id: null,
          sort_order: 1,
          created_at: 1,
          updated_at: 1,
        },
      ],
      requestsByCollectionId: {
        'collection-1': [
          {
            id: 'request-1',
            collection_id: 'collection-1',
            name: 'Create invoice',
            method: 'POST',
            url: 'https://api.example.com/invoices',
            headers: [],
            body_type: 'none',
            body: null,
            auth_type: 'none',
            auth_config: {},
            sort_order: 0,
            created_at: 1,
            updated_at: 1,
          },
        ],
        'collection-2': [
          {
            id: 'request-2',
            collection_id: 'collection-2',
            name: 'Health check',
            method: 'GET',
            url: 'https://api.example.com/health',
            headers: [],
            body_type: 'none',
            body: null,
            auth_type: 'none',
            auth_config: {},
            sort_order: 0,
            created_at: 1,
            updated_at: 1,
          },
        ],
      },
      activeCollectionId: null,
      activeRequestId: null,
    });
  });

  it('filters collections and reveals matching requests', () => {
    render(<CollectionTree />);

    expect(screen.queryByText('Create invoice')).toBeNull();

    fireEvent.change(screen.getByLabelText('Search collections and requests'), {
      target: { value: 'invoice' },
    });

    expect(screen.getByText('Billing')).toBeTruthy();
    expect(screen.getByText('Create invoice')).toBeTruthy();
    expect(screen.queryByText('Internal')).toBeNull();
  });
});
