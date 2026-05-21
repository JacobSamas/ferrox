import { useCallback } from 'react';
import { api } from '../lib/tauri';
import { useEnvironmentStore } from '../store/environmentStore';

export function useEnvironments() {
  const setEnvironments = useEnvironmentStore((state) => state.setEnvironments);
  const refresh = useCallback(async () => {
    setEnvironments(await api.getEnvironments());
  }, [setEnvironments]);

  return { refresh };
}
