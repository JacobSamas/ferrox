import { describe, expect, it } from 'vitest';
import { parseHistoryRequest, parseHistoryResponse } from '../src/lib/history';

describe('history snapshot parsing', () => {
  it('parses valid request and response snapshots', () => {
    const request = parseHistoryRequest({
      method: 'POST',
      url: 'https://api.example.com/users',
      headers: [{ key: 'Content-Type', value: 'application/json', enabled: true, description: null }],
      body_type: 'json',
      body: '{}',
      auth_type: 'none',
      auth_config: {},
    });
    const response = parseHistoryResponse({
      status: 201,
      status_text: 'Created',
      headers: [],
      body: '{"ok":true}',
      body_encoding: 'text',
      body_size_bytes: 11,
      duration_ms: 42,
      is_json: true,
    });

    expect(request?.method).toBe('POST');
    expect(response?.status).toBe(201);
  });

  it('rejects malformed snapshots', () => {
    expect(parseHistoryRequest({ method: 'TRACE' })).toBeNull();
    expect(parseHistoryResponse({ status: '200' })).toBeNull();
  });
});
