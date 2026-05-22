import { describe, expect, it } from 'vitest';
import { importCollection, importCollections, importFiles } from '../src/lib/import';
import { parseFormBody } from '../src/lib/formBody';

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
      name: 'Create charge',
      folderPath: ['Charges'],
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

  it('imports Bruno auth sections', () => {
    const imported = importCollection(
      `
meta {
  name: Create user
}

post {
  url: https://api.example.com/users
}

auth {
  mode: apikey
}

auth:apikey {
  key: api_key
  value: {{apiKey}}
  placement: query
}
`,
      'create-user.bru',
    );

    expect(imported.requests[0]).toMatchObject({
      auth_type: 'apikey',
      auth_config: { key: 'api_key', value: '{{apiKey}}', in: 'query' },
    });
  });

  it('imports Bruno bearer auth sections', () => {
    const imported = importCollection(
      `
meta {
  name: Get account
}

get {
  url: https://api.example.com/account
}

auth {
  mode: bearer
}

auth:bearer {
  token: {{token}}
}
`,
      'get-account.bru',
    );

    expect(imported.requests[0]).toMatchObject({
      auth_type: 'bearer',
      auth_config: { token: '{{token}}' },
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
    expect(imported.requests.map((request) => request.name)).toEqual(['Create user', 'List users']);
    expect(imported.requests.map((request) => request.folderPath)).toEqual([
      ['users', 'create-user'],
      ['users', 'list-users'],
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

  it('imports Ferrox sidecar collection folders', () => {
    const imported = importCollection(
      JSON.stringify({
        schema_version: 1,
        collection: {
          id: 'root',
          name: 'Billing API',
        },
        collections: [
          {
            id: 'folder',
            name: 'Invoices',
            parent_id: 'root',
          },
          {
            id: 'nested-folder',
            name: 'Archive',
            parent_id: 'folder',
          },
        ],
        requests: [
          {
            id: 'request',
            collection_id: 'nested-folder',
            name: 'List archived invoices',
            method: 'GET',
            url: 'https://api.example.com/invoices/archive',
            headers: [],
            body_type: 'none',
            body: null,
            auth_type: 'none',
            auth_config: {},
          },
        ],
      }),
      'billing.ferrox.json',
    );

    expect(imported.requests[0]).toMatchObject({
      name: 'List archived invoices',
      folderPath: ['Invoices', 'Archive'],
    });
  });

  it('normalizes Postman form bodies and API key placement', () => {
    const imported = importCollection(
      JSON.stringify({
        info: { name: 'Forms API' },
        item: [
          {
            name: 'Create session',
            request: {
              method: 'POST',
              url: 'https://api.example.com/sessions',
              body: {
                mode: 'urlencoded',
                urlencoded: [
                  { key: 'email', value: '{{email}}' },
                  { key: 'disabled', value: 'skip', disabled: true },
                  { key: 'note', value: 'hello', description: 'Visible in import' },
                ],
              },
              auth: {
                type: 'apikey',
                apikey: [
                  { key: 'key', value: 'api_key' },
                  { key: 'value', value: '{{apiKey}}' },
                  { key: 'in', value: 'query' },
                ],
              },
            },
          },
        ],
      }),
      'postman.json',
    );

    const request = imported.requests[0];
    expect(request).toMatchObject({
      body_type: 'form',
      auth_type: 'apikey',
      auth_config: { key: 'api_key', value: '{{apiKey}}', in: 'query' },
    });
    expect(parseFormBody(request?.body ?? null)).toEqual([
      { key: 'email', value: '{{email}}', enabled: true, description: null },
      { key: 'disabled', value: 'skip', enabled: false, description: null },
      { key: 'note', value: 'hello', enabled: true, description: 'Visible in import' },
    ]);
  });

  it('imports Postman formdata as multipart fields', () => {
    const imported = importCollection(
      JSON.stringify({
        info: { name: 'Multipart API' },
        item: [
          {
            name: 'Upload metadata',
            request: {
              method: 'POST',
              url: 'https://api.example.com/uploads',
              body: {
                mode: 'formdata',
                formdata: [
                  { key: 'title', value: 'Launch notes' },
                  { key: 'disabled', value: 'skip', disabled: true },
                ],
              },
            },
          },
        ],
      }),
      'postman.json',
    );

    const request = imported.requests[0];
    expect(request).toMatchObject({ body_type: 'multipart' });
    expect(parseFormBody(request?.body ?? null)).toEqual([
      { key: 'title', value: 'Launch notes', enabled: true, description: null },
      { key: 'disabled', value: 'skip', enabled: false, description: null },
    ]);
  });

  it('inherits Postman collection and folder auth', () => {
    const imported = importCollection(
      JSON.stringify({
        info: { name: 'Inherited Auth API' },
        auth: {
          type: 'bearer',
          bearer: [{ key: 'token', value: '{{collectionToken}}' }],
        },
        item: [
          {
            name: 'Users',
            item: [
              {
                name: 'List users',
                request: {
                  method: 'GET',
                  url: 'https://api.example.com/users',
                },
              },
            ],
          },
          {
            name: 'Admin',
            auth: {
              type: 'apikey',
              apikey: [
                { key: 'key', value: 'X-Admin-Key' },
                { key: 'value', value: '{{adminKey}}' },
                { key: 'in', value: 'header' },
              ],
            },
            item: [
              {
                name: 'List admins',
                request: {
                  method: 'GET',
                  url: 'https://api.example.com/admins',
                },
              },
            ],
          },
        ],
      }),
      'postman.json',
    );

    expect(imported.requests[0]).toMatchObject({
      name: 'List users',
      folderPath: ['Users'],
      auth_type: 'bearer',
      auth_config: { token: '{{collectionToken}}' },
    });
    expect(imported.requests[1]).toMatchObject({
      name: 'List admins',
      folderPath: ['Admin'],
      auth_type: 'apikey',
      auth_config: { key: 'X-Admin-Key', value: '{{adminKey}}', in: 'header' },
    });
  });

  it('imports Postman collection variables', () => {
    const imported = importCollection(
      JSON.stringify({
        info: { name: 'Variables API' },
        variable: [
          { key: 'baseUrl', value: 'https://api.example.com' },
          { key: 'apiKey', value: 'secret', disabled: true },
          { key: '', value: 'ignored' },
        ],
        item: [
          {
            name: 'List users',
            request: {
              method: 'GET',
              url: '{{baseUrl}}/users',
            },
          },
        ],
      }),
      'postman.json',
    );

    expect(imported.variables).toEqual([
      { key: 'baseUrl', value: 'https://api.example.com', enabled: true },
      { key: 'apiKey', value: 'secret', enabled: false },
    ]);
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
