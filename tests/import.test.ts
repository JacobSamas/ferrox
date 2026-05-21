import { describe, expect, it } from 'vitest';
import { importCollection, importCollections, importFiles } from '../src/lib/import';

describe('importCollection', () => {
  it('imports Postman v2.1 collections with nested requests', () => {
    const imported = importCollection(
      JSON.stringify({
        info: { name: 'Payments API' },
        item: [
          {
            name: 'Charges',
            item: [
              {
                name: 'Create charge',
                request: {
                  method: 'POST',
                  url: 'https://api.example.com/charges',
                  header: [{ key: 'Content-Type', value: 'application/json' }],
                  body: { mode: 'raw', raw: '{"amount":100}' },
                  auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}' }] },
                },
              },
            ],
          },
        ],
      }),
      'postman.json',
    );

    expect(imported.name).toBe('Payments API');
    expect(imported.requests).toHaveLength(1);
    expect(imported.requests[0]).toMatchObject({
      name: 'Charges / Create charge',
      method: 'POST',
      url: 'https://api.example.com/charges',
      body_type: 'json',
      body: '{"amount":100}',
      auth_type: 'bearer',
      auth_config: { token: '{{token}}' },
    });
    expect(imported.requests[0]?.headers[0]).toMatchObject({
      key: 'Content-Type',
      value: 'application/json',
      enabled: true,
    });
  });

  it('imports a Bruno request file', () => {
    const imported = importCollection(
      `
meta {
  name: Get user
}

get {
  url: https://api.example.com/users/{{userId}}
}

headers {
  Authorization: Bearer {{token}}
}
`,
      'get-user.bru',
    );

    expect(imported.name).toBe('get-user');
    expect(imported.requests).toHaveLength(1);
    expect(imported.requests[0]).toMatchObject({
      name: 'Get user',
      method: 'GET',
      url: 'https://api.example.com/users/{{userId}}',
      body_type: 'none',
    });
    expect(imported.requests[0]?.headers[0]).toMatchObject({
      key: 'Authorization',
      value: 'Bearer {{token}}',
    });
  });

  it('imports multiple Bruno request files as one collection', () => {
    const imported = importFiles([
      {
        name: 'list-users.bru',
        relativePath: 'crm/users/list-users.bru',
        content: `
meta {
  name: List users
}

get {
  url: https://api.example.com/users
}
`,
      },
      {
        name: 'create-user.bru',
        relativePath: 'crm/users/create-user.bru',
        content: `
meta {
  name: Create user
}

post {
  url: https://api.example.com/users
}

body:json {
  {"email":"dev@example.com"}
}
`,
      },
    ]);

    expect(imported.name).toBe('crm');
    expect(imported.requests).toHaveLength(2);
    expect(imported.requests.map((request) => request.name)).toEqual([
      'users / create-user / Create user',
      'users / list-users / List users',
    ]);
    expect(imported.requests[0]).toMatchObject({
      method: 'POST',
      body_type: 'json',
      body: '{"email":"dev@example.com"}',
    });
  });

  it('imports a Ferrox sidecar collection file', () => {
    const imported = importCollection(
      JSON.stringify({
        schema_version: 1,
        collection: {
          name: 'Billing API',
        },
        requests: [
          {
            id: 'request-id',
            collection_id: 'collection-id',
            name: 'List invoices',
            method: 'GET',
            url: 'https://api.example.com/invoices',
            headers: [{ key: 'Accept', value: 'application/json', enabled: true, description: null }],
            body_type: 'none',
            body: null,
            auth_type: 'apikey',
            auth_config: { key: 'X-API-Key', value: '{{apiKey}}' },
            sort_order: 0,
            created_at: 1,
            updated_at: 1,
          },
        ],
      }),
      'billing-api-collection-id.ferrox.json',
    );

    expect(imported.name).toBe('Billing API');
    expect(imported.requests).toHaveLength(1);
    expect(imported.requests[0]).toMatchObject({
      name: 'List invoices',
      method: 'GET',
      url: 'https://api.example.com/invoices',
      auth_type: 'apikey',
      auth_config: { key: 'X-API-Key', value: '{{apiKey}}' },
    });
  });

  it('imports multiple Ferrox sidecar files as separate collections', () => {
    const imported = importCollections([
      {
        name: 'a.ferrox.json',
        content: JSON.stringify({
          schema_version: 1,
          collection: { name: 'A' },
          requests: [],
        }),
      },
      {
        name: 'b.ferrox.json',
        content: JSON.stringify({
          schema_version: 1,
          collection: { name: 'B' },
          requests: [],
        }),
      },
    ]);

    expect(imported.map((collection) => collection.name)).toEqual(['A', 'B']);
  });
});
