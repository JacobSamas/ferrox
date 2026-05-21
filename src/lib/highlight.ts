export type JsonTokenKind = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace';

export interface JsonToken {
  kind: JsonTokenKind;
  value: string;
}

export function tokenizeJson(input: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let index = 0;

  while (index < input.length) {
    const char = input[index] ?? '';

    if (/\s/.test(char)) {
      const start = index;
      while (index < input.length && /\s/.test(input[index] ?? '')) index += 1;
      tokens.push({ kind: 'whitespace', value: input.slice(start, index) });
      continue;
    }

    if (char === '"') {
      const start = index;
      index += 1;
      while (index < input.length) {
        const current = input[index];
        if (current === '\\') {
          index += 2;
          continue;
        }
        index += 1;
        if (current === '"') break;
      }
      const value = input.slice(start, index);
      const lookahead = input.slice(index).match(/^\s*:/);
      tokens.push({ kind: lookahead ? 'key' : 'string', value });
      continue;
    }

    if (/[0-9-]/.test(char)) {
      const match = input.slice(index).match(/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      if (match?.[0]) {
        tokens.push({ kind: 'number', value: match[0] });
        index += match[0].length;
        continue;
      }
    }

    if (input.startsWith('true', index) || input.startsWith('false', index)) {
      const value = input.startsWith('true', index) ? 'true' : 'false';
      tokens.push({ kind: 'boolean', value });
      index += value.length;
      continue;
    }

    if (input.startsWith('null', index)) {
      tokens.push({ kind: 'null', value: 'null' });
      index += 4;
      continue;
    }

    tokens.push({ kind: 'punctuation', value: char });
    index += 1;
  }

  return tokens;
}

export function countMatches(input: string, query: string): number {
  if (!query) return 0;
  const normalizedInput = input.toLowerCase();
  const normalizedQuery = query.toLowerCase();
  let count = 0;
  let index = normalizedInput.indexOf(normalizedQuery);
  while (index !== -1) {
    count += 1;
    index = normalizedInput.indexOf(normalizedQuery, index + normalizedQuery.length);
  }
  return count;
}
