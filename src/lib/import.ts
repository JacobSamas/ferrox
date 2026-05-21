export interface ImportResult {
  name: string;
  requests: number;
}

export function importPostmanCollection(raw: string): ImportResult {
  const parsed = JSON.parse(raw) as { info?: { name?: string }; item?: unknown[] };
  return {
    name: parsed.info?.name ?? 'Imported collection',
    requests: parsed.item?.length ?? 0,
  };
}
