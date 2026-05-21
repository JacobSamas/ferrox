import type { EnvVariable } from '../types/environment';

export function interpolate(input: string, variables: EnvVariable[]): string {
  const enabled = new Map(
    variables
      .filter((variable) => variable.is_enabled)
      .map((variable) => [variable.key, variable.value] as const),
  );
  return input.replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g, (match, key: string) => {
    return enabled.get(key) ?? match;
  });
}
