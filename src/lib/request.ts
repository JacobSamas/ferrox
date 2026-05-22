import { interpolate, referencedVariables } from './interpolate';
import { encodeFormBody, isFormFileField, parseFormBody, serializeFormBody } from './formBody';
import type { EnvVariable } from '../types/environment';
import type { FeroxRequest } from '../types/request';
import type { KeyValue } from '../types/common';

export function buildExecutableRequest(
  request: FeroxRequest,
  queryParams: KeyValue[],
  variables: EnvVariable[],
): FeroxRequest {
  const url = applyQueryParams(interpolate(request.url, variables), queryParams, variables);
  return {
    ...request,
    url,
    headers: request.headers.map((header) => ({
      ...header,
      key: interpolate(header.key, variables),
      value: interpolate(header.value, variables),
    })),
    body: buildBody(request, variables),
    auth_config: interpolateAuthConfig(request.auth_config, variables),
  };
}

function applyQueryParams(url: string, queryParams: KeyValue[], variables: EnvVariable[]): string {
  if (!url.trim()) return url;

  try {
    const parsed = new URL(url);
    for (const param of queryParams) {
      if (!param.enabled || !param.key.trim()) continue;
      parsed.searchParams.set(interpolate(param.key.trim(), variables), interpolate(param.value, variables));
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

function buildBody(request: FeroxRequest, variables: EnvVariable[]): string | null {
  if (!request.body) return request.body;
  if (request.body_type === 'binary') return request.body;
  if (request.body_type !== 'form' && request.body_type !== 'multipart') {
    return interpolate(request.body, variables);
  }

  const fields = parseFormBody(request.body).map((field) => ({
    ...field,
    key: interpolate(field.key, variables),
    value: isFormFileField(field) ? field.value : interpolate(field.value, variables),
  }));
  return serializeFormBody(fields);
}

export function buildEncodedFormBody(body: string | null): string {
  return encodeFormBody(body);
}

export function unresolvedRequestVariables(
  request: FeroxRequest,
  queryParams: KeyValue[],
  variables: EnvVariable[],
): string[] {
  const enabled = new Set(
    variables.filter((variable) => variable.is_enabled).map((variable) => variable.key),
  );
  return [...requestVariableReferences(request, queryParams)]
    .filter((key) => !enabled.has(key))
    .sort((first, second) => first.localeCompare(second));
}

function interpolateAuthConfig(
  value: Record<string, unknown>,
  variables: EnvVariable[],
): Record<string, unknown> {
  const interpolated: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    interpolated[key] = interpolateUnknown(item, variables);
  }
  return interpolated;
}

function requestVariableReferences(request: FeroxRequest, queryParams: KeyValue[]): Set<string> {
  const keys = new Set<string>();
  collectStringReferences(request.url, keys);
  for (const param of queryParams) {
    if (!param.enabled) continue;
    collectStringReferences(param.key, keys);
    collectStringReferences(param.value, keys);
  }
  for (const header of request.headers) {
    if (!header.enabled) continue;
    collectStringReferences(header.key, keys);
    collectStringReferences(header.value, keys);
  }
  collectBodyReferences(request, keys);
  collectUnknownReferences(request.auth_config, keys);
  return keys;
}

function collectBodyReferences(request: FeroxRequest, keys: Set<string>) {
  if (!request.body || request.body_type === 'binary') return;
  if (request.body_type !== 'form' && request.body_type !== 'multipart') {
    collectStringReferences(request.body, keys);
    return;
  }
  for (const field of parseFormBody(request.body)) {
    if (!field.enabled) continue;
    collectStringReferences(field.key, keys);
    if (!isFormFileField(field)) {
      collectStringReferences(field.value, keys);
    }
  }
}

function collectUnknownReferences(value: unknown, keys: Set<string>) {
  if (typeof value === 'string') {
    collectStringReferences(value, keys);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectUnknownReferences(item, keys);
    }
    return;
  }
  if (isRecord(value)) {
    for (const item of Object.values(value)) {
      collectUnknownReferences(item, keys);
    }
  }
}

function collectStringReferences(value: string, keys: Set<string>) {
  for (const key of referencedVariables(value)) {
    keys.add(key);
  }
}

function interpolateUnknown(value: unknown, variables: EnvVariable[]): unknown {
  if (typeof value === 'string') return interpolate(value, variables);
  if (Array.isArray(value)) return value.map((item) => interpolateUnknown(item, variables));
  if (isRecord(value)) {
    const interpolated: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      interpolated[key] = interpolateUnknown(item, variables);
    }
    return interpolated;
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
