import { FolderPlus, Search, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCollections } from '../../../hooks/useCollections';
import { useEnvironments } from '../../../hooks/useEnvironments';
import { importCollections } from '../../../lib/import';
import { api } from '../../../lib/tauri';
import { useCollectionStore } from '../../../store/collectionStore';
import type { Collection, CollectionItem } from '../../../types/collection';
import type { ImportedCollection } from '../../../lib/import';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { CollectionNode } from './CollectionNode';
import './CollectionTree.css';

export function CollectionTree() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const collections = useCollectionStore((state) => state.collections);
  const requestsByCollectionId = useCollectionStore((state) => state.requestsByCollectionId);
  const activeCollectionId = useCollectionStore((state) => state.activeCollectionId);
  const activeRequestId = useCollectionStore((state) => state.activeRequestId);
  const { refresh, selectCollection, saveRequest } = useCollections();
  const {
    activate: activateEnvironment,
    create: createEnvironment,
    upsertVariable,
  } = useEnvironments();

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  async function createCollection() {
    const collection = await api.createCollection('New collection');
    await refresh();
    await selectCollection(collection.id);
  }

  async function importSelectedFiles(files: File[]) {
    setImportError(null);
    try {
      const importedCollections = importCollections(
        await Promise.all(
          files.map(async (file) => ({
            name: file.name,
            content: await file.text(),
            relativePath: browserRelativePath(file),
          })),
        ),
      );
      for (const imported of importedCollections) {
        await persistImportedCollection(imported);
      }
    } catch (error) {
      setImportError(error instanceof Error ? error.message : String(error));
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function persistImportedCollection(imported: ImportedCollection) {
    const collection = await api.createCollection(imported.name);
    await refresh();
    await selectCollection(collection.id);
    const folderIds = new Map<string, string>();
    if (imported.variables.length > 0) {
      const environment = await createEnvironment(imported.name);
      for (const variable of imported.variables) {
        await upsertVariable(environment.id, {
          id: '',
          environment_id: environment.id,
          key: variable.key,
          value: variable.value,
          is_secret: looksSecret(variable.key),
          is_enabled: variable.enabled,
        });
      }
      await activateEnvironment(environment.id);
    }
    const now = Math.floor(Date.now() / 1000);
    for (const [index, request] of imported.requests.entries()) {
      const collectionId = await ensureImportedFolder(collection.id, request.folderPath, folderIds);
      await saveRequest({
        id: '',
        collection_id: collectionId,
        name: request.name,
        method: request.method,
        url: request.url,
        headers: request.headers,
        body_type: request.body_type,
        body: request.body,
        auth_type: request.auth_type,
        auth_config: request.auth_config,
        sort_order: index,
        created_at: now,
        updated_at: now,
      });
    }
    await selectCollection(collection.id);
  }

  async function ensureImportedFolder(
    rootCollectionId: string,
    folderPath: string[] | undefined,
    folderIds: Map<string, string>,
  ): Promise<string> {
    if (!folderPath || folderPath.length === 0) return rootCollectionId;

    let parentId = rootCollectionId;
    const parts: string[] = [];
    for (const folderName of folderPath) {
      const name = folderName.trim();
      if (!name) continue;
      parts.push(name);
      const key = parts.join('/');
      const existingId = folderIds.get(key);
      if (existingId) {
        parentId = existingId;
        continue;
      }
      const folder = await api.createCollection(name, parentId);
      folderIds.set(key, folder.id);
      parentId = folder.id;
    }
    return parentId;
  }

  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const collectionItems = buildCollectionTree(collections);
  const visibleCollectionItems = normalizedSearchTerm
    ? filterCollectionItems(collectionItems, requestsByCollectionId, normalizedSearchTerm)
    : collectionItems;

  return (
    <div className="collection-tree">
      <div className="collection-toolbar">
        <Button icon={<FolderPlus size={14} />} onClick={createCollection} type="button">
          New
        </Button>
        <Button
          icon={<Upload size={14} />}
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          Import
        </Button>
        <input
          accept=".json,.bru,application/json"
          className="collection-import-input"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            if (files.length > 0) {
              importSelectedFiles(files).catch((error: unknown) =>
                setImportError(error instanceof Error ? error.message : String(error)),
              );
            }
          }}
          multiple
          ref={fileInputRef}
          type="file"
        />
      </div>
      <label className="collection-search">
        <Search size={14} />
        <Input
          aria-label="Search collections and requests"
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search collections and requests"
          value={searchTerm}
        />
      </label>
      {importError ? <div className="collection-import-error">{importError}</div> : null}
      <div className="collection-tree-list">
        {visibleCollectionItems.map((item, index) => (
          <CollectionNode
            activeCollectionId={activeCollectionId}
            activeRequestId={activeRequestId}
            collectionIndex={index}
            item={item}
            key={item.collection.id}
            requestsByCollectionId={requestsByCollectionId}
            searchTerm={normalizedSearchTerm}
            siblingItems={visibleCollectionItems}
          />
        ))}
        {collectionItems.length === 0 ? (
          <div className="collection-empty">
            <span>No collections</span>
          </div>
        ) : null}
        {collectionItems.length > 0 && visibleCollectionItems.length === 0 ? (
          <div className="collection-empty">
            <span>No matching collections or requests</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function browserRelativePath(file: File): string | undefined {
  const withRelativePath = file as File & { webkitRelativePath?: string };
  return withRelativePath.webkitRelativePath || undefined;
}

function buildCollectionTree(collections: Collection[]): CollectionItem[] {
  const byParent = new Map<string, Collection[]>();
  for (const collection of collections) {
    const parentId = collection.parent_id ?? 'root';
    byParent.set(parentId, [...(byParent.get(parentId) ?? []), collection]);
  }

  function build(parentId: string): CollectionItem[] {
    return [...(byParent.get(parentId) ?? [])]
      .sort(compareCollections)
      .map((collection) => ({
        collection,
        children: build(collection.id),
      }));
  }

  return build('root');
}

function compareCollections(first: Collection, second: Collection): number {
  if (first.sort_order !== second.sort_order) return first.sort_order - second.sort_order;
  return first.name.localeCompare(second.name);
}

function filterCollectionItems(
  items: CollectionItem[],
  requestsByCollectionId: Record<string, { method: string; name: string; url: string }[]>,
  term: string,
): CollectionItem[] {
  return items.flatMap((item) => {
    const filteredChildren = filterCollectionItems(item.children, requestsByCollectionId, term);
    const requests = requestsByCollectionId[item.collection.id] ?? [];
    const matchesCollection = item.collection.name.toLowerCase().includes(term);
    const matchesRequest = requests.some((request) => requestMatchesSearch(request, term));

    if (!matchesCollection && !matchesRequest && filteredChildren.length === 0) {
      return [];
    }

    return [
      {
        ...item,
        children: filteredChildren,
      },
    ];
  });
}

function requestMatchesSearch(
  request: { method: string; name: string; url: string },
  term: string,
): boolean {
  return (
    request.name.toLowerCase().includes(term) ||
    request.url.toLowerCase().includes(term) ||
    request.method.toLowerCase().includes(term)
  );
}

function looksSecret(key: string): boolean {
  return /token|secret|password|apikey|api_key|auth/i.test(key);
}
