import { invoke } from '@tauri-apps/api/core';
import type { Collection } from '../types/collection';
import type { Environment, EnvVariable } from '../types/environment';
import type { FeroxRequest, Request } from '../types/request';
import type { FeroxResponse } from '../types/response';

export interface HistoryEntry {
  id: string;
  request_id: string | null;
  method: string;
  url: string;
  status: number | null;
  duration_ms: number | null;
  request_snapshot: unknown;
  response_snapshot: unknown | null;
  executed_at: number;
}

export const api = {
  executeRequest: (
    request: FeroxRequest,
    envId: string | null = null,
    requestId: string | null = null,
  ) => invoke<FeroxResponse>('execute_request', { request, envId, requestId }),
  getCollections: () => invoke<Collection[]>('get_collections'),
  createCollection: (name: string, parentId: string | null = null) =>
    invoke<Collection>('create_collection', { name, parentId }),
  updateCollection: (id: string, name: string) =>
    invoke<Collection>('update_collection', { id, name }),
  moveCollection: (id: string, direction: 'up' | 'down') =>
    invoke<Collection[]>('move_collection', { id, direction }),
  deleteCollection: (id: string) => invoke<void>('delete_collection', { id }),
  getRequests: (collectionId: string) => invoke<Request[]>('get_requests', { collectionId }),
  saveRequest: (request: Request) => invoke<Request>('save_request', { request }),
  deleteRequest: (id: string) => invoke<void>('delete_request', { id }),
  getEnvironments: () => invoke<Environment[]>('get_environments'),
  createEnvironment: (name: string) => invoke<Environment>('create_environment', { name }),
  updateEnvironment: (id: string, name: string) =>
    invoke<void>('update_environment', { id, name }),
  deleteEnvironment: (id: string) => invoke<void>('delete_environment', { id }),
  setActiveEnvironment: (id: string | null) => invoke<void>('set_active_environment', { id }),
  upsertEnvVariable: (envId: string, variable: EnvVariable) =>
    invoke<EnvVariable>('upsert_env_variable', { envId, variable }),
  deleteEnvVariable: (id: string) => invoke<void>('delete_env_variable', { id }),
  getHistory: (limit: number | null = null) => invoke<HistoryEntry[]>('get_history', { limit }),
  clearHistory: () => invoke<void>('clear_history'),
  deleteHistoryEntry: (id: string) => invoke<void>('delete_history_entry', { id }),
  pruneHistory: (retentionDays: number) => invoke<void>('prune_history', { retentionDays }),
};
