import { Copy, Download, FileText, Folder, FolderPlus, MoveDown, MoveUp, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useCollections } from '../../../hooks/useCollections';
import { buildCollectionExport, collectionExportFileName, downloadTextFile } from '../../../lib/export';
import { api } from '../../../lib/tauri';
import type { Collection, CollectionItem } from '../../../types/collection';
import type { Request } from '../../../types/request';
import { Button } from '../../ui/Button';
import './CollectionNode.css';

interface CollectionNodeProps {
  item: CollectionItem;
  siblingItems: CollectionItem[];
  collectionIndex: number;
  requestsByCollectionId: Record<string, Request[]>;
  activeCollectionId: string | null;
  activeRequestId: string | null;
  searchTerm?: string;
}

export function CollectionNode({
  item,
  siblingItems,
  collectionIndex,
  requestsByCollectionId,
  activeCollectionId,
  activeRequestId,
  searchTerm = '',
}: CollectionNodeProps) {
  const { collection, children } = item;
  const [draftName, setDraftName] = useState(collection.name);
  const [isRenaming, setIsRenaming] = useState(false);
  const isCancellingRename = useRef(false);
  const [renamingRequestId, setRenamingRequestId] = useState<string | null>(null);
  const [requestDraftName, setRequestDraftName] = useState('');
  const isCancellingRequestRename = useRef(false);
  const {
    deleteRequest,
    duplicateRequest,
    moveCollection,
    moveRequest,
    renameRequest,
    refresh,
    selectCollection,
    selectRequest,
  } = useCollections();
  const requests = requestsByCollectionId[collection.id] ?? [];
  const isActive = collection.id === activeCollectionId;
  const orderedRequests = [...requests].sort(compareRequests);
  const visibleRequests = searchTerm
    ? orderedRequests.filter((request) => requestMatchesSearch(request, searchTerm))
    : orderedRequests;
  const shouldShowRequests = isActive || (searchTerm.length > 0 && visibleRequests.length > 0);
  const orderedChildren = [...children].sort(compareCollectionItems);

  function startRenaming() {
    isCancellingRename.current = false;
    setDraftName(collection.name);
    setIsRenaming(true);
  }

  async function saveCollectionName() {
    if (isCancellingRename.current) {
      isCancellingRename.current = false;
      return;
    }
    const name = draftName.trim();
    setIsRenaming(false);
    if (!name || name === collection.name) {
      setDraftName(collection.name);
      return;
    }
    await api.updateCollection(collection.id, name);
    await refresh();
  }

  function startRenamingRequest(request: Request) {
    isCancellingRequestRename.current = false;
    setRequestDraftName(request.name);
    setRenamingRequestId(request.id);
  }

  async function saveRequestName(request: Request) {
    if (isCancellingRequestRename.current) {
      isCancellingRequestRename.current = false;
      return;
    }
    const name = requestDraftName.trim();
    setRenamingRequestId(null);
    if (!name || name === request.name) {
      setRequestDraftName(request.name);
      return;
    }
    await renameRequest(request, name);
  }

  async function removeCollection() {
    if (!window.confirm(`Delete collection "${collection.name}" and its saved requests?`)) return;
    await api.deleteCollection(collection.id);
    await refresh();
  }

  async function createChildCollection() {
    const child = await api.createCollection('New folder', collection.id);
    await refresh();
    await selectCollection(child.id);
  }

  async function exportCollection() {
    const subtreeCollections = flattenChildCollections(item);
    const collectionIds = [collection.id, ...subtreeCollections.map((child) => child.id)];
    const latestRequests = (
      await Promise.all(collectionIds.map((collectionId) => api.getRequests(collectionId)))
    ).flat();
    downloadTextFile(
      collectionExportFileName(collection),
      buildCollectionExport(collection, latestRequests, subtreeCollections),
    );
  }

  return (
    <div className="collection-node-group">
      <div className={isActive ? 'collection-node active' : 'collection-node'}>
        {isRenaming ? (
          <div className="collection-node-main collection-node-editing">
            <Folder size={14} />
            <input
              aria-label="Collection name"
              autoFocus
              onBlur={() => {
                saveCollectionName().catch(() => undefined);
              }}
              onChange={(event) => setDraftName(event.target.value)}
              onFocus={(event) => event.currentTarget.select()}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.currentTarget.blur();
                }
                if (event.key === 'Escape') {
                  isCancellingRename.current = true;
                  setDraftName(collection.name);
                  setIsRenaming(false);
                }
              }}
              value={draftName}
            />
          </div>
        ) : (
          <button
            className="collection-node-main"
            onClick={() => selectCollection(collection.id)}
            onDoubleClick={startRenaming}
            type="button"
          >
            <Folder size={14} />
            <span>{collection.name}</span>
          </button>
        )}
        <div className="collection-node-actions">
          <Button
            aria-label="Create child folder"
            icon={<FolderPlus size={13} />}
            onClick={createChildCollection}
            type="button"
          />
          <Button
            aria-label="Move collection up"
            disabled={collectionIndex === 0}
            icon={<MoveUp size={13} />}
            onClick={() => moveCollection(collection.id, 'up')}
            type="button"
          />
          <Button
            aria-label="Move collection down"
            disabled={collectionIndex === siblingItems.length - 1}
            icon={<MoveDown size={13} />}
            onClick={() => moveCollection(collection.id, 'down')}
            type="button"
          />
          <Button
            aria-label="Export collection"
            icon={<Download size={13} />}
            onClick={exportCollection}
            type="button"
          />
          <Button
            aria-label="Delete collection"
            icon={<Trash2 size={13} />}
            onClick={removeCollection}
            type="button"
          />
        </div>
      </div>
      {shouldShowRequests ? (
        <div className="collection-request-list">
          {visibleRequests.map((request, index) => (
            <div
              className={request.id === activeRequestId ? 'collection-request active' : 'collection-request'}
              key={request.id}
            >
              {renamingRequestId === request.id ? (
                <div className="collection-request-editing">
                  <FileText size={13} />
                  <input
                    aria-label="Request name"
                    autoFocus
                    onBlur={() => {
                      saveRequestName(request).catch(() => undefined);
                    }}
                    onChange={(event) => setRequestDraftName(event.target.value)}
                    onFocus={(event) => event.currentTarget.select()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.currentTarget.blur();
                      }
                      if (event.key === 'Escape') {
                        isCancellingRequestRename.current = true;
                        setRequestDraftName(request.name);
                        setRenamingRequestId(null);
                      }
                    }}
                    value={requestDraftName}
                  />
                </div>
              ) : (
                <button
                  onClick={() => selectRequest(request)}
                  onDoubleClick={() => startRenamingRequest(request)}
                  type="button"
                >
                  <FileText size={13} />
                  <span>{request.name}</span>
                </button>
              )}
              <div className="collection-request-actions">
                <Button
                  aria-label="Move request up"
                  disabled={searchTerm.length > 0 || index === 0}
                  icon={<MoveUp size={12} />}
                  onClick={() => moveRequest(orderedRequests, request, 'up')}
                  type="button"
                />
                <Button
                  aria-label="Move request down"
                  disabled={searchTerm.length > 0 || index === visibleRequests.length - 1}
                  icon={<MoveDown size={12} />}
                  onClick={() => moveRequest(orderedRequests, request, 'down')}
                  type="button"
                />
                <Button
                  aria-label="Duplicate request"
                  icon={<Copy size={12} />}
                  onClick={() => duplicateRequest(request)}
                  type="button"
                />
                <Button
                  aria-label="Delete request"
                  icon={<Trash2 size={12} />}
                  onClick={() => {
                    if (window.confirm(`Delete request "${request.name}"?`)) {
                      deleteRequest(request).catch(() => undefined);
                    }
                  }}
                  type="button"
                />
              </div>
            </div>
          ))}
          {!searchTerm && requests.length === 0 ? (
            <span className="collection-empty">No saved requests</span>
          ) : null}
        </div>
      ) : null}
      {orderedChildren.length > 0 ? (
        <div className="collection-child-list">
          {orderedChildren.map((child, index) => (
            <CollectionNode
              activeCollectionId={activeCollectionId}
              activeRequestId={activeRequestId}
              collectionIndex={index}
              item={child}
              key={child.collection.id}
              requestsByCollectionId={requestsByCollectionId}
              searchTerm={searchTerm}
              siblingItems={orderedChildren}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function compareCollectionItems(first: CollectionItem, second: CollectionItem): number {
  if (first.collection.sort_order !== second.collection.sort_order) {
    return first.collection.sort_order - second.collection.sort_order;
  }
  return first.collection.name.localeCompare(second.collection.name);
}

function compareRequests(first: Request, second: Request): number {
  if (first.sort_order !== second.sort_order) return first.sort_order - second.sort_order;
  return first.name.localeCompare(second.name);
}

function requestMatchesSearch(request: Request, term: string): boolean {
  return (
    request.name.toLowerCase().includes(term) ||
    request.url.toLowerCase().includes(term) ||
    request.method.toLowerCase().includes(term)
  );
}

function flattenChildCollections(item: CollectionItem): Collection[] {
  return item.children.flatMap((child) => [child.collection, ...flattenChildCollections(child)]);
}
