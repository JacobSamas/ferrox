import { describe, expect, it } from 'vitest';
import { buildCurlCommand, parseCurlCommand } from '../src/lib/curl';
import type { FeroxRequest } from '../src/types/request';

const baseRequest: FeroxRequest = {
  method: 'POST',
  url: 'https://api.example.com/users?active=true',
  headers: [{ key: 'Accept', value: 'application/json', enabled: true, description: null }],
  body_type: 'json',
  body: '{"email":"dev@example.com"}',
  auth_type: 'bearer',
  auth_config: { token: 'token-value' },
};

describe('buildCurlCommand', () => {
  it('exports headers auth and raw bodies', () => {
    expect(buildCurlCommand(baseRequest)).toBe(
      [
        'curl \\',
        "  --request 'POST' \\",
        "  'https://api.example.com/users?active=true' \\",
        "  --header 'Accept: application/json' \\",
        "  --header 'Authorization: Bearer token-value' \\",
        '  --data-raw \'{"email":"dev@example.com"}\'',
      ].join('\n'),
    );
  });

  it('exports form bodies and query API keys', () => {
    const command = buildCurlCommand({
      ...baseRequest,
      url: 'https://api.example.com/login',
      headers: [],
      body_type: 'form',
      body: JSON.stringify([
        { key: 'email', value: 'dev@example.com', enabled: true, description: null },
      ]),
      auth_type: 'apikey',
      auth_config: { in: 'query', key: 'api_key', value: 'secret' },
    });

    expect(command).toContain("'https://api.example.com/login?api_key=secret'");
    expect(command).toContain("--data-raw 'email=dev%40example.com'");
  });

  it('exports multipart bodies as form parts', () => {
    const command = buildCurlCommand({
      ...baseRequest,
      headers: [],
      body_type: 'multipart',
      body: JSON.stringify([
        { key: 'email', value: 'dev@example.com', enabled: true, description: null },
        { key: 'ignored', value: 'skip', enabled: false, description: null },
      ]),
      auth_type: 'none',
      auth_config: {},
    });

    expect(command).toContain("--form 'email=dev@example.com'");
    expect(command).not.toContain('ignored');
    expect(command).not.toContain('--data-raw');
  });

  it('exports multipart file bodies as file parts', () => {
    const command = buildCurlCommand({
      ...baseRequest,
      headers: [],
      body_type: 'multipart',
      body: JSON.stringify([
        {
          key: 'avatar',
          value: 'AAEC',
          enabled: true,
          description: 'ferrox:file:avatar.png',
        },
      ]),
      auth_type: 'none',
      auth_config: {},
    });

    expect(command).toContain("--form 'avatar=@avatar.png'");
    expect(command).not.toContain('AAEC');
  });
});

describe('parseCurlCommand', () => {
  it('imports JSON requests with headers', () => {
    const request = parseCurlCommand(
      [
        'curl',
        '-X POST',
        "'https://api.example.com/users'",
        "-H 'Content-Type: application/json'",
        "-H 'Accept: application/json'",
        "--data-raw '{\"email\":\"dev@example.com\"}'",
      ].join(' '),
    );

    expect(request).toMatchObject({
      method: 'POST',
      url: 'https://api.example.com/users',
      body_type: 'json',
      body: '{"email":"dev@example.com"}',
    });
    expect(request.headers).toEqual([
      { key: 'Content-Type', value: 'application/json', enabled: true, description: null },
      { key: 'Accept', value: 'application/json', enabled: true, description: null },
    ]);
  });

  it('imports multipart forms and basic auth', () => {
    const request = parseCurlCommand(
      "curl --url=https://api.example.com/uploads -u dev:secret -F title=Launch -F file=@notes.txt",
    );

    expect(request).toMatchObject({
      method: 'POST',
      url: 'https://api.example.com/uploads',
      body_type: 'multipart',
      auth_type: 'basic',
      auth_config: { username: 'dev', password: 'secret' },
    });
    expect(JSON.parse(request.body ?? '')).toEqual([
      { key: 'title', value: 'Launch', enabled: true, description: null },
      { key: 'file', value: '@notes.txt', enabled: true, description: null },
    ]);
  });
});
