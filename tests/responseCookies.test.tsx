// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ResponseCookies } from '../src/components/features/ResponseViewer/ResponseCookies';

describe('ResponseCookies', () => {
  afterEach(() => {
    cleanup();
  });

  it('parses Set-Cookie headers into cookie rows', () => {
    render(
      <ResponseCookies
        headers={[
          {
            key: 'Set-Cookie',
            value: 'session=abc123; Path=/; HttpOnly; SameSite=Lax',
            enabled: true,
            description: null,
          },
          {
            key: 'Content-Type',
            value: 'application/json',
            enabled: true,
            description: null,
          },
        ]}
      />,
    );

    expect(screen.getByText('1 cookie')).toBeTruthy();
    expect(screen.getByText('session')).toBeTruthy();
    expect(screen.getByText('abc123')).toBeTruthy();
    expect(screen.getByText('HttpOnly')).toBeTruthy();
    expect(screen.queryByText('Content-Type')).toBeNull();
  });

  it('shows an empty state when there are no cookies', () => {
    render(<ResponseCookies headers={[]} />);

    expect(screen.getByText('No response cookies')).toBeTruthy();
  });
});
