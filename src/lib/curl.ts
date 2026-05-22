import { encodeFormBody, formFieldFileName, isFormFileField, parseFormBody } from './formBody';
import type { FeroxRequest } from '../types/request';
import type { KeyValue } from '../types/common';

const DATA_FLAGS = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-urlencode']);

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
        const value = isFormFileField(field)
          ? `@${formFieldFileName(field) ?? 'upload'}`
          : field.value;
        lines.push(`--form ${shellQuote(`${field.key.trim()}=${value}`)}`);
      }
    } else {
      lines.push(`--data-raw ${shellQuote(body)}`);
    }
  }

  return lines.map((line, index) => (index === 0 ? line : `  ${line}`)).join(' \\\n');
}

export function parseCurlCommand(command: string): FeroxRequest {
  const tokens = tokenizeShell(command);
  if (tokens.length === 0 || tokens[0] !== 'curl') {
    throw new Error('cURL command must start with curl');
  }

  let method = '';
  let url = '';
  const headers: KeyValue[] = [];
  const dataParts: string[] = [];
  const formFields: KeyValue[] = [];
  let authConfig: FeroxRequest['auth_config'] = {};
  let authType: FeroxRequest['auth_type'] = 'none';

  for (let index = 1; index < tokens.length; index += 1) {
    const token = tokens[index] ?? '';
    const inline = splitInlineFlag(token);

    if (inline) {
      tokens.splice(index, 1, inline.flag, inline.value);
      index -= 1;
      continue;
    }

    if (token === '-X' || token === '--request') {
      method = (tokens[index + 1] ?? '').toUpperCase();
      index += 1;
      continue;
    }

    if (token === '--url') {
      url = tokens[index + 1] ?? '';
      index += 1;
      continue;
    }

    if (token === '-I' || token === '--head') {
      method = 'HEAD';
      continue;
    }

    if (token === '-H' || token === '--header') {
      const header = parseHeader(tokens[index + 1] ?? '');
      if (header) headers.push(header);
      index += 1;
      continue;
    }

    if (DATA_FLAGS.has(token)) {
      dataParts.push(tokens[index + 1] ?? '');
      index += 1;
      continue;
    }

    if (token === '-F' || token === '--form') {
      const field = parseFormPart(tokens[index + 1] ?? '');
      if (field) formFields.push(field);
      index += 1;
      continue;
    }

    if (token === '-u' || token === '--user') {
      const [username = '', password = ''] = (tokens[index + 1] ?? '').split(':');
      authType = 'basic';
      authConfig = { username, password };
      index += 1;
      continue;
    }

    if (!token.startsWith('-')) {
      url = token;
    }
  }

  if (!url) {
    throw new Error('cURL command is missing a URL');
  }

  const body = dataParts.join('&');
  const bodyType = formFields.length > 0 ? 'multipart' : inferCurlBodyType(headers, body);
  return {
    method: normalizeMethod(method || (body || formFields.length > 0 ? 'POST' : 'GET')),
    url,
    headers,
    body_type: bodyType,
    body: formFields.length > 0 ? JSON.stringify(formFields) : body || null,
    auth_type: authType,
    auth_config: authConfig,
  };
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

function tokenizeShell(command: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let escaped = false;

  for (const char of command.replace(/\\\r?\n/g, ' ')) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }

    if (char === '\\' && quote !== "'") {
      escaped = true;
      continue;
    }

    if ((char === '"' || char === "'") && quote === null) {
      quote = char;
      continue;
    }

    if (char === quote) {
      quote = null;
      continue;
    }

    if (/\s/.test(char) && quote === null) {
      if (current) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += char;
  }

  if (quote) throw new Error('cURL command has an unterminated quote');
  if (escaped) current += '\\';
  if (current) tokens.push(current);
  return tokens;
}

function splitInlineFlag(token: string): { flag: string; value: string } | null {
  if (token.startsWith('--') && token.includes('=')) {
    const [flag = '', ...value] = token.split('=');
    return { flag, value: value.join('=') };
  }

  if (token.length > 2 && ['-X', '-H', '-d', '-F', '-u'].includes(token.slice(0, 2))) {
    return { flag: token.slice(0, 2), value: token.slice(2) };
  }

  return null;
}

function parseHeader(value: string): KeyValue | null {
  const separatorIndex = value.indexOf(':');
  if (separatorIndex === -1) return null;
  return {
    key: value.slice(0, separatorIndex).trim(),
    value: value.slice(separatorIndex + 1).trim(),
    enabled: true,
    description: null,
  };
}

function parseFormPart(value: string): KeyValue | null {
  const separatorIndex = value.indexOf('=');
  if (separatorIndex === -1) return null;
  return {
    key: value.slice(0, separatorIndex).trim(),
    value: value.slice(separatorIndex + 1),
    enabled: true,
    description: null,
  };
}

function inferCurlBodyType(headers: KeyValue[], body: string): FeroxRequest['body_type'] {
  if (!body) return 'none';
  const contentType = headers
    .find((header) => header.key.toLowerCase() === 'content-type')
    ?.value.toLowerCase();
  if (contentType?.includes('application/json') || looksJson(body)) return 'json';
  if (contentType?.includes('application/x-www-form-urlencoded')) return 'form';
  return 'raw';
}

function looksJson(value: string): boolean {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

function normalizeMethod(value: string): FeroxRequest['method'] {
  const normalized = value.toUpperCase();
  if (
    normalized === 'GET' ||
    normalized === 'POST' ||
    normalized === 'PUT' ||
    normalized === 'PATCH' ||
    normalized === 'DELETE' ||
    normalized === 'HEAD' ||
    normalized === 'OPTIONS'
  ) {
    return normalized;
  }
  return 'GET';
}
