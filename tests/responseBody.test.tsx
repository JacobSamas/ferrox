// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ResponseBody } from '../src/components/features/ResponseViewer/ResponseBody';
import type { FeroxResponse } from '../src/types/response';

const response = (contentType: string): FeroxResponse => ({
  status: 200,
  status_text: 'OK',
  headers: [{ key: 'Content-Type', value: contentType, enabled: true, description: null }],
  body: 'iVBORw0KGgo=',
  body_encoding: 'base64',
  body_size_bytes: 8,
  duration_ms: 10,
  is_json: false,
});

describe('ResponseBody', () => {
  afterEach(() => {
    cleanup();
  });

  it('previews image response bodies inline', () => {
    render(<ResponseBody response={response('image/png')} />);

    expect(screen.getByAltText('Response body preview').getAttribute('src')).toBe(
      'data:image/png;base64,iVBORw0KGgo=',
    );
  });

  it('keeps non-image binary responses as a download notice', () => {
    render(<ResponseBody response={response('application/octet-stream')} />);

    expect(screen.getByText(/Binary response encoded as base64/)).toBeTruthy();
    expect(screen.queryByAltText('Response body preview')).toBeNull();
  });
});
