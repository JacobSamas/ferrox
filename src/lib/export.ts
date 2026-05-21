import type { Collection } from '../types/collection';
import type { Request } from '../types/request';

export interface FerroxCollectionFile {
  schema_version: 1;
  collection: Collection;
  requests: Request[];
}

export function buildCollectionExport(collection: Collection, requests: Request[]): string {
  const file: FerroxCollectionFile = {
    schema_version: 1,
    collection,
    requests: [...requests].sort(compareRequests),
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

export function collectionExportFileName(collection: Collection): string {
  return `${slugify(collection.name)}-${collection.id}.ferrox.json`;
}

export function downloadTextFile(fileName: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function compareRequests(first: Request, second: Request): number {
  if (first.sort_order !== second.sort_order) return first.sort_order - second.sort_order;
  return first.name.localeCompare(second.name);
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'collection';
}
