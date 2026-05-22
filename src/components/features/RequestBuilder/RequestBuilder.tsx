import { Copy, Save, Send, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useCollections } from '../../../hooks/useCollections';
import { useRequest } from '../../../hooks/useRequest';
import { useKeyboard } from '../../../hooks/useKeyboard';
import { buildCurlCommand, parseCurlCommand } from '../../../lib/curl';
import { buildExecutableRequest, unresolvedRequestVariables } from '../../../lib/request';
import { useCollectionStore } from '../../../store/collectionStore';
import { useEnvironmentStore } from '../../../store/environmentStore';
import { useRequestStore } from '../../../store/requestStore';
import { useResponseStore } from '../../../store/responseStore';
import { useTabStore } from '../../../store/tabStore';
import type { KeyValue } from '../../../types/common';
import type { HttpMethod } from '../../../types/request';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { AuthEditor } from './AuthEditor';
import { BodyEditor } from './BodyEditor';
import { HeadersEditor } from './HeadersEditor';
import { ParamsEditor } from './ParamsEditor';
import './RequestBuilder.css';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
const EDITOR_TABS = ['Params', 'Headers', 'Body', 'Auth'] as const;
type EditorTab = (typeof EDITOR_TABS)[number];

export function RequestBuilder() {
  const [activeTab, setActiveTab] = useState<EditorTab>('Params');
  const [isCurlImportOpen, setIsCurlImportOpen] = useState(false);
  const [curlImportValue, setCurlImportValue] = useState('');
  const [curlImportError, setCurlImportError] = useState<string | null>(null);
  const [requestActionMessage, setRequestActionMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isCurlCopied, setIsCurlCopied] = useState(false);
  const [saveTargetCollectionId, setSaveTargetCollectionId] = useState('');
  const request = useRequestStore((state) => state.activeRequest);
  const requestName = useRequestStore((state) => state.activeRequestName);
  const queryParams = useRequestStore((state) => state.queryParams);
  const setMethod = useRequestStore((state) => state.setMethod);
  const loadHistoryRequest = useRequestStore((state) => state.loadHistoryRequest);
  const setName = useRequestStore((state) => state.setName);
  const setUrl = useRequestStore((state) => state.setUrl);
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const activeCollectionId = useCollectionStore((state) => state.activeCollectionId);
  const activeRequestId = useCollectionStore((state) => state.activeRequestId);
  const collections = useCollectionStore((state) => state.collections);
  const requestsByCollectionId = useCollectionStore((state) => state.requestsByCollectionId);
  const setActiveCollectionId = useCollectionStore((state) => state.setActiveCollectionId);
  const setActiveRequestId = useCollectionStore((state) => state.setActiveRequestId);
  const activeTabId = useTabStore((state) => state.activeTabId);
  const setResponse = useResponseStore((state) => state.setResponse);
  const setTabResponse = useResponseStore((state) => state.setTabResponse);
  const { saveRequest } = useCollections();
  const { execute, isLoading, error } = useRequest();
  useKeyboard(execute);

  const saveTargetCollections = useMemo(
    () => [...collections].sort((first, second) => first.name.localeCompare(second.name)),
    [collections],
  );
  const effectiveSaveCollectionId = activeCollectionId ?? saveTargetCollectionId;
  const savedRequest = activeCollectionId
    ? requestsByCollectionId[activeCollectionId]?.find((item) => item.id === activeRequestId)
    : undefined;
  const isDetachedDraft = !activeCollectionId;
  const activeEnvironment = environments.find((environment) => environment.id === activeEnvironmentId);
  const unresolvedVariables = useMemo(
    () => unresolvedRequestVariables(request, queryParams, activeEnvironment?.variables ?? []),
    [activeEnvironment?.variables, queryParams, request],
  );

  useEffect(() => {
    if (!isDetachedDraft) return;
    if (saveTargetCollections.length === 0) {
      setSaveTargetCollectionId('');
      return;
    }
    if (!saveTargetCollections.some((collection) => collection.id === saveTargetCollectionId)) {
      setSaveTargetCollectionId(saveTargetCollections[0].id);
    }
  }, [isDetachedDraft, saveTargetCollectionId, saveTargetCollections]);

  async function saveCurrentRequest() {
    if (!effectiveSaveCollectionId) return;
    const now = Math.floor(Date.now() / 1000);
    const targetRequests = requestsByCollectionId[effectiveSaveCollectionId] ?? [];
    const sortOrder = savedRequest
      ? savedRequest.sort_order
      : targetRequests.reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;
    setIsSaving(true);
    setRequestActionMessage(null);
    try {
      await saveRequest({
        ...request,
        id: savedRequest?.id ?? '',
        collection_id: effectiveSaveCollectionId,
        name: requestName.trim() || request.url || 'Untitled request',
        url: buildUrlWithParams(request.url, queryParams),
        sort_order: sortOrder,
        created_at: savedRequest?.created_at ?? now,
        updated_at: now,
      });
      setRequestActionMessage(isDetachedDraft ? 'Request saved as new' : 'Request saved');
      window.setTimeout(() => setRequestActionMessage(null), 1600);
    } catch (err) {
      setRequestActionMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function copyCurlCommand() {
    const executableRequest = buildExecutableRequest(
      request,
      queryParams,
      activeEnvironment?.variables ?? [],
    );
    setRequestActionMessage(null);
    try {
      await navigator.clipboard.writeText(buildCurlCommand(executableRequest));
      setIsCurlCopied(true);
      setRequestActionMessage('cURL copied');
      window.setTimeout(() => {
        setIsCurlCopied(false);
        setRequestActionMessage(null);
      }, 1600);
    } catch (err) {
      setRequestActionMessage(err instanceof Error ? err.message : String(err));
    }
  }

  function importCurlCommand() {
    try {
      const importedRequest = parseCurlCommand(curlImportValue);
      loadHistoryRequest(importedRequest, 'Imported cURL');
      setActiveCollectionId(null);
      setActiveRequestId(null);
      setResponse(null);
      setTabResponse(activeTabId, null);
      setCurlImportError(null);
      setCurlImportValue('');
      setIsCurlImportOpen(false);
    } catch (err) {
      setCurlImportError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <section className="request-builder" data-active-tab={activeTab.toLowerCase()}>
      <div className="request-title-row">
        <Input
          onChange={(event) => setName(event.target.value)}
          placeholder="Request name"
          value={requestName}
        />
        {isDetachedDraft ? (
          <Select
            aria-label="Save target collection"
            disabled={saveTargetCollections.length === 0}
            onChange={(event) => setSaveTargetCollectionId(event.target.value)}
            title="Collection for Save As"
            value={saveTargetCollectionId}
          >
            {saveTargetCollections.length === 0 ? (
              <option value="">No collections</option>
            ) : (
              saveTargetCollections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))
            )}
          </Select>
        ) : null}
        <Button
          icon={<Upload size={14} />}
          onClick={() => setIsCurlImportOpen((value) => !value)}
          title="Import cURL"
          type="button"
        >
          Import
        </Button>
        <Button
          disabled={!effectiveSaveCollectionId || isSaving}
          icon={<Save size={14} />}
          onClick={saveCurrentRequest}
          title={effectiveSaveCollectionId ? 'Save request' : 'Create a collection first'}
          type="button"
        >
          {isSaving ? 'Saving' : isDetachedDraft ? 'Save As' : 'Save'}
        </Button>
        <Button
          icon={<Copy size={14} />}
          onClick={copyCurlCommand}
          title="Copy cURL"
          type="button"
        >
          {isCurlCopied ? 'Copied' : 'cURL'}
        </Button>
      </div>
      {requestActionMessage ? (
        <div className="request-action-message" role="status">
          {requestActionMessage}
        </div>
      ) : null}
      {isCurlImportOpen ? (
        <div className="request-curl-import">
          <textarea
            className="request-body-textarea"
            onChange={(event) => {
              setCurlImportValue(event.target.value);
              setCurlImportError(null);
            }}
            placeholder="curl https://api.example.com"
            value={curlImportValue}
          />
          <div className="request-curl-import-actions">
            <Button onClick={importCurlCommand} type="button" variant="primary">
              Import cURL
            </Button>
            <Button
              onClick={() => {
                setIsCurlImportOpen(false);
                setCurlImportError(null);
              }}
              type="button"
            >
              Cancel
            </Button>
            {curlImportError ? <span className="request-error">{curlImportError}</span> : null}
          </div>
        </div>
      ) : null}
      <div className="request-builder-bar">
        <Select value={request.method} onChange={(event) => setMethod(event.target.value as HttpMethod)}>
          {METHODS.map((method) => (
            <option key={method} value={method}>
              {method}
            </option>
          ))}
        </Select>
        <Input value={request.url} onChange={(event) => setUrl(event.target.value)} />
        <Button
          disabled={isLoading}
          icon={<Send size={14} />}
          onClick={execute}
          type="button"
          variant="primary"
        >
          {isLoading ? 'Sending' : 'Send'}
        </Button>
      </div>
      {unresolvedVariables.length > 0 ? (
        <div className="request-variable-warning" role="status">
          Missing variables: {unresolvedVariables.join(', ')}
        </div>
      ) : null}
      <div className="request-editor-tabs">
        {EDITOR_TABS.map((tab) => (
          <button
            className={tab === activeTab ? 'request-editor-tab active' : 'request-editor-tab'}
            key={tab}
            onClick={() => setActiveTab(tab)}
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>
      <div className="request-editor-panel">
        {activeTab === 'Params' ? <ParamsEditor /> : null}
        {activeTab === 'Headers' ? <HeadersEditor /> : null}
        {activeTab === 'Body' ? <BodyEditor /> : null}
        {activeTab === 'Auth' ? <AuthEditor /> : null}
      </div>
      {error ? <div className="request-error">{error}</div> : null}
    </section>
  );
}

function buildUrlWithParams(url: string, queryParams: KeyValue[]): string {
  if (!url.trim()) return url;
  try {
    const parsed = new URL(url);
    for (const param of queryParams) {
      if (!param.enabled || !param.key.trim()) continue;
      parsed.searchParams.set(param.key.trim(), param.value);
    }
    return parsed.toString();
  } catch {
    return url;
  }
}
