import { interpolate } from './interpolate';
import { encodeFormBody, parseFormBody, serializeFormBody } from './formBody';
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
  if (request.body_type !== 'form') return interpolate(request.body, variables);

  const fields = parseFormBody(request.body).map((field) => ({
    ...field,
    key: interpolate(field.key, variables),
    value: interpolate(field.value, variables),
  }));
  return serializeFormBody(fields);
}

export function buildEncodedFormBody(body: string | null): string {
  return encodeFormBody(body);
}
