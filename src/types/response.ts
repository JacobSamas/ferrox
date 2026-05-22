import type { KeyValue } from './common';

export interface FeroxResponse {
  status: number;
  status_text: string;
  headers: KeyValue[];
  body: string;
  body_encoding: 'text' | 'base64';
  body_size_bytes: number;
  duration_ms: number;
  is_json: boolean;
}
