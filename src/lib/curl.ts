import { encodeFormBody, parseFormBody } from './formBody';
import type { FeroxRequest } from '../types/request';
import type { KeyValue } from '../types/common';

export function buildCurlCommand(request: FeroxRequest): string {
  const { url, headers } = applyAuth(request);
  const lines = ['curl', `--request ${shellQuote(request.method)}`, shellQuote(url)];

  for (const header of headers.filter((item) => item.enabled && item.key.trim())) {
    lines.push(`--header ${shellQuote(`${header.key.trim()}: ${header.value}`)}`);
  }

  const body = requestBody(request);
  if (body !== null) {
    if (request.body_type === 'multipart') {
      for (const field of parseBodyFields(request.body)) {
        lines.push(`--form ${shellQuote(`${field.key.trim()}=${field.value}`)}`);
      }
    } else {
      lines.push(`--data-raw ${shellQuote(body)}`);
    }
  }

  return lines.map((line, index) => (index === 0 ? line : `  ${line}`)).join(' \\\n');
}

function applyAuth(request: FeroxRequest): { url: string; headers: KeyValue[] } {
  const headers = [...request.headers];
  let url = request.url;

  if (request.auth_type === 'bearer' || request.auth_type === 'oauth2') {
    const token = stringField(request.auth_config, 'token');
    if (token) headers.push(header('Authorization', `Bearer ${token}`));
  }

  if (request.auth_type === 'basic') {
    const username = stringField(request.auth_config, 'username');
    const password = stringField(request.auth_config, 'password');
    if (username || password) {
      headers.push(header('Authorization', `Basic ${btoa(`${username}:${password}`)}`));
    }
  }

  if (request.auth_type === 'apikey') {
    const key = stringField(request.auth_config, 'key');
    const value = stringField(request.auth_config, 'value');
    const placement = stringField(request.auth_config, 'in') || 'header';
    if (key && placement === 'query') {
      url = appendQueryParam(url, key, value);
    } else if (key) {
      headers.push(header(key, value));
    }
  }

  return { url, headers };
}

function requestBody(request: FeroxRequest): string | null {
  if (request.body_type === 'none' || request.body_type === 'binary') return null;
  if (request.body_type === 'form') return encodeFormBody(request.body);
  if (request.body_type === 'multipart') return parseBodyFields(request.body).length > 0 ? '' : null;
  return request.body ?? '';
}

function parseBodyFields(body: string | null): KeyValue[] {
  return parseFormBody(body).filter((field) => field.enabled && field.key.trim());
}

function appendQueryParam(url: string, key: string, value: string): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.append(key, value);
    return parsed.toString();
  } catch {
    return url;
  }
}

function header(key: string, value: string): KeyValue {
  return {
    key,
    value,
    enabled: true,
    description: null,
  };
}

function stringField(config: Record<string, unknown>, field: string): string {
  const value = config[field];
  return typeof value === 'string' ? value : '';
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}
