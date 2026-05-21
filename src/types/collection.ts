export interface Collection {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  sort_order: number;
  created_at: number;
  updated_at: number;
}

export type Folder = Collection;

export interface CollectionItem {
  collection: Collection;
  children: CollectionItem[];
}
