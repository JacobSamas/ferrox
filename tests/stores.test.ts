import { describe, expect, it } from 'vitest';
import { useRequestStore } from '../src/store/requestStore';
import { useResponseStore } from '../src/store/responseStore';
import { useTabStore } from '../src/store/tabStore';
import type { FeroxResponse } from '../src/types/response';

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

describe('tab store', () => {
  it('stores independent request drafts per scratch tab', () => {
    useRequestStore.getState().newRequest();
    const firstDraft = useRequestStore.getState().currentDraft();
    const secondDraft = {
      ...firstDraft,
      name: 'Create user',
      request: {
        ...firstDraft.request,
        method: 'POST' as const,
        url: 'https://api.example.com/users',
      },
    };

    const tab = useTabStore.getState().addTab(secondDraft);
    useTabStore.getState().updateTabDraft('scratch', firstDraft);
    useRequestStore.getState().loadDraft(tab.draft);

    expect(useRequestStore.getState().activeRequestName).toBe('Create user');
    expect(useRequestStore.getState().activeRequest.method).toBe('POST');
    expect(useTabStore.getState().tabs.find((item) => item.id === tab.id)?.title).toBe(
      'Create user',
    );
  });
});

describe('response store', () => {
  it('stores independent responses per tab', () => {
    const response: FeroxResponse = {
      status: 200,
      status_text: 'OK',
      headers: [],
      body: '{}',
      body_encoding: 'text',
      body_size_bytes: 2,
      duration_ms: 12,
      is_json: true,
    };

    useResponseStore.getState().setTabResponse('scratch', response);
    useResponseStore.getState().setTabResponse('scratch-1', null);
    useResponseStore.getState().loadTabResponse('scratch');

    expect(useResponseStore.getState().lastResponse).toEqual(response);

    useResponseStore.getState().loadTabResponse('scratch-1');

    expect(useResponseStore.getState().lastResponse).toBeNull();
  });
});
