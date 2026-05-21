import { FolderPlus } from 'lucide-react';
import { useEffect } from 'react';
import { useCollections } from '../../../hooks/useCollections';
import { api } from '../../../lib/tauri';
import { useCollectionStore } from '../../../store/collectionStore';
import { Button } from '../../ui/Button';
import { CollectionNode } from './CollectionNode';
import './CollectionTree.css';

export function CollectionTree() {
  const collections = useCollectionStore((state) => state.collections);
  const { refresh } = useCollections();

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  async function createCollection() {
    await api.createCollection('New collection');
    await refresh();
  }

  return (
    <div className="collection-tree">
      <Button icon={<FolderPlus size={14} />} onClick={createCollection} type="button">
        New
      </Button>
      <div className="collection-tree-list">
        {collections.map((collection) => (
          <CollectionNode collection={collection} key={collection.id} />
        ))}
      </div>
    </div>
  );
}
