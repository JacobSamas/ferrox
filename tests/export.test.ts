import { describe, expect, it } from 'vitest';
import { buildCollectionExport, collectionExportFileName } from '../src/lib/export';
import type { Collection } from '../src/types/collection';
import type { Request } from '../src/types/request';

const collection: Collection = {
  id: 'collection-id',
  name: 'Billing API',
  description: null,
  parent_id: null,
  sort_order: 0,
  created_at: 1,
  updated_at: 1,
};

const request = (id: string, name: string, sortOrder: number): Request => ({
  id,
  collection_id: collection.id,
  name,
  method: 'GET',
  url: `https://api.example.com/${id}`,
  headers: [],
  body_type: 'none',
  body: null,
  auth_type: 'none',
  auth_config: {},
  sort_order: sortOrder,
  created_at: 1,
  updated_at: 1,
});

describe('collection export', () => {
  it('serializes a ferrox collection file with sorted requests', () => {
    const exported = JSON.parse(
      buildCollectionExport(collection, [
        request('second', 'Second', 2),
        request('first', 'First', 1),
      ]),
    ) as { schema_version: number; requests: Request[] };

    expect(exported.schema_version).toBe(1);
    expect(exported.requests.map((item) => item.id)).toEqual(['first', 'second']);
  });

  it('builds git-friendly ferrox file names', () => {
    expect(collectionExportFileName(collection)).toBe('billing-api-collection-id.ferrox.json');
  });
});
