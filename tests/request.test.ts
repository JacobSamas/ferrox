import { describe, expect, it } from 'vitest';
import { buildEncodedFormBody, buildExecutableRequest, unresolvedRequestVariables } from '../src/lib/request';
import type { FeroxRequest } from '../src/types/request';

const baseRequest: FeroxRequest = {
  method: 'POST',
  url: 'https://api.example.com/login',
  headers: [],
  body_type: 'form',
  body: null,
  auth_type: 'none',
  auth_config: {},
};

describe('request helpers', () => {
  it('interpolates form body fields before execution', () => {
    const request = buildExecutableRequest(
      {
        ...baseRequest,
        body: JSON.stringify([
          { key: 'email', value: '{{email}}', enabled: true, description: null },
          { key: 'disabled', value: '{{email}}', enabled: false, description: null },
        ]),
      },
      [],
      [
        {
          id: 'var-1',
          environment_id: 'env-1',
          key: 'email',
          value: 'dev@example.com',
          is_secret: false,
          is_enabled: true,
        },
      ],
    );

    expect(buildEncodedFormBody(request.body)).toBe('email=dev%40example.com');
  });

  it('interpolates multipart body fields before execution', () => {
    const request = buildExecutableRequest(
      {
        ...baseRequest,
        body_type: 'multipart',
        body: JSON.stringify([
          { key: 'title', value: '{{title}}', enabled: true, description: null },
        ]),
      },
      [],
      [
        {
          id: 'var-1',
          environment_id: 'env-1',
          key: 'title',
          value: 'Launch notes',
          is_secret: false,
          is_enabled: true,
        },
      ],
    );

    expect(request.body).toBe(
      JSON.stringify([{ key: 'title', value: 'Launch notes', enabled: true, description: null }]),
    );
  });

  it('keeps multipart file bodies byte-safe before execution', () => {
    const request = buildExecutableRequest(
      {
        ...baseRequest,
        body_type: 'multipart',
        body: JSON.stringify([
          {
            key: 'avatar',
            value: 'e3thcGlLZXl9fQ==',
            enabled: true,
            description: 'ferrox:file:avatar.png',
          },
        ]),
      },
      [],
      [
        {
          id: 'var-1',
          environment_id: 'env-1',
          key: 'apiKey',
          value: 'secret-value',
          is_secret: true,
          is_enabled: true,
        },
      ],
    );

    expect(JSON.parse(request.body ?? '')).toEqual([
      {
        key: 'avatar',
        value: 'e3thcGlLZXl9fQ==',
        enabled: true,
        description: 'ferrox:file:avatar.png',
      },
    ]);
  });

  it('keeps binary request bodies byte-safe before execution', () => {
    const request = buildExecutableRequest(
      {
        ...baseRequest,
        body_type: 'binary',
        body: 'e3thcGlLZXl9fQ==',
      },
      [],
      [
        {
          id: 'var-1',
          environment_id: 'env-1',
          key: 'apiKey',
          value: 'secret-value',
          is_secret: true,
          is_enabled: true,
        },
      ],
    );

    expect(request.body).toBe('e3thcGlLZXl9fQ==');
  });

  it('interpolates auth config fields before execution', () => {
    const request = buildExecutableRequest(
      {
        ...baseRequest,
        auth_type: 'apikey',
        auth_config: {
          in: 'query',
          key: 'api_key',
          value: '{{apiKey}}',
          nested: { token: '{{apiKey}}' },
        },
      },
      [],
      [
        {
          id: 'var-1',
          environment_id: 'env-1',
          key: 'apiKey',
          value: 'secret-value',
          is_secret: true,
          is_enabled: true,
        },
      ],
    );

    expect(request.auth_config).toEqual({
      in: 'query',
      key: 'api_key',
      value: 'secret-value',
      nested: { token: 'secret-value' },
    });
  });

  it('finds unresolved request variables across executable request fields', () => {
    const missing = unresolvedRequestVariables(
      {
        ...baseRequest,
        url: 'https://{{host}}/users',
        headers: [
          { key: 'Authorization', value: 'Bearer {{token}}', enabled: true, description: null },
          { key: 'Disabled', value: '{{ignored}}', enabled: false, description: null },
        ],
        body_type: 'json',
        body: '{"email":"{{email}}"}',
        auth_config: { apiKey: '{{token}}', nested: { secret: '{{disabledSecret}}' } },
      },
      [{ key: 'page', value: '{{page}}', enabled: true, description: null }],
      [
        {
          id: 'var-1',
          environment_id: 'env-1',
          key: 'token',
          value: 'secret-value',
          is_secret: true,
          is_enabled: true,
        },
        {
          id: 'var-2',
          environment_id: 'env-1',
          key: 'disabledSecret',
          value: 'disabled',
          is_secret: true,
          is_enabled: false,
        },
      ],
    );

    expect(missing).toEqual(['disabledSecret', 'email', 'host', 'page']);
  });

  it('ignores binary and multipart file body bytes when finding unresolved variables', () => {
    const missing = unresolvedRequestVariables(
      {
        ...baseRequest,
        body_type: 'multipart',
        body: JSON.stringify([
          {
            key: 'avatar',
            value: 'e3thcGlLZXl9fQ==',
            enabled: true,
            description: 'ferrox:file:avatar.png',
          },
        ]),
      },
      [],
      [],
    );

    expect(missing).toEqual([]);
  });
});
