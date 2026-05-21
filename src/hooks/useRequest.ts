import { useState } from 'react';
import { buildExecutableRequest } from '../lib/request';
import { api } from '../lib/tauri';
import { validateRequest } from '../lib/validate';
import { useEnvironmentStore } from '../store/environmentStore';
import { useRequestStore } from '../store/requestStore';
import { useResponseStore } from '../store/responseStore';

export function useRequest() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRequestStore((state) => state.activeRequest);
  const queryParams = useRequestStore((state) => state.queryParams);
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const setResponse = useResponseStore((state) => state.setResponse);

  async function execute() {
    const activeEnvironment = environments.find((environment) => environment.id === activeEnvironmentId);
    const executableRequest = buildExecutableRequest(
      request,
      queryParams,
      activeEnvironment?.variables ?? [],
    );
    const validationError = validateRequest(executableRequest);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await api.executeRequest(executableRequest, activeEnvironmentId);
      setResponse(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  }

  return { execute, isLoading, error };
}
