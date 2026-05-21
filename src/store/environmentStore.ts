import { create } from 'zustand';
import type { Environment } from '../types/environment';

interface EnvironmentState {
  environments: Environment[];
  activeEnvironmentId: string | null;
  setEnvironments: (environments: Environment[]) => void;
  setActiveEnvironmentId: (id: string | null) => void;
}

export const useEnvironmentStore = create<EnvironmentState>((set) => ({
  environments: [],
  activeEnvironmentId: null,
  setEnvironments: (environments) =>
    set((state) => ({
      environments,
      activeEnvironmentId:
        environments.find((environment) => environment.id === state.activeEnvironmentId)?.id ??
        environments.find((environment) => environment.is_active)?.id ??
        state.activeEnvironmentId,
    })),
  setActiveEnvironmentId: (id) => set({ activeEnvironmentId: id }),
}));
