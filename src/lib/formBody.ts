import type { KeyValue } from '../types/common';

export const emptyFormField = (): KeyValue => ({
  key: '',
  value: '',
  enabled: true,
  description: null,
});

export function parseFormBody(body: string | null): KeyValue[] {
  if (!body?.trim()) return [];

  const parsedJson = parseJsonFormBody(body);
  if (parsedJson) return parsedJson;

  return Array.from(new URLSearchParams(body).entries()).map(([key, value]) => ({
    key,
    value,
    enabled: true,
    description: null,
  }));
}

export function serializeFormBody(fields: KeyValue[]): string {
  return JSON.stringify(fields);
}

export function encodeFormBody(body: string | null): string {
  const fields = parseFormBody(body);
  const encoded = new URLSearchParams();
  for (const field of fields) {
    if (!field.enabled || !field.key.trim()) continue;
    encoded.append(field.key.trim(), field.value);
  }
  return encoded.toString();
}

function parseJsonFormBody(body: string): KeyValue[] | null {
  try {
    const parsed: unknown = JSON.parse(body);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((item) => {
      const record = item && typeof item === 'object' ? item as Record<string, unknown> : {};
      return {
        key: typeof record.key === 'string' ? record.key : '',
        value: typeof record.value === 'string' ? record.value : '',
        enabled: typeof record.enabled === 'boolean' ? record.enabled : true,
        description: typeof record.description === 'string' ? record.description : null,
      };
    });
  } catch {
    return null;
  }
}
