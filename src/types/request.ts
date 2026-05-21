import type { KeyValue } from './common';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
export type BodyType = 'none' | 'json' | 'form' | 'multipart' | 'raw' | 'binary';
export type AuthType = 'none' | 'bearer' | 'basic' | 'apikey' | 'oauth2';

export interface FeroxRequest {
  method: HttpMethod;
  url: string;
  headers: KeyValue[];
  body_type: BodyType;
  body: string | null;
  auth_type: AuthType;
  auth_config: Record<string, unknown>;
}

export interface Request extends FeroxRequest {
  id: string;
  collection_id: string;
  name: string;
  sort_order: number;
  created_at: number;
  updated_at: number;
}
