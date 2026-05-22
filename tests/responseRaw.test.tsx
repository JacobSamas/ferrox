// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ResponseRaw } from '../src/components/features/ResponseViewer/ResponseRaw';
import type { FeroxResponse } from '../src/types/response';

const textResponse: FeroxResponse = {
  status: 201,
  status_text: 'Created',
  headers: [
    { key: 'Content-Type', value: 'application/json', enabled: true, description: null },
    { key: 'X-Trace-Id', value: 'abc-123', enabled: true, description: null },
  ],
  body: '{"ok":true}',
  body_encoding: 'text',
  body_size_bytes: 11,
  duration_ms: 42,
  is_json: true,
};

describe('ResponseRaw', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders status headers and body as one raw response', () => {
    render(<ResponseRaw response={textResponse} />);

    const raw = screen.getByText(/HTTP 201 Created/).textContent ?? '';
    expect(raw).toContain('Content-Type: application/json');
    expect(raw).toContain('X-Trace-Id: abc-123');
    expect(raw).toContain('{"ok":true}');
  });

  it('labels base64 binary responses', () => {
    render(
      <ResponseRaw
        response={{
          ...textResponse,
          body: 'AJ+Slg==',
          body_encoding: 'base64',
          body_size_bytes: 4,
          is_json: false,
        }}
      />,
    );

    expect(screen.getByText(/\[binary response encoded as base64\]/)).toBeTruthy();
  });
});
