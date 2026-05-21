import { Copy, Download, FileText, Folder, FolderPlus, MoveDown, MoveUp, Trash2 } from 'lucide-react';
import { useCollections } from '../../../hooks/useCollections';
import { buildCollectionExport, collectionExportFileName, downloadTextFile } from '../../../lib/export';
import { api } from '../../../lib/tauri';
import type { CollectionItem } from '../../../types/collection';
import type { Request } from '../../../types/request';
import { Button } from '../../ui/Button';
import './CollectionNode.css';

interface CollectionNodeProps {
  item: CollectionItem;
  requestsByCollectionId: Record<string, Request[]>;
  activeCollectionId: string | null;
  activeRequestId: string | null;
}

export function CollectionNode({
  item,
  requestsByCollectionId,
  activeCollectionId,
  activeRequestId,
}: CollectionNodeProps) {
  const { duplicateRequest, moveRequest, refresh, selectCollection, selectRequest, deleteRequest } =
    useCollections();
  const { collection, children } = item;
  const requests = requestsByCollectionId[collection.id] ?? [];
  const isActive = collection.id === activeCollectionId;
  const orderedRequests = [...requests].sort(compareRequests);

  async function renameCollection() {
    const name = window.prompt('Collection name', collection.name);
    if (!name) return;
    await api.updateCollection(collection.id, name);
    await refresh();
  }

  async function removeCollection() {
    if (!window.confirm(`Delete ${collection.name}?`)) return;
    await api.deleteCollection(collection.id);
    await refresh();
  }

  async function createChildCollection() {
    const child = await api.createCollection('New folder', collection.id);
    await refresh();
    await selectCollection(child.id);
  }

  async function exportCollection() {
    const latestRequests = await api.getRequests(collection.id);
    downloadTextFile(
      collectionExportFileName(collection),
      buildCollectionExport(collection, latestRequests),
    );
  }

  return (
    <div className="collection-node-group">
      <div className={isActive ? 'collection-node active' : 'collection-node'}>
        <button
          className="collection-node-main"
          onClick={() => selectCollection(collection.id)}
          onDoubleClick={renameCollection}
          type="button"
        >
          <Folder size={14} />
          <span>{collection.name}</span>
        </button>
        <Button
          aria-label="Create child folder"
          icon={<FolderPlus size={13} />}
          onClick={createChildCollection}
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
      {isActive ? (
        <div className="collection-request-list">
          {orderedRequests.map((request, index) => (
            <div
              className={request.id === activeRequestId ? 'collection-request active' : 'collection-request'}
              key={request.id}
            >
              <button onClick={() => selectRequest(request)} type="button">
                <FileText size={13} />
                <span>{request.name}</span>
              </button>
              <div className="collection-request-actions">
                <Button
                  aria-label="Move request up"
                  disabled={index === 0}
                  icon={<MoveUp size={12} />}
                  onClick={() => moveRequest(orderedRequests, request, 'up')}
                  type="button"
                />
                <Button
                  aria-label="Move request down"
                  disabled={index === orderedRequests.length - 1}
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
                  onClick={() => deleteRequest(request)}
                  type="button"
                />
              </div>
            </div>
          ))}
          {requests.length === 0 ? <span className="collection-empty">No saved requests</span> : null}
        </div>
      ) : null}
      {children.length > 0 ? (
        <div className="collection-child-list">
          {children.map((child) => (
            <CollectionNode
              activeCollectionId={activeCollectionId}
              activeRequestId={activeRequestId}
              item={child}
              key={child.collection.id}
              requestsByCollectionId={requestsByCollectionId}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function compareRequests(first: Request, second: Request): number {
  if (first.sort_order !== second.sort_order) return first.sort_order - second.sort_order;
  return first.name.localeCompare(second.name);
}
