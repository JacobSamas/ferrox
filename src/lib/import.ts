import type { AuthType, BodyType, HttpMethod } from '../types/request';
import type { KeyValue } from '../types/common';
import { serializeFormBody } from './formBody';

export interface ImportedRequest {
  name: string;
  folderPath?: string[];
  method: HttpMethod;
  url: string;
  headers: KeyValue[];
  body_type: BodyType;
  body: string | null;
  auth_type: AuthType;
  auth_config: Record<string, unknown>;
}

export interface ImportedCollection {
  name: string;
  variables: ImportedVariable[];
  requests: ImportedRequest[];
}

export interface ImportedVariable {
  key: string;
  value: string;
  enabled: boolean;
}

export interface ImportFileInput {
  name: string;
  content: string;
  relativePath?: string;
}

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export function importCollection(raw: string, fileName = 'Imported collection'): ImportedCollection {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Import file is empty');
  }

  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    if (isFerroxCollectionFile(parsed)) {
      return importFerroxCollection(parsed, fileName);
    }
    if (isPostmanCollection(parsed)) {
      return importPostmanCollection(parsed, fileName);
    }
  }

  if (isBrunoRequest(raw)) {
    return importBrunoRequest(raw, fileName);
  }

  throw new Error('Unsupported import format');
}

export function importCollections(files: ImportFileInput[]): ImportedCollection[] {
  if (files.length === 0) {
    throw new Error('No files selected');
  }

  const ferroxFiles = files.filter((file) => file.name.toLowerCase().endsWith('.ferrox.json'));
  if (ferroxFiles.length > 0) {
    if (ferroxFiles.length !== files.length) {
      throw new Error('Do not mix .ferrox.json files with other import formats');
    }
    return ferroxFiles
      .sort((first, second) => filePath(first).localeCompare(filePath(second)))
      .map((file) => importCollection(file.content, file.name));
  }

  return [importFiles(files)];
}

export function importFiles(files: ImportFileInput[]): ImportedCollection {
  if (files.length === 0) {
    throw new Error('No files selected');
  }

  if (files.length === 1) {
    const file = files[0];
    if (!file) throw new Error('No files selected');
    return importCollection(file.content, file.name);
  }

  const brunoFiles = files
    .filter((file) => file.name.toLowerCase().endsWith('.bru'))
    .sort((first, second) => filePath(first).localeCompare(filePath(second)));
  if (brunoFiles.length === 0) {
    throw new Error('Multi-file import currently supports Bruno .bru files');
  }

  const collectionName = inferBrunoCollectionName(brunoFiles);
  const requests = brunoFiles.flatMap((file) => {
    const imported = importCollection(file.content, file.name);
    const prefix = requestPathPrefix(file, collectionName);
    const folderPath = prefix ? prefix.split(' / ') : undefined;
    return imported.requests.map((request) => ({
      ...request,
      folderPath: request.folderPath ?? folderPath,
    }));
  });

  if (requests.length === 0) {
    throw new Error('No Bruno requests found');
  }

  return {
    name: collectionName,
    variables: [],
    requests,
  };
}

function importFerroxCollection(file: FerroxCollectionFile, fileName: string): ImportedCollection {
  const folderPaths = buildFerroxFolderPaths(file);
  return {
    name: file.collection.name.trim() || stripFerroxExtension(fileName),
    variables: [],
    requests: file.requests.map((request) => ({
      name: request.name,
      folderPath:
        typeof request.collection_id === 'string' ? folderPaths.get(request.collection_id) : undefined,
      method: normalizeMethod(request.method),
      url: request.url,
      headers: normalizeKeyValues(request.headers),
      body_type: normalizeBodyType(request.body_type),
      body: typeof request.body === 'string' ? request.body : null,
      auth_type: normalizeAuthType(request.auth_type),
      auth_config: isRecord(request.auth_config) ? request.auth_config : {},
    })),
  };
}

