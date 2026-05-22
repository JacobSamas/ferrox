import { describe, expect, it } from 'vitest';
import { useRequestStore } from '../src/store/requestStore';

describe('request store', () => {
  it('resets the active request for a new scratch request', () => {
    const store = useRequestStore.getState();
    store.setName('Existing request');
    store.setMethod('POST');
    store.setUrl('https://api.example.com/users');
    store.addHeader();
    store.setHeader(0, { key: 'Authorization', value: 'Bearer token' });
    store.addQueryParam();
    store.setQueryParam(0, { key: 'page', value: '1' });
    store.setBodyType('json');
    store.setBody('{"email":"dev@example.com"}');

    useRequestStore.getState().newRequest();

    const next = useRequestStore.getState();
    expect(next.activeRequestName).toBe('Untitled request');
    expect(next.queryParams).toEqual([]);
    expect(next.activeRequest).toEqual({
      method: 'GET',
      url: 'https://httpbin.org/get',
      headers: [],
      body_type: 'none',
      body: null,
      auth_type: 'none',
      auth_config: {},
    });
  });
});
