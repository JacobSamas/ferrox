import { create } from 'zustand';
import type { AuthType, BodyType, FeroxRequest, HttpMethod, Request } from '../types/request';
import type { KeyValue } from '../types/common';

const initialRequest = (): FeroxRequest => ({
  method: 'GET',
  url: 'https://httpbin.org/get',
  headers: [],
  body_type: 'none',
  body: null,
  auth_type: 'none',
  auth_config: {},
});

const emptyPair = (): KeyValue => ({
  key: '',
  value: '',
  enabled: true,
  description: null,
});

interface RequestState {
  activeRequest: FeroxRequest;
  activeRequestName: string;
  queryParams: KeyValue[];
  newRequest: () => void;
  loadRequest: (request: Request) => void;
  loadHistoryRequest: (request: FeroxRequest, name: string) => void;
  setMethod: (method: HttpMethod) => void;
  setName: (name: string) => void;
  setUrl: (url: string) => void;
  setBodyType: (bodyType: BodyType) => void;
  setBody: (body: string | null) => void;
  setHeader: (index: number, patch: Partial<KeyValue>) => void;
  addHeader: () => void;
  removeHeader: (index: number) => void;
  setQueryParam: (index: number, patch: Partial<KeyValue>) => void;
  addQueryParam: () => void;
  removeQueryParam: (index: number) => void;
  setAuthType: (authType: AuthType) => void;
  setAuthField: (key: string, value: string) => void;
}

export const useRequestStore = create<RequestState>((set) => ({
  activeRequest: initialRequest(),
  activeRequestName: 'Untitled request',
  queryParams: [],
  newRequest: () =>
    set({
      activeRequest: initialRequest(),
      activeRequestName: 'Untitled request',
      queryParams: [],
    }),
  loadRequest: (request) =>
    set(() => {
      const parsed = splitUrlAndQueryParams(request.url);
      return {
        activeRequestName: request.name,
        activeRequest: {
          method: request.method,
          url: parsed.url,
          headers: request.headers,
          body_type: request.body_type,
          body: request.body,
          auth_type: request.auth_type,
          auth_config: request.auth_config,
        },
        queryParams: parsed.queryParams,
      };
    }),
  loadHistoryRequest: (request, name) =>
    set(() => {
      const parsed = splitUrlAndQueryParams(request.url);
      return {
        activeRequestName: name,
        activeRequest: {
          ...request,
          url: parsed.url,
        },
        queryParams: parsed.queryParams,
      };
    }),
  setMethod: (method) => set((state) => ({ activeRequest: { ...state.activeRequest, method } })),
  setName: (name) => set({ activeRequestName: name }),
  setUrl: (url) => set((state) => ({ activeRequest: { ...state.activeRequest, url } })),
  setBodyType: (bodyType) =>
    set((state) => ({
      activeRequest: {
        ...state.activeRequest,
        body_type: bodyType,
        body: bodyType === 'none' || bodyType === 'binary' ? null : state.activeRequest.body,
      },
    })),
  setBody: (body) =>
    set((state) => ({ activeRequest: { ...state.activeRequest, body } })),
  setHeader: (index, patch) =>
    set((state) => ({
      activeRequest: {
        ...state.activeRequest,
        headers: state.activeRequest.headers.map((header, itemIndex) =>
          itemIndex === index ? { ...header, ...patch } : header,
        ),
      },
    })),
  addHeader: () =>
    set((state) => ({
      activeRequest: {
        ...state.activeRequest,
        headers: [...state.activeRequest.headers, emptyPair()],
      },
    })),
  removeHeader: (index) =>
    set((state) => ({
      activeRequest: {
        ...state.activeRequest,
        headers: state.activeRequest.headers.filter((_, itemIndex) => itemIndex !== index),
      },
    })),
  setQueryParam: (index, patch) =>
    set((state) => ({
      queryParams: state.queryParams.map((param, itemIndex) =>
        itemIndex === index ? { ...param, ...patch } : param,
      ),
    })),
  addQueryParam: () =>
    set((state) => ({
      queryParams: [...state.queryParams, emptyPair()],
    })),
  removeQueryParam: (index) =>
    set((state) => ({
      queryParams: state.queryParams.filter((_, itemIndex) => itemIndex !== index),
    })),
  setAuthType: (authType) =>
    set((state) => ({
      activeRequest: {
        ...state.activeRequest,
        auth_type: authType,
        auth_config: {},
      },
    })),
  setAuthField: (key, value) =>
    set((state) => ({
      activeRequest: {
        ...state.activeRequest,
        auth_config: {
          ...state.activeRequest.auth_config,
          [key]: value,
        },
      },
    })),
}));

function splitUrlAndQueryParams(url: string): { url: string; queryParams: KeyValue[] } {
  try {
    const parsed = new URL(url);
    const params = Array.from(parsed.searchParams.entries()).map(([key, value]) => ({
      key,
      value,
      enabled: true,
      description: null,
    }));
    parsed.search = '';
    return { url: parsed.toString(), queryParams: params };
  } catch {
    return { url, queryParams: [] };
  }
}
