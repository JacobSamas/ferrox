import { describe, expect, it } from 'vitest';
import { buildEncodedFormBody, buildExecutableRequest } from '../src/lib/request';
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
});
