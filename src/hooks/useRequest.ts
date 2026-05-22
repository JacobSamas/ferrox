import { useRef, useState } from 'react';
import { buildExecutableRequest } from '../lib/request';
import { api } from '../lib/tauri';
import { validateRequest } from '../lib/validate';
import { useCollectionStore } from '../store/collectionStore';
import { useEnvironmentStore } from '../store/environmentStore';
import { useRequestStore } from '../store/requestStore';
import { useResponseStore } from '../store/responseStore';
import { useTabStore } from '../store/tabStore';

export function useRequest() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);
  const request = useRequestStore((state) => state.activeRequest);
  const queryParams = useRequestStore((state) => state.queryParams);
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const activeRequestId = useCollectionStore((state) => state.activeRequestId);
  const activeTabId = useTabStore((state) => state.activeTabId);
  const setResponse = useResponseStore((state) => state.setResponse);
  const setTabResponse = useResponseStore((state) => state.setTabResponse);

  async function execute() {
    if (loadingRef.current) return;
    const activeEnvironment = environments.find((environment) => environment.id === activeEnvironmentId);
    const executableRequest = buildExecutableRequest(
      request,
      queryParams,
      activeEnvironment?.variables ?? [],
    );
    const validationError = validateRequest(executableRequest);
    if (validationError) {
      setError(validationError);
      setResponse(null);
      setTabResponse(activeTabId, null);
      return;
    }

    loadingRef.current = true;
    setIsLoading(true);
    setError(null);
    setResponse(null);
    setTabResponse(activeTabId, null);
    try {
      const response = await api.executeRequest(executableRequest, activeEnvironmentId, activeRequestId);
      setTabResponse(activeTabId, response);
      if (useTabStore.getState().activeTabId === activeTabId) {
        setResponse(response);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      window.dispatchEvent(new Event('ferrox:history-updated'));
      loadingRef.current = false;
      setIsLoading(false);
    }
  }

  return { execute, isLoading, error };
}
