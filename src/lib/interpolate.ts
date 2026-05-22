import type { EnvVariable } from '../types/environment';

const VARIABLE_PATTERN = /\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g;

export function interpolate(input: string, variables: EnvVariable[]): string {
  const enabled = new Map(
    variables
      .filter((variable) => variable.is_enabled)
      .map((variable) => [variable.key, variable.value] as const),
  );
  return input.replace(VARIABLE_PATTERN, (match, key: string) => {
    return enabled.get(key) ?? match;
  });
}

export function referencedVariables(input: string): string[] {
  return Array.from(input.matchAll(VARIABLE_PATTERN), (match) => match[1]).filter(Boolean);
}
