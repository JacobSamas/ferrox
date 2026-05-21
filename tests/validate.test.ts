import { describe, expect, it } from 'vitest';
import { validateRequest } from '../src/lib/validate';
import type { FeroxRequest } from '../src/types/request';

const request: FeroxRequest = {
  method: 'POST',
  url: 'https://api.example.com/users',
  headers: [],
  body_type: 'none',
  body: null,
  auth_type: 'none',
  auth_config: {},
};

describe('validateRequest', () => {
  it('requires an absolute URL', () => {
    expect(validateRequest({ ...request, url: '' })).toBe('URL is required');
    expect(validateRequest({ ...request, url: '/users' })).toBe('URL must be absolute');
  });

  it('rejects malformed JSON request bodies before execution', () => {
    expect(
      validateRequest({
        ...request,
        body_type: 'json',
        body: '{"email":',
      }),
    ).toBe('JSON body is invalid');
  });

  it('accepts valid JSON request bodies', () => {
    expect(
      validateRequest({
        ...request,
        body_type: 'json',
        body: '{"email":"dev@example.com"}',
      }),
    ).toBeNull();
  });
});
