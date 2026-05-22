import type { KeyValue } from '../types/common';
import type { FeroxRequest, HttpMethod, BodyType, AuthType } from '../types/request';
import type { FeroxResponse } from '../types/response';

const HTTP_METHODS = new Set<HttpMethod>(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const BODY_TYPES = new Set<BodyType>(['none', 'json', 'form', 'multipart', 'raw', 'binary']);
const AUTH_TYPES = new Set<AuthType>(['none', 'bearer', 'basic', 'apikey', 'oauth2']);

export function parseHistoryRequest(snapshot: unknown): FeroxRequest | null {
  if (!isRecord(snapshot)) return null;

  const method = snapshot.method;
  const url = snapshot.url;
  const headers = parseKeyValues(snapshot.headers);
  const bodyType = snapshot.body_type;
  const body = snapshot.body;
  const authType = snapshot.auth_type;
  const authConfig = snapshot.auth_config;

  if (typeof method !== 'string' || !HTTP_METHODS.has(method as HttpMethod)) return null;
  if (typeof url !== 'string') return null;
  if (!headers) return null;
  if (typeof bodyType !== 'string' || !BODY_TYPES.has(bodyType as BodyType)) return null;
  if (body !== null && typeof body !== 'string') return null;
  if (typeof authType !== 'string' || !AUTH_TYPES.has(authType as AuthType)) return null;
  if (!isRecord(authConfig)) return null;

  return {
    method: method as HttpMethod,
    url,
    headers,
    body_type: bodyType as BodyType,
    body,
    auth_type: authType as AuthType,
    auth_config: authConfig,
  };
}

export function parseHistoryResponse(snapshot: unknown): FeroxResponse | null {
  if (!isRecord(snapshot)) return null;

  const status = snapshot.status;
  const statusText = snapshot.status_text;
  const headers = parseKeyValues(snapshot.headers);
  const body = snapshot.body;
  const bodyEncoding = snapshot.body_encoding;
  const bodySizeBytes = snapshot.body_size_bytes;
  const durationMs = snapshot.duration_ms;
  const isJson = snapshot.is_json;

  if (typeof status !== 'number') return null;
  if (typeof statusText !== 'string') return null;
  if (!headers) return null;
  if (typeof body !== 'string') return null;
  if (
    bodyEncoding !== undefined &&
    bodyEncoding !== 'text' &&
    bodyEncoding !== 'base64'
  ) {
    return null;
  }
  if (typeof bodySizeBytes !== 'number') return null;
  if (typeof durationMs !== 'number') return null;
  if (typeof isJson !== 'boolean') return null;

  return {
    status,
    status_text: statusText,
    headers,
    body,
    body_encoding: bodyEncoding ?? 'text',
    body_size_bytes: bodySizeBytes,
    duration_ms: durationMs,
    is_json: isJson,
  };
}

function parseKeyValues(value: unknown): KeyValue[] | null {
  if (!Array.isArray(value)) return null;

  const result: KeyValue[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const key = item.key;
    const fieldValue = item.value;
    const enabled = item.enabled;
    const description = item.description;

    if (typeof key !== 'string') return null;
    if (typeof fieldValue !== 'string') return null;
    if (typeof enabled !== 'boolean') return null;
    if (description !== null && typeof description !== 'string') return null;

    result.push({
      key,
      value: fieldValue,
      enabled,
      description,
    });
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
