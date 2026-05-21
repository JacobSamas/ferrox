import { Folder } from 'lucide-react';
import type { Collection } from '../../../types/collection';
import './CollectionNode.css';

interface CollectionNodeProps {
  collection: Collection;
}

export function CollectionNode({ collection }: CollectionNodeProps) {
  return (
    <button className="collection-node" type="button">
      <Folder size={14} />
      <span>{collection.name}</span>
    </button>
  );
}
