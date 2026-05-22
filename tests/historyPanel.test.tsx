// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoryPanel } from '../src/components/features/HistoryPanel/HistoryPanel';
import { api, type HistoryEntry } from '../src/lib/tauri';

vi.mock('../src/lib/tauri', () => ({
  api: {
    clearHistory: vi.fn(),
    getHistory: vi.fn(),
  },
}));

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
    executed_at: 1,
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
    executed_at: 2,
  },
];

describe('HistoryPanel', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getHistory).mockResolvedValue(entries);
    vi.mocked(api.clearHistory).mockResolvedValue(undefined);
  });

  it('filters history by URL and status', async () => {
    render(<HistoryPanel />);

    await waitFor(() => expect(screen.getByText('https://api.example.com/users')).toBeTruthy());

    fireEvent.change(screen.getByLabelText('Search history'), {
      target: { value: 'invoice' },
    });

    expect(screen.getByText('https://api.example.com/invoices')).toBeTruthy();
    expect(screen.queryByText('https://api.example.com/users')).toBeNull();
    expect(screen.getByText('1/2 history')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search history'), {
      target: { value: '404' },
    });

    expect(screen.getByText('No matching history')).toBeTruthy();
  });
});
