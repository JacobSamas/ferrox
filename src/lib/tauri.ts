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
  executeRequest: (request: FeroxRequest, envId: string | null = null) =>
    invoke<FeroxResponse>('execute_request', { request, envId }),
  getCollections: () => invoke<Collection[]>('get_collections'),
  createCollection: (name: string, parentId: string | null = null) =>
    invoke<Collection>('create_collection', { name, parentId }),
  updateCollection: (id: string, name: string) =>
    invoke<Collection>('update_collection', { id, name }),
  deleteCollection: (id: string) => invoke<void>('delete_collection', { id }),
  getRequests: (collectionId: string) => invoke<Request[]>('get_requests', { collectionId }),
  saveRequest: (request: Request) => invoke<Request>('save_request', { request }),
  deleteRequest: (id: string) => invoke<void>('delete_request', { id }),
  getEnvironments: () => invoke<Environment[]>('get_environments'),
  createEnvironment: (name: string) => invoke<Environment>('create_environment', { name }),
  setActiveEnvironment: (id: string | null) => invoke<void>('set_active_environment', { id }),
  upsertEnvVariable: (envId: string, variable: EnvVariable) =>
    invoke<EnvVariable>('upsert_env_variable', { envId, variable }),
  getHistory: (limit: number | null = null) => invoke<HistoryEntry[]>('get_history', { limit }),
  clearHistory: () => invoke<void>('clear_history'),
};