function buildFerroxFolderPaths(file: FerroxCollectionFile): Map<string, string[]> {
  const folderPaths = new Map<string, string[]>();
  const rootId = typeof file.collection.id === 'string' ? file.collection.id : '';
  const collections = (file.collections ?? []).filter((collection) => typeof collection.id === 'string');
  const byId = new Map(collections.map((collection) => [collection.id, collection]));

  function resolve(collectionId: string): string[] | undefined {
    if (!collectionId || collectionId === rootId) return undefined;
    const existing = folderPaths.get(collectionId);
    if (existing) return existing;

    const collection = byId.get(collectionId);
    if (!collection || typeof collection.name !== 'string') return undefined;
    const parentPath =
      typeof collection.parent_id === 'string' ? resolve(collection.parent_id) ?? [] : [];
    const path = [...parentPath, collection.name];
    folderPaths.set(collectionId, path);
    return path;
  }

  for (const request of file.requests) {
    if (typeof request.collection_id === 'string') {
      resolve(request.collection_id);
    }
  }

  return folderPaths;
}

function importPostmanCollection(collection: PostmanCollection, fileName: string): ImportedCollection {
  const collectionName = collection.info?.name?.trim() || stripExtension(fileName);
  return {
    name: collectionName,
    variables: parsePostmanVariables(collection.variable),
    requests: flattenPostmanItems(collection.item ?? [], [], parsePostmanAuth(collection.auth)),
  };
}

function parsePostmanVariables(variables: PostmanVariable[] | undefined): ImportedVariable[] {
  return (variables ?? [])
    .filter((variable) => typeof variable.key === 'string' && variable.key.trim())
    .map((variable) => ({
      key: variable.key?.trim() ?? '',
      value: typeof variable.value === 'string' ? variable.value : '',
      enabled: variable.disabled !== true,
    }));
}

function flattenPostmanItems(
  items: PostmanItem[],
  path: string[],
  inheritedAuth: Pick<ImportedRequest, 'auth_type' | 'auth_config'>,
): ImportedRequest[] {
  return items.flatMap((item) => {
    const itemAuth = item.auth ? parsePostmanAuth(item.auth) : inheritedAuth;
    if (Array.isArray(item.item)) {
      return flattenPostmanItems(item.item, [...path, item.name ?? 'Folder'], itemAuth);
    }

    if (!item.request) return [];
    const name = item.name ?? 'Request';
    return [postmanRequestToImported(name, item.request, itemAuth, path)];
  });
}

function postmanRequestToImported(
  name: string,
  request: PostmanRequest,
  inheritedAuth: Pick<ImportedRequest, 'auth_type' | 'auth_config'>,
  folderPath?: string[],
): ImportedRequest {
  const method = normalizeMethod(request.method);
  const auth = request.auth ? parsePostmanAuth(request.auth) : inheritedAuth;
  const body = parsePostmanBody(request.body);

  return {
    name,
    folderPath: folderPath && folderPath.length > 0 ? folderPath : undefined,
    method,
    url: postmanUrlToString(request.url),
    headers: parsePostmanHeaders(request.header),
    body_type: body.body_type,
    body: body.body,
    auth_type: auth.auth_type,
    auth_config: auth.auth_config,
  };
}

function postmanUrlToString(url: PostmanUrl | string | undefined): string {
  if (typeof url === 'string') return url;
  if (!url) return '';
  if (url.raw) return url.raw;
  const protocol = url.protocol ? `${url.protocol}://` : '';
  const host = Array.isArray(url.host) ? url.host.join('.') : url.host ?? '';
  const path = Array.isArray(url.path) ? `/${url.path.join('/')}` : '';
  const query = Array.isArray(url.query)
    ? url.query
        .filter((item) => !item.disabled && item.key)
        .map((item) => `${encodeURIComponent(item.key ?? '')}=${encodeURIComponent(item.value ?? '')}`)
        .join('&')
    : '';
  return `${protocol}${host}${path}${query ? `?${query}` : ''}`;
}

