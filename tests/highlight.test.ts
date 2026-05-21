import { describe, expect, it } from 'vitest';
import { countMatches, segmentMatches, tokenizeJson } from '../src/lib/highlight';

describe('highlight helpers', () => {
  it('tokenizes JSON keys and values', () => {
    const tokens = tokenizeJson('{"ok":true,"count":3,"name":"ferrox"}');

    expect(tokens).toEqual(
      expect.arrayContaining([
        { kind: 'key', value: '"ok"' },
        { kind: 'boolean', value: 'true' },
        { kind: 'key', value: '"count"' },
        { kind: 'number', value: '3' },
        { kind: 'string', value: '"ferrox"' },
      ]),
    );
  });

  it('counts case-insensitive matches', () => {
    expect(countMatches('Ferrox ferrox Postman', 'ferrox')).toBe(2);
    expect(countMatches('Ferrox', '')).toBe(0);
  });

  it('segments case-insensitive matches for rendering', () => {
    expect(segmentMatches('Ferrox and ferrox', 'ferrox')).toEqual([
      { value: 'Ferrox', isMatch: true },
      { value: ' and ', isMatch: false },
      { value: 'ferrox', isMatch: true },
    ]);
    expect(segmentMatches('Ferrox', '')).toEqual([{ value: 'Ferrox', isMatch: false }]);
  });
});
