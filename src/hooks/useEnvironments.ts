import { useCallback } from 'react';
import { api } from '../lib/tauri';
import { useEnvironmentStore } from '../store/environmentStore';
import type { EnvVariable } from '../types/environment';

export function useEnvironments() {
  const setEnvironments = useEnvironmentStore((state) => state.setEnvironments);
  const setActiveEnvironmentId = useEnvironmentStore((state) => state.setActiveEnvironmentId);
  const refresh = useCallback(async () => {
    setEnvironments(await api.getEnvironments());
  }, [setEnvironments]);

  const create = useCallback(
    async (name: string) => {
      const environment = await api.createEnvironment(name);
      await refresh();
      return environment;
    },
    [refresh],
  );

  const activate = useCallback(
    async (id: string | null) => {
      await api.setActiveEnvironment(id);
      setActiveEnvironmentId(id);
      await refresh();
    },
    [refresh, setActiveEnvironmentId],
  );

  const upsertVariable = useCallback(
    async (envId: string, variable: EnvVariable) => {
      const saved = await api.upsertEnvVariable(envId, variable);
      await refresh();
      return saved;
    },
    [refresh],
  );

  const rename = useCallback(
    async (id: string, name: string) => {
      await api.updateEnvironment(id, name);
      await refresh();
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      await api.deleteEnvironment(id);
      setActiveEnvironmentId(null);
      await refresh();
    },
    [refresh, setActiveEnvironmentId],
  );

  const deleteVariable = useCallback(
    async (id: string) => {
      await api.deleteEnvVariable(id);
      await refresh();
    },
    [refresh],
  );

  return { refresh, create, activate, rename, remove, upsertVariable, deleteVariable };
}