function parsePostmanHeaders(headers: PostmanHeader[] | undefined): KeyValue[] {
  return normalizeKeyValues(headers ?? []);
}

function normalizeKeyValues(headers: unknown[]): KeyValue[] {
  return headers.map((item) => {
    const header = isRecord(item) ? item : {};
    return {
      key: typeof header.key === 'string' ? header.key : '',
      value: typeof header.value === 'string' ? header.value : '',
      enabled: header.disabled !== true,
      description: typeof header.description === 'string' ? header.description : null,
    };
  });
}

function parsePostmanBody(body: PostmanBody | undefined): Pick<ImportedRequest, 'body_type' | 'body'> {
  if (!body) return { body_type: 'none', body: null };
  if (body.mode === 'raw') return { body_type: inferRawBodyType(body.raw), body: body.raw ?? '' };
  if (body.mode === 'urlencoded' || body.mode === 'formdata') {
    return {
      body_type: body.mode === 'formdata' ? 'multipart' : 'form',
      body: serializeFormBody(normalizeKeyValues(body[body.mode] ?? [])),
    };
  }
  if (body.mode === 'file') return { body_type: 'binary', body: null };
  return { body_type: 'raw', body: body.raw ?? '' };
}

function inferRawBodyType(raw: string | undefined): BodyType {
  if (!raw?.trim()) return 'raw';
  try {
    JSON.parse(raw);
    return 'json';
  } catch {
    return 'raw';
  }
}

function parsePostmanAuth(auth: PostmanAuth | undefined): Pick<ImportedRequest, 'auth_type' | 'auth_config'> {
  if (!auth?.type || auth.type === 'noauth') return { auth_type: 'none', auth_config: {} };
  if (auth.type === 'bearer') {
    return { auth_type: 'bearer', auth_config: { token: authValue(auth.bearer, 'token') } };
  }
  if (auth.type === 'basic') {
    return {
      auth_type: 'basic',
      auth_config: {
        username: authValue(auth.basic, 'username'),
        password: authValue(auth.basic, 'password'),
      },
    };
  }
  if (auth.type === 'apikey') {
    return {
      auth_type: 'apikey',
      auth_config: {
        key: authValue(auth.apikey, 'key'),
        value: authValue(auth.apikey, 'value'),
        in: normalizeApiKeyPlacement(authValue(auth.apikey, 'in')),
      },
    };
  }
  return { auth_type: 'none', auth_config: {} };
}

function normalizeApiKeyPlacement(value: string): 'header' | 'query' {
  return value === 'query' ? 'query' : 'header';
}

function authValue(values: PostmanAuthValue[] | undefined, key: string): string {
  const value = values?.find((item) => item.key === key)?.value;
  return typeof value === 'string' ? value : '';
}

function importBrunoRequest(raw: string, fileName: string): ImportedCollection {
  const sections = parseBrunoSections(raw);
  const meta = sections.get('meta') ?? new Map<string, string>();
  const requestSection = findBrunoRequestSection(sections);
  const headers = sections.get('headers') ?? new Map<string, string>();
  const bodyJson = sections.get('body:json');
  const bodyText = readBrunoBody(raw, 'body:json') ?? readBrunoBody(raw, 'body:text');
  const auth = parseBrunoAuth(sections);

  const method = normalizeMethod(requestSection?.method ?? requestSection?.section ?? 'GET');
  const url = requestSection?.values.get('url') ?? '';
  const bodyType = bodyJson || looksJson(bodyText) ? 'json' : bodyText ? 'raw' : 'none';

  return {
    name: stripExtension(fileName),
    variables: [],
    requests: [
      {
        name: meta.get('name') ?? stripExtension(fileName),
        method,
        url,
        headers: Array.from(headers.entries()).map(([key, value]) => ({
          key,
          value,
          enabled: true,
          description: null,
        })),
        body_type: bodyType,
        body: bodyText,
        auth_type: auth.auth_type,
        auth_config: auth.auth_config,
      },
    ],
  };
}

