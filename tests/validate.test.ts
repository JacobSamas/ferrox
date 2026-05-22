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

  it('requires a selected binary request body file', () => {
    expect(validateRequest({ ...request, body_type: 'binary', body: null })).toBe(
      'Binary body file is required',
    );
  });

  it('rejects invalid binary request bodies', () => {
    expect(validateRequest({ ...request, body_type: 'binary', body: 'not-base64' })).toBe(
      'Binary body is invalid',
    );
  });

  it('accepts base64 binary request bodies', () => {
    expect(validateRequest({ ...request, body_type: 'binary', body: 'AAEC' })).toBeNull();
  });

  it('rejects invalid multipart file bodies', () => {
    expect(
      validateRequest({
        ...request,
        body_type: 'multipart',
        body: JSON.stringify([
          {
            key: 'avatar',
            value: 'not-base64',
            enabled: true,
            description: 'ferrox:file:avatar.png',
          },
        ]),
      }),
    ).toBe('Multipart file body is invalid');
  });

  it('accepts base64 multipart file bodies', () => {
    expect(
      validateRequest({
        ...request,
        body_type: 'multipart',
        body: JSON.stringify([
          { key: 'avatar', value: 'AAEC', enabled: true, description: 'ferrox:file:avatar.png' },
        ]),
      }),
    ).toBeNull();
  });

  it('validates required auth fields before execution', () => {
    expect(validateRequest({ ...request, auth_type: 'bearer', auth_config: {} })).toBe(
      'Bearer token is required',
    );
    expect(validateRequest({ ...request, auth_type: 'oauth2', auth_config: {} })).toBe(
      'OAuth2 access token is required',
    );
    expect(validateRequest({ ...request, auth_type: 'basic', auth_config: {} })).toBe(
      'Basic auth username is required',
    );
    expect(
      validateRequest({
        ...request,
        auth_type: 'apikey',
        auth_config: { key: 'X-API-Key' },
      }),
    ).toBe('API key value is required');
  });

  it('accepts complete auth configs', () => {
    expect(
      validateRequest({
        ...request,
        auth_type: 'apikey',
        auth_config: { key: 'X-API-Key', value: 'secret' },
      }),
    ).toBeNull();
  });
});
