import { describe, expect, it } from 'vitest';
import { buildExecutableRequest } from '../../src/lib/request';
import { validateRequest } from '../../src/lib/validate';
import type { FeroxRequest } from '../../src/types/request';

describe('basic request flow', () => {
  it('builds a validated executable request from editor state', () => {
    const request: FeroxRequest = {
      method: 'POST',
      url: 'https://{{host}}/users',
      headers: [{ key: 'Authorization', value: 'Bearer {{token}}', enabled: true, description: null }],
      body_type: 'json',
      body: '{"email":"{{email}}"}',
      auth_type: 'none',
      auth_config: {},
    };

    const executable = buildExecutableRequest(
      request,
      [{ key: 'page', value: '{{page}}', enabled: true, description: null }],
      [
        {
          id: 'host',
          environment_id: 'env',
          key: 'host',
          value: 'api.example.com',
          is_secret: false,
          is_enabled: true,
        },
        {
          id: 'token',
          environment_id: 'env',
          key: 'token',
          value: 'secret-token',
          is_secret: true,
          is_enabled: true,
        },
        {
          id: 'email',
          environment_id: 'env',
          key: 'email',
          value: 'dev@example.com',
          is_secret: false,
          is_enabled: true,
        },
        {
          id: 'page',
          environment_id: 'env',
          key: 'page',
          value: '2',
          is_secret: false,
          is_enabled: true,
        },
      ],
    );

    expect(validateRequest(executable)).toBeNull();
    expect(executable.url).toBe('https://api.example.com/users?page=2');
    expect(executable.headers[0]).toMatchObject({
      key: 'Authorization',
      value: 'Bearer secret-token',
    });
    expect(executable.body).toBe('{"email":"dev@example.com"}');
  });
});
