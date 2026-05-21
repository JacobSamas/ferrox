import { Plus } from 'lucide-react';
import { useTabStore } from '../../../store/tabStore';
import { Button } from '../../ui/Button';
import './TabBar.css';

export function TabBar() {
  const tabs = useTabStore((state) => state.tabs);
  const activeTabId = useTabStore((state) => state.activeTabId);
  const setActiveTabId = useTabStore((state) => state.setActiveTabId);

  return (
    <div className="tabbar">
      {tabs.map((tab) => (
        <button
          className={tab.id === activeTabId ? 'tabbar-tab active' : 'tabbar-tab'}
          key={tab.id}
          onClick={() => setActiveTabId(tab.id)}
          type="button"
        >
          {tab.title}
        </button>
      ))}
      <Button icon={<Plus size={14} />} title="New request" aria-label="New request" />
    </div>
  );
}
