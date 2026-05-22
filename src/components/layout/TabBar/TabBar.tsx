import { Plus } from 'lucide-react';
import { useCollectionStore } from '../../../store/collectionStore';
import { useRequestStore } from '../../../store/requestStore';
import { useResponseStore } from '../../../store/responseStore';
import { useTabStore } from '../../../store/tabStore';
import { Button } from '../../ui/Button';
import './TabBar.css';

export function TabBar() {
  const tabs = useTabStore((state) => state.tabs);
  const activeTabId = useTabStore((state) => state.activeTabId);
  const setActiveTabId = useTabStore((state) => state.setActiveTabId);
  const newRequest = useRequestStore((state) => state.newRequest);
  const setActiveCollectionId = useCollectionStore((state) => state.setActiveCollectionId);
  const setActiveRequestId = useCollectionStore((state) => state.setActiveRequestId);
  const setResponse = useResponseStore((state) => state.setResponse);

  function startNewRequest() {
    setActiveTabId('scratch');
    setActiveCollectionId(null);
    setActiveRequestId(null);
    setResponse(null);
    newRequest();
  }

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
      <Button
        icon={<Plus size={14} />}
        title="New request"
        aria-label="New request"
        onClick={startNewRequest}
        type="button"
      />
    </div>
  );
}