function parseBrunoAuth(sections: Map<string, Map<string, string>>): Pick<ImportedRequest, 'auth_type' | 'auth_config'> {
  const authMode = sections.get('auth')?.get('mode')?.toLowerCase();
  const bearer = sections.get('auth:bearer');
  const basic = sections.get('auth:basic');
  const apiKey = sections.get('auth:apikey') ?? sections.get('auth:api-key');

  if (authMode === 'bearer' || bearer) {
    return {
      auth_type: 'bearer',
      auth_config: { token: bearer?.get('token') ?? bearer?.get('bearer') ?? '' },
    };
  }

  if (authMode === 'basic' || basic) {
    return {
      auth_type: 'basic',
      auth_config: {
        username: basic?.get('username') ?? '',
        password: basic?.get('password') ?? '',
      },
    };
  }

  if (authMode === 'apikey' || authMode === 'api-key' || apiKey) {
    return {
      auth_type: 'apikey',
      auth_config: {
        key: apiKey?.get('key') ?? apiKey?.get('name') ?? '',
        value: apiKey?.get('value') ?? '',
        in: normalizeApiKeyPlacement(apiKey?.get('placement') ?? apiKey?.get('in') ?? ''),
      },
    };
  }

  return { auth_type: 'none', auth_config: {} };
}

function parseBrunoSections(raw: string): Map<string, Map<string, string>> {
  const sections = new Map<string, Map<string, string>>();
  for (const section of readBrunoSections(raw)) {
    sections.set(section.name, parseBrunoKeyValues(section.content));
  }
  return sections;
}

function readBrunoSections(raw: string): Array<{ name: string; content: string }> {
  const sections: Array<{ name: string; content: string }> = [];
  const headerPattern = /([A-Za-z0-9:_-]+)\s*\{/g;
  let match = headerPattern.exec(raw);
  while (match) {
    const name = match[1] ?? '';
    let index = headerPattern.lastIndex;
    let depth = 1;
    while (index < raw.length && depth > 0) {
      const current = raw[index];
      const next = raw[index + 1];
      if (current === '{' && next === '{') {
        index += 2;
        continue;
      }
      if (current === '}' && next === '}') {
        index += 2;
        continue;
      }
      if (current === '{') depth += 1;
      if (current === '}') depth -= 1;
      index += 1;
    }

    sections.push({
      name,
      content: raw.slice(headerPattern.lastIndex, Math.max(headerPattern.lastIndex, index - 1)),
    });
    headerPattern.lastIndex = index;
    match = headerPattern.exec(raw);
  }
  return sections;
}

function parseBrunoKeyValues(content: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    const separatorIndex = trimmed.indexOf(':');
    if (separatorIndex === -1) continue;
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    values.set(key, stripQuotes(value));
  }
  return values;
}

function findBrunoRequestSection(sections: Map<string, Map<string, string>>) {
  for (const method of HTTP_METHODS) {
    const key = method.toLowerCase();
    const values = sections.get(key);
    if (values) return { section: method, method, values };
  }
  return null;
}

function readBrunoBody(raw: string, sectionName: string): string | null {
  const content = readBrunoSections(raw)
    .find((section) => section.name === sectionName)
    ?.content.trim();
  return content || null;
}

