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
  const addTab = useTabStore((state) => state.addTab);
  const setActiveTabId = useTabStore((state) => state.setActiveTabId);
  const updateTabDraft = useTabStore((state) => state.updateTabDraft);
  const activeRequestName = useRequestStore((state) => state.activeRequestName);
  const currentDraft = useRequestStore((state) => state.currentDraft);
  const loadDraft = useRequestStore((state) => state.loadDraft);
  const newRequest = useRequestStore((state) => state.newRequest);
  const setActiveCollectionId = useCollectionStore((state) => state.setActiveCollectionId);
  const setActiveRequestId = useCollectionStore((state) => state.setActiveRequestId);
  const setResponse = useResponseStore((state) => state.setResponse);
  const loadTabResponse = useResponseStore((state) => state.loadTabResponse);
  const setTabResponse = useResponseStore((state) => state.setTabResponse);

  function startNewRequest() {
    updateTabDraft(activeTabId, currentDraft());
    const tab = addTab();
    setActiveCollectionId(null);
    setActiveRequestId(null);
    setTabResponse(tab.id, null);
    setResponse(null);
    newRequest();
  }

  function selectTab(tabId: string) {
    if (tabId === activeTabId) return;
    const nextTab = tabs.find((tab) => tab.id === tabId);
    if (!nextTab) return;
    updateTabDraft(activeTabId, currentDraft());
    loadDraft(nextTab.draft);
    setActiveTabId(tabId);
    setActiveCollectionId(null);
    setActiveRequestId(null);
    loadTabResponse(tabId);
  }

  return (
    <div className="tabbar">
      {tabs.map((tab) => (
        <button
          className={tab.id === activeTabId ? 'tabbar-tab active' : 'tabbar-tab'}
          key={tab.id}
          onClick={() => selectTab(tab.id)}
          type="button"
        >
          {tab.id === activeTabId ? activeRequestName : tab.title}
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
