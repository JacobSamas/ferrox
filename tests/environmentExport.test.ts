import { describe, expect, it } from 'vitest';
import {
  buildEnvironmentExport,
  environmentExportFileName,
  importEnvironment,
} from '../src/lib/environmentExport';
import type { Environment } from '../src/types/environment';

const environment: Environment = {
  id: 'env-1',
  name: 'Local Dev',
  is_active: true,
  created_at: 1,
  updated_at: 1,
  variables: [
    {
      id: 'var-1',
      environment_id: 'env-1',
      key: 'apiUrl',
      value: 'https://api.example.com',
      is_secret: false,
      is_enabled: true,
    },
    {
      id: 'var-2',
      environment_id: 'env-1',
      key: 'token',
      value: 'secret-token',
      is_secret: true,
      is_enabled: false,
    },
  ],
};

describe('environment export', () => {
  it('serializes portable Ferrox environment files', () => {
    const exported = JSON.parse(buildEnvironmentExport(environment)) as {
      schema_version: number;
      environment: { name: string };
      variables: Array<Record<string, unknown>>;
    };

    expect(exported.schema_version).toBe(1);
    expect(exported.environment.name).toBe('Local Dev');
    expect(exported.variables).toEqual([
      {
        key: 'apiUrl',
        value: 'https://api.example.com',
        is_secret: false,
        is_enabled: true,
      },
      {
        key: 'token',
        value: 'secret-token',
        is_secret: true,
        is_enabled: false,
      },
    ]);
  });

  it('imports Ferrox environment files', () => {
    const imported = importEnvironment(buildEnvironmentExport(environment), 'local.ferrox.env.json');

    expect(imported).toEqual({
      name: 'Local Dev',
      variables: [
        {
          key: 'apiUrl',
          value: 'https://api.example.com',
          is_secret: false,
          is_enabled: true,
        },
        {
          key: 'token',
          value: 'secret-token',
          is_secret: true,
          is_enabled: false,
        },
      ],
    });
  });

  it('imports Postman environment files', () => {
    const imported = importEnvironment(
      JSON.stringify({
        name: 'Staging',
        values: [
          { key: 'baseUrl', value: 'https://staging.example.com', enabled: true },
          { key: 'apiKey', value: 'secret', type: 'secret', enabled: false },
        ],
      }),
      'postman-environment.json',
    );

    expect(imported).toEqual({
      name: 'Staging',
      variables: [
        {
          key: 'baseUrl',
          value: 'https://staging.example.com',
          is_secret: false,
          is_enabled: true,
        },
        {
          key: 'apiKey',
          value: 'secret',
          is_secret: true,
          is_enabled: false,
        },
      ],
    });
  });

  it('builds environment export filenames', () => {
    expect(environmentExportFileName(environment)).toBe('local-dev.ferrox.env.json');
  });
});
