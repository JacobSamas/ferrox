// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ResponseHeaders } from '../src/components/features/ResponseViewer/ResponseHeaders';

describe('ResponseHeaders', () => {
  afterEach(() => {
    cleanup();
  });

  it('filters response headers by key and value', () => {
    render(
      <ResponseHeaders
        headers={[
          { key: 'Content-Type', value: 'application/json', enabled: true, description: null },
          { key: 'X-Trace-Id', value: 'abc-123', enabled: true, description: null },
        ]}
      />,
    );

    fireEvent.change(screen.getByLabelText('Search response headers'), {
      target: { value: 'trace' },
    });

    expect(screen.getByText('X-Trace-Id')).toBeTruthy();
    expect(screen.queryByText('Content-Type')).toBeNull();
    expect(screen.getByText('1/2 headers')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search response headers'), {
      target: { value: 'xml' },
    });

    expect(screen.getByText('No matching headers')).toBeTruthy();
  });
});
