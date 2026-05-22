import { describe, expect, it } from 'vitest';
import { responseBodyFileName, responseBodyMimeType } from '../src/lib/responseExport';
import type { FeroxResponse } from '../src/types/response';

const response = (contentType: string | null, isJson = false): FeroxResponse => ({
  status: 200,
  status_text: 'OK',
  headers: contentType
    ? [{ key: 'Content-Type', value: contentType, enabled: true, description: null }]
    : [],
  body: isJson ? '{"ok":true}' : 'hello',
  body_size_bytes: 5,
  duration_ms: 10,
  is_json: isJson,
});

describe('response export', () => {
  it('builds filenames from response content type', () => {
    expect(responseBodyFileName(response('application/json; charset=utf-8'))).toBe('response-200.json');
    expect(responseBodyFileName(response('text/html'))).toBe('response-200.html');
    expect(responseBodyFileName(response('text/plain'))).toBe('response-200.txt');
  });

  it('falls back to json extension for detected json responses', () => {
    expect(responseBodyFileName(response(null, true))).toBe('response-200.json');
  });

  it('normalizes response mime types', () => {
    expect(responseBodyMimeType(response('application/json; charset=utf-8'))).toBe('application/json');
    expect(responseBodyMimeType(response(null))).toBe('text/plain');
  });
});
