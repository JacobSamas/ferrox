import { CollectionTree } from '../../features/CollectionTree/CollectionTree';
import './Sidebar.css';

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">Collections</div>
      <CollectionTree />
    </aside>
  );
}
