import { CollectionTree } from '../../features/CollectionTree/CollectionTree';
import { HistoryPanel } from '../../features/HistoryPanel/HistoryPanel';
import './Sidebar.css';

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">Collections</div>
      <CollectionTree />
      <HistoryPanel />
    </aside>
  );
}
