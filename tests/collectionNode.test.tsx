// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionNode } from '../src/components/features/CollectionTree/CollectionNode';
import { api } from '../src/lib/tauri';
import type { CollectionItem } from '../src/types/collection';

const refresh = vi.hoisted(() => vi.fn());
const selectCollection = vi.hoisted(() => vi.fn());

vi.mock('../src/hooks/useCollections', () => ({
  useCollections: () => ({
    deleteRequest: vi.fn(),
    duplicateRequest: vi.fn(),
    moveCollection: vi.fn(),
    moveRequest: vi.fn(),
    refresh,
    selectCollection,
    selectRequest: vi.fn(),
  }),
}));

vi.mock('../src/lib/tauri', () => ({
  api: {
    deleteCollection: vi.fn(),
    getRequests: vi.fn(),
    updateCollection: vi.fn(),
  },
}));

const item: CollectionItem = {
  collection: {
    id: 'collection-1',
    name: 'Billing',
    parent_id: null,
    sort_order: 0,
    created_at: 1,
    updated_at: 1,
  },
  children: [],
};

describe('CollectionNode', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    refresh.mockResolvedValue(undefined);
    vi.mocked(api.updateCollection).mockResolvedValue({
      ...item.collection,
      name: 'Payments',
    });
  });

  it('renames a collection inline', async () => {
    render(
      <CollectionNode
        activeCollectionId="collection-1"
        activeRequestId={null}
        collectionIndex={0}
        item={item}
        requestsByCollectionId={{}}
        siblingItems={[item]}
      />,
    );

    fireEvent.doubleClick(screen.getByRole('button', { name: /billing/i }));
    const input = screen.getByLabelText('Collection name');
    fireEvent.change(input, { target: { value: 'Payments' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => expect(api.updateCollection).toHaveBeenCalledWith('collection-1', 'Payments'));
    expect(refresh).toHaveBeenCalled();
  });

  it('cancels inline rename with Escape', async () => {
    render(
      <CollectionNode
        activeCollectionId="collection-1"
        activeRequestId={null}
        collectionIndex={0}
        item={item}
        requestsByCollectionId={{}}
        siblingItems={[item]}
      />,
    );

    fireEvent.doubleClick(screen.getByRole('button', { name: /billing/i }));
    const input = screen.getByLabelText('Collection name');
    fireEvent.change(input, { target: { value: 'Payments' } });
    fireEvent.keyDown(input, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByLabelText('Collection name')).toBeNull());
    expect(api.updateCollection).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });
});
