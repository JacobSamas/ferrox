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

const childCollection: Collection = {
  id: 'child-collection-id',
  name: 'Invoices',
  description: null,
  parent_id: collection.id,
  sort_order: 0,
  created_at: 1,
  updated_at: 1,
};

const request = (
  id: string,
  name: string,
  sortOrder: number,
  collectionId = collection.id,
): Request => ({
  id,
  collection_id: collectionId,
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

  it('serializes descendant collections and their requests', () => {
    const exported = JSON.parse(
      buildCollectionExport(
        collection,
        [
          request('child-request', 'Child request', 0, childCollection.id),
          request('root-request', 'Root request', 0),
        ],
        [childCollection],
      ),
    ) as { collections: Collection[]; requests: Request[] };

    expect(exported.collections.map((item) => item.id)).toEqual([childCollection.id]);
    expect(exported.requests.map((item) => item.id)).toEqual(['child-request', 'root-request']);
  });

  it('builds git-friendly ferrox file names', () => {
    expect(collectionExportFileName(collection)).toBe('billing-api-collection-id.ferrox.json');
  });
});
