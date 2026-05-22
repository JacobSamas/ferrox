import type { Environment } from '../types/environment';

export interface ImportedEnvironment {
  name: string;
  variables: ImportedEnvironmentVariable[];
}

export interface ImportedEnvironmentVariable {
  key: string;
  value: string;
  is_secret: boolean;
  is_enabled: boolean;
}

interface FerroxEnvironmentFile {
  schema_version: 1;
  environment: {
    name: string;
  };
  variables: ImportedEnvironmentVariable[];
}

export function buildEnvironmentExport(environment: Environment): string {
  const file: FerroxEnvironmentFile = {
    schema_version: 1,
    environment: {
      name: environment.name,
    },
    variables: environment.variables.map((variable) => ({
      key: variable.key,
      value: variable.value,
      is_secret: variable.is_secret,
      is_enabled: variable.is_enabled,
    })),
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

export function environmentExportFileName(environment: Environment): string {
  return `${slugify(environment.name)}.ferrox.env.json`;
}

export function importEnvironment(raw: string, fileName = 'Imported environment'): ImportedEnvironment {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Environment file is empty');

  const parsed = JSON.parse(trimmed) as unknown;
  if (isFerroxEnvironmentFile(parsed)) {
    return {
      name: parsed.environment.name.trim() || stripExtension(fileName),
      variables: parsed.variables.map(normalizeFerroxVariable).filter((variable) => variable.key),
    };
  }

  if (isPostmanEnvironment(parsed)) {
    return {
      name: parsed.name?.trim() || stripExtension(fileName),
      variables: (parsed.values ?? [])
        .map(normalizePostmanVariable)
        .filter((variable) => variable.key),
    };
  }

  throw new Error('Unsupported environment format');
}

function normalizeFerroxVariable(variable: ImportedEnvironmentVariable): ImportedEnvironmentVariable {
  return {
    key: typeof variable.key === 'string' ? variable.key.trim() : '',
    value: typeof variable.value === 'string' ? variable.value : '',
    is_secret: variable.is_secret === true,
    is_enabled: variable.is_enabled !== false,
  };
}

function normalizePostmanVariable(variable: PostmanEnvironmentValue): ImportedEnvironmentVariable {
  return {
    key: typeof variable.key === 'string' ? variable.key.trim() : '',
    value: typeof variable.value === 'string' ? variable.value : '',
    is_secret: variable.type === 'secret',
    is_enabled: variable.enabled !== false,
  };
}

function isFerroxEnvironmentFile(value: unknown): value is FerroxEnvironmentFile {
  return (
    isRecord(value) &&
    value.schema_version === 1 &&
    isRecord(value.environment) &&
    typeof value.environment.name === 'string' &&
    Array.isArray(value.variables)
  );
}

function isPostmanEnvironment(value: unknown): value is PostmanEnvironmentFile {
  return isRecord(value) && typeof value.name === 'string' && Array.isArray(value.values);
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '') || 'Imported environment';
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'environment';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

interface PostmanEnvironmentFile {
  name?: string;
  values?: PostmanEnvironmentValue[];
}

interface PostmanEnvironmentValue {
  key?: string;
  value?: unknown;
  type?: string;
  enabled?: boolean;
}
