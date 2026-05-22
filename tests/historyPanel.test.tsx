// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoryPanel } from '../src/components/features/HistoryPanel/HistoryPanel';
import { api, type HistoryEntry } from '../src/lib/tauri';
import { useCollectionStore } from '../src/store/collectionStore';
import type { Collection } from '../src/types/collection';
import type { Request } from '../src/types/request';
import type { FeroxResponse } from '../src/types/response';

vi.mock('../src/lib/tauri', () => ({
  api: {
    clearHistory: vi.fn(),
    deleteHistoryEntry: vi.fn(),
    executeRequest: vi.fn(),
    getHistory: vi.fn(),
    getRequests: vi.fn(),
    pruneHistory: vi.fn(),
    saveRequest: vi.fn(),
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

const entries: HistoryEntry[] = [
  {
    id: 'history-1',
    request_id: null,
    method: 'GET',
    url: 'https://api.example.com/users',
    status: 200,
    duration_ms: 42,
    request_snapshot: {
      method: 'GET',
      url: 'https://api.example.com/users',
      headers: [],
      body_type: 'none',
      body: null,
      auth_type: 'none',
      auth_config: {},
    },
    response_snapshot: null,
    executed_at: 0,
  },
  {
    id: 'history-2',
    request_id: null,
    method: 'POST',
    url: 'https://api.example.com/invoices',
    status: 500,
    duration_ms: 10,
    request_snapshot: {
      method: 'POST',
      url: 'https://api.example.com/invoices',
      headers: [],
      body_type: 'none',
      body: null,
      auth_type: 'none',
      auth_config: {},
    },
    response_snapshot: null,
    executed_at: 86400,
  },
];

const collections: Collection[] = [
  {
    id: 'collection-1',
    name: 'Billing',
    description: null,
    parent_id: null,
    sort_order: 0,
    created_at: 0,
    updated_at: 0,
  },
];

const savedRequest: Request = {
  id: 'saved-request',
  collection_id: 'collection-1',
  name: 'GET /users',
  method: 'GET',
  url: 'https://api.example.com/users',
  headers: [],
  body_type: 'none',
  body: null,
  auth_type: 'none',
  auth_config: {},
  sort_order: 3,
  created_at: 0,
  updated_at: 0,
};

describe('HistoryPanel', () => {
  const confirmSpy = vi.spyOn(window, 'confirm');

  afterEach(() => {
    cleanup();
    confirmSpy.mockReset();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getHistory).mockResolvedValue(entries);
    vi.mocked(api.clearHistory).mockResolvedValue(undefined);
    vi.mocked(api.deleteHistoryEntry).mockResolvedValue(undefined);
    vi.mocked(api.executeRequest).mockResolvedValue(response);
    vi.mocked(api.getRequests).mockResolvedValue([savedRequest]);
    vi.mocked(api.pruneHistory).mockResolvedValue(undefined);
    vi.mocked(api.saveRequest).mockResolvedValue(savedRequest);
    confirmSpy.mockReturnValue(true);
    window.localStorage.clear();
    useCollectionStore.setState({
      collections,
      requestsByCollectionId: {
        'collection-1': [
          {
            ...savedRequest,
            id: 'existing-request',
            name: 'Existing request',
            sort_order: 2,
          },
        ],
      },
      activeCollectionId: null,
      activeRequestId: null,
    });
  });

  it('filters history by URL, status, and date', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());
    expect(screen.getByText('1970-01-01 00:00 UTC')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search history'), {
      target: { value: 'invoice' },
    });

    expect(screen.getByText('https://api.example.com/invoices')).toBeTruthy();
    expect(screen.queryByText('https://api.example.com/users')).toBeNull();
    expect(screen.getByText('1/2 history')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search history'), {
      target: { value: '1970-01-02' },
    });

    expect(screen.getByText('https://api.example.com/invoices')).toBeTruthy();
    expect(screen.queryByText('https://api.example.com/users')).toBeNull();

    fireEvent.change(screen.getByLabelText('Search history'), {
      target: { value: '404' },
    });

    expect(screen.getByText('No matching history')).toBeTruthy();
  });

  it('deletes a single history entry', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.click(screen.getByLabelText('Delete history entry for GET https://api.example.com/users'));

    await waitFor(() => expect(api.deleteHistoryEntry).toHaveBeenCalledWith('history-1'));
    expect(api.clearHistory).not.toHaveBeenCalled();
  });

  it('cancels clearing all history', async () => {
    confirmSpy.mockReturnValue(false);
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.click(screen.getByLabelText('Clear history'));

    expect(api.clearHistory).not.toHaveBeenCalled();
  });

  it('clears all history after confirmation', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.click(screen.getByLabelText('Clear history'));

    await waitFor(() => expect(api.clearHistory).toHaveBeenCalledTimes(1));
    expect(confirmSpy).toHaveBeenCalledWith('Clear all history? This cannot be undone.');
  });

  it('replays a history entry', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.click(screen.getByLabelText('Replay history entry for GET https://api.example.com/users'));

    await waitFor(() =>
      expect(api.executeRequest).toHaveBeenCalledWith(entries[0].request_snapshot, null, null),
    );
  });

  it('saves a history entry as a new request in the target collection', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.click(screen.getByLabelText('Save history entry for GET https://api.example.com/users'));

    await waitFor(() =>
      expect(api.saveRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '',
          collection_id: 'collection-1',
          name: 'GET /users',
          method: 'GET',
          url: 'https://api.example.com/users',
          sort_order: 3,
        }),
      ),
    );
    expect(api.getRequests).toHaveBeenCalledWith('collection-1');
    expect(screen.getByText('History entry saved')).toBeTruthy();
  });

  it('prunes history when retention changes', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.change(screen.getByLabelText('History retention'), {
      target: { value: '30' },
    });

    await waitFor(() => expect(api.pruneHistory).toHaveBeenCalledWith(30));
    expect(window.localStorage.getItem('ferrox.history.retentionDays')).toBe('30');
  });
});