function isBrunoRequest(raw: string): boolean {
  return /\bmeta\s*\{/.test(raw) && HTTP_METHODS.some((method) => new RegExp(`\\b${method.toLowerCase()}\\s*\\{`).test(raw));
}

function looksJson(value: string | null): boolean {
  if (!value) return false;
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

function normalizeMethod(method: unknown): HttpMethod {
  const normalized = typeof method === 'string' ? method.toUpperCase() : 'GET';
  return HTTP_METHODS.includes(normalized as HttpMethod) ? (normalized as HttpMethod) : 'GET';
}

function normalizeBodyType(value: unknown): BodyType {
  return value === 'json' ||
    value === 'form' ||
    value === 'multipart' ||
    value === 'raw' ||
    value === 'binary' ||
    value === 'none'
    ? value
    : 'none';
}

function normalizeAuthType(value: unknown): AuthType {
  return value === 'bearer' ||
    value === 'basic' ||
    value === 'apikey' ||
    value === 'oauth2' ||
    value === 'none'
    ? value
    : 'none';
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '') || 'Imported collection';
}

function stripFerroxExtension(fileName: string): string {
  return fileName.replace(/\.ferrox\.json$/, '') || stripExtension(fileName);
}

function filePath(file: ImportFileInput): string {
  return file.relativePath || file.name;
}

function inferBrunoCollectionName(files: ImportFileInput[]): string {
  const firstPath = filePath(files[0] as ImportFileInput);
  const firstPart = firstPath.split(/[\\/]/).find(Boolean);
  return firstPart && firstPath.includes('/') ? firstPart : 'Imported Bruno collection';
}

function requestPathPrefix(file: ImportFileInput, collectionName: string): string {
  const parts = filePath(file).split(/[\\/]/).filter(Boolean);
  const withFileStem = [...parts.slice(0, -1), stripExtension(parts[parts.length - 1] ?? file.name)];
  const withoutRoot = withFileStem[0] === collectionName ? withFileStem.slice(1) : withFileStem;
  return withoutRoot.join(' / ');
}

function stripQuotes(value: string): string {
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

function isPostmanCollection(value: unknown): value is PostmanCollection {
  return isRecord(value) && isRecord(value.info) && Array.isArray(value.item);
}

function isFerroxCollectionFile(value: unknown): value is FerroxCollectionFile {
  return (
    isRecord(value) &&
    value.schema_version === 1 &&
    isRecord(value.collection) &&
    typeof value.collection.name === 'string' &&
    Array.isArray(value.requests)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

interface PostmanCollection {
  info?: {
    name?: string;
  };
  auth?: PostmanAuth;
  variable?: PostmanVariable[];
  item?: PostmanItem[];
}

interface PostmanItem {
  name?: string;
  item?: PostmanItem[];
  auth?: PostmanAuth;
  request?: PostmanRequest;
}

interface PostmanRequest {
  method?: string;
  url?: PostmanUrl | string;
  header?: PostmanHeader[];
  body?: PostmanBody;
  auth?: PostmanAuth;
}

interface PostmanUrl {
  raw?: string;
  protocol?: string;
  host?: string[] | string;
  path?: string[];
  query?: Array<{
    key?: string;
    value?: string;
    disabled?: boolean;
  }>;
}

interface PostmanHeader {
  key?: string;
  value?: string;
  disabled?: boolean;
  description?: string | unknown;
}

interface KeyValueLike {
  key?: string;
  value?: string;
  enabled?: boolean;
  description?: unknown;
  disabled?: boolean;
}

interface PostmanBody {
  mode?: 'raw' | 'urlencoded' | 'formdata' | 'file' | string;
  raw?: string;
  urlencoded?: unknown[];
  formdata?: unknown[];
}

interface PostmanAuth {
  type?: string;
  bearer?: PostmanAuthValue[];
  basic?: PostmanAuthValue[];
  apikey?: PostmanAuthValue[];
}

interface PostmanAuthValue {
  key?: string;
  value?: unknown;
}

interface PostmanVariable {
  key?: string;
  value?: unknown;
  disabled?: boolean;
}

interface FerroxCollectionFile {
  schema_version: 1;
  collection: {
    id?: string;
    name: string;
  };
  collections?: FerroxFileCollection[];
  requests: FerroxFileRequest[];
}

interface FerroxFileCollection {
  id: string;
  name: string;
  parent_id?: string | null;
}

interface FerroxFileRequest {
  name: string;
  collection_id?: unknown;
  method: unknown;
  url: string;
  headers: KeyValueLike[];
  body_type: unknown;
  body?: unknown;
  auth_type: unknown;
  auth_config: unknown;
}
