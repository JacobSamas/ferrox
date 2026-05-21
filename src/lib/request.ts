import { interpolate } from './interpolate';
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
    body: request.body ? interpolate(request.body, variables) : request.body,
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
