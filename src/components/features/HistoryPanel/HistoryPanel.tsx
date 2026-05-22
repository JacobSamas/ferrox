import { Play, RefreshCcw, Save, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDuration } from '../../../lib/format';
import { parseHistoryRequest, parseHistoryResponse } from '../../../lib/history';
import { buildExecutableRequest } from '../../../lib/request';
import { api, type HistoryEntry } from '../../../lib/tauri';
import { validateRequest } from '../../../lib/validate';
import { useCollectionStore } from '../../../store/collectionStore';
import { useEnvironmentStore } from '../../../store/environmentStore';
import { useRequestStore } from '../../../store/requestStore';
import { useResponseStore } from '../../../store/responseStore';
import { useTabStore } from '../../../store/tabStore';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import './HistoryPanel.css';

const HISTORY_RETENTION_KEY = 'ferrox.history.retentionDays';
const RETENTION_OPTIONS = [
  { label: 'Forever', value: '0' },
  { label: '7 days', value: '7' },
  { label: '30 days', value: '30' },
  { label: '90 days', value: '90' },
] as const;

export function HistoryPanel() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [historyActionMessage, setHistoryActionMessage] = useState<string | null>(null);
  const [replayError, setReplayError] = useState<string | null>(null);
  const [replayingEntryId, setReplayingEntryId] = useState<string | null>(null);
  const [retentionDays, setRetentionDays] = useState(readHistoryRetention);
  const [saveTargetCollectionId, setSaveTargetCollectionId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const loadHistoryRequest = useRequestStore((state) => state.loadHistoryRequest);
  const setResponse = useResponseStore((state) => state.setResponse);
  const setTabResponse = useResponseStore((state) => state.setTabResponse);
  const activeTabId = useTabStore((state) => state.activeTabId);
  const collections = useCollectionStore((state) => state.collections);
  const requestsByCollectionId = useCollectionStore((state) => state.requestsByCollectionId);
  const activeCollectionId = useCollectionStore((state) => state.activeCollectionId);
  const setRequests = useCollectionStore((state) => state.setRequests);
  const setActiveCollectionId = useCollectionStore((state) => state.setActiveCollectionId);
  const setActiveRequestId = useCollectionStore((state) => state.setActiveRequestId);
  const effectiveSaveCollectionId = activeCollectionId ?? saveTargetCollectionId;
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const visibleEntries = normalizedSearchTerm
    ? entries.filter((entry) => historyEntryMatchesSearch(entry, normalizedSearchTerm))
    : entries;

  async function refresh() {
    setEntries(await api.getHistory(50));
  }

  function applyRetention(nextRetentionDays: string) {
    setRetentionDays(nextRetentionDays);
    window.localStorage.setItem(HISTORY_RETENTION_KEY, nextRetentionDays);
  }

  async function clear() {
    if (!window.confirm('Clear all history? This cannot be undone.')) return;
    await api.clearHistory();
    await refresh();
  }

  async function deleteEntry(id: string) {
    await api.deleteHistoryEntry(id);
    await refresh();
  }

  async function saveEntry(entry: HistoryEntry) {
    if (!effectiveSaveCollectionId) return;
    const request = parseHistoryRequest(entry.request_snapshot);
    if (!request) return;

    const now = Math.floor(Date.now() / 1000);
    const targetRequests = requestsByCollectionId[effectiveSaveCollectionId] ?? [];
    const sortOrder = targetRequests.reduce((max, item) => Math.max(max, item.sort_order), 0) + 1;

    setHistoryActionMessage(null);
    try {
      await api.saveRequest({
        ...request,
        id: '',
        collection_id: effectiveSaveCollectionId,
        name: requestNameFromEntry(entry),
        sort_order: sortOrder,
        created_at: now,
        updated_at: now,
      });
      setRequests(effectiveSaveCollectionId, await api.getRequests(effectiveSaveCollectionId));
      setHistoryActionMessage('History entry saved');
      window.setTimeout(() => setHistoryActionMessage(null), 1600);
    } catch (error) {
      setHistoryActionMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function replayEntry(entry: HistoryEntry) {
    if (replayingEntryId) return;
    const request = parseHistoryRequest(entry.request_snapshot);
    if (!request) return;
    const activeEnvironment = environments.find((environment) => environment.id === activeEnvironmentId);
    const executableRequest = buildExecutableRequest(request, [], activeEnvironment?.variables ?? []);
    const validationError = validateRequest(executableRequest);
    const tabId = activeTabId;

    setReplayError(null);
    if (validationError) {
      setReplayError(validationError);
      setResponse(null);
      setTabResponse(tabId, null);
      return;
    }

    setReplayingEntryId(entry.id);
    setResponse(null);
    setTabResponse(tabId, null);
    try {
      const response = await api.executeRequest(executableRequest, activeEnvironmentId, entry.request_id);
      setTabResponse(tabId, response);
      if (useTabStore.getState().activeTabId === tabId) {
        setResponse(response);
      }
    } catch (error) {
      setReplayError(error instanceof Error ? error.message : String(error));
    } finally {
      setReplayingEntryId(null);
      window.dispatchEvent(new Event('ferrox:history-updated'));
    }
  }

  useEffect(() => {
    async function loadHistory() {
      const days = Number(retentionDays);
      if (days > 0) {
        await api.pruneHistory(days);
      }
      await refresh();
    }

    loadHistory().catch(() => undefined);
  }, [retentionDays]);

  useEffect(() => {
    if (activeCollectionId) return;
    if (collections.length === 0) {
      setSaveTargetCollectionId('');
      return;
    }
    if (!collections.some((collection) => collection.id === saveTargetCollectionId)) {
      setSaveTargetCollectionId(collections[0].id);
    }
  }, [activeCollectionId, collections, saveTargetCollectionId]);

  useEffect(() => {
    function refreshHistory() {
      refresh().catch(() => undefined);
    }

    window.addEventListener('ferrox:history-updated', refreshHistory);
    return () => window.removeEventListener('ferrox:history-updated', refreshHistory);
  }, []);

  return (
    <section className="history-panel">
      <div className="history-header">
        <span>{normalizedSearchTerm ? `${visibleEntries.length}/${entries.length} history` : 'History'}</span>
        <div className="history-actions">
          <Select
            aria-label="History retention"
            className="history-retention"
            onChange={(event) => applyRetention(event.target.value)}
            title="History retention"
            value={retentionDays}
          >
            {RETENTION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Button
            aria-label="Refresh history"
            icon={<RefreshCcw size={13} />}
            onClick={refresh}
            type="button"
          />
          <Button
            aria-label="Clear history"
            icon={<Trash2 size={13} />}
            onClick={clear}
            type="button"
          />
        </div>
      </div>
      <label className="history-search">
        <Search size={14} />
        <Input
          aria-label="Search history"
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search method, URL, status, or date"
          value={searchTerm}
        />
      </label>
      {collections.length > 0 && !activeCollectionId ? (
        <Select
          aria-label="History save target collection"
          className="history-save-target"
          onChange={(event) => setSaveTargetCollectionId(event.target.value)}
          title="Collection for saved history entries"
          value={saveTargetCollectionId}
        >
          {collections.map((collection) => (
            <option key={collection.id} value={collection.id}>
              {collection.name}
            </option>
          ))}
        </Select>
      ) : null}
      <div className="history-list">
        {historyActionMessage ? (
          <div className="history-action-message" role="status">
            {historyActionMessage}
          </div>
        ) : null}
        {replayError ? (
          <div className="history-error" role="alert">
            {replayError}
          </div>
        ) : null}
        {visibleEntries.map((entry) => (
          <HistoryRow
            entry={entry}
            key={entry.id}
            onOpen={() => {
              const request = parseHistoryRequest(entry.request_snapshot);
              if (!request) return;
              const response = parseHistoryResponse(entry.response_snapshot);
              loadHistoryRequest(request, requestNameFromEntry(entry));
              setActiveCollectionId(null);
              setActiveRequestId(null);
              setResponse(response);
              setTabResponse(activeTabId, response);
            }}
            onDelete={() => deleteEntry(entry.id)}
            onReplay={() => replayEntry(entry)}
            onSave={() => saveEntry(entry)}
            replaying={replayingEntryId === entry.id}
            saveDisabled={!effectiveSaveCollectionId}
          />
        ))}
        {entries.length === 0 ? <span className="history-empty">No requests yet</span> : null}
        {entries.length > 0 && visibleEntries.length === 0 ? (
          <span className="history-empty">No matching history</span>
        ) : null}
      </div>
    </section>
  );
}

function historyEntryMatchesSearch(entry: HistoryEntry, term: string): boolean {
  return (
    entry.method.toLowerCase().includes(term) ||
    entry.url.toLowerCase().includes(term) ||
    String(entry.status ?? 'ERR').toLowerCase().includes(term) ||
    formatHistoryTimestamp(entry.executed_at).toLowerCase().includes(term)
  );
}

interface HistoryRowProps {
  entry: HistoryEntry;
  onDelete: () => void;
  onOpen: () => void;
  onReplay: () => void;
  onSave: () => void;
  replaying: boolean;
  saveDisabled: boolean;
}

function HistoryRow({
  entry,
  onDelete,
  onOpen,
  onReplay,
  onSave,
  replaying,
  saveDisabled,
}: HistoryRowProps) {
  const executedAt = formatHistoryTimestamp(entry.executed_at);

  return (
    <div className="history-row">
      <button className="history-row-open" onClick={onOpen} title={entry.url} type="button">
        <div className="history-row-main">
          <Badge tone={statusTone(entry.status)}>{entry.method}</Badge>
          <span>{entry.url}</span>
        </div>
        <div className="history-row-meta">
          <span>{executedAt}</span>
          <span>{entry.status ?? 'ERR'}</span>
          <span>{entry.duration_ms === null ? '' : formatDuration(entry.duration_ms)}</span>
        </div>
      </button>
      <Button
        aria-label={`Replay history entry for ${entry.method} ${entry.url}`}
        className="history-row-action"
        disabled={replaying}
        icon={<Play size={13} />}
        onClick={onReplay}
        title="Replay history entry"
        type="button"
      />
      <Button
        aria-label={`Save history entry for ${entry.method} ${entry.url}`}
        className="history-row-action"
        disabled={saveDisabled}
        icon={<Save size={13} />}
        onClick={onSave}
        title={saveDisabled ? 'Create a collection first' : 'Save history entry'}
        type="button"
      />
      <Button
        aria-label={`Delete history entry for ${entry.method} ${entry.url}`}
        className="history-row-action"
        icon={<Trash2 size={13} />}
        onClick={onDelete}
        title="Delete history entry"
        type="button"
      />
    </div>
  );
}

function statusTone(status: number | null) {
  if (status === null) return 'error';
  if (status < 300) return 'success';
  if (status < 400) return 'info';
  if (status < 500) return 'warning';
  return 'error';
}

function requestNameFromEntry(entry: HistoryEntry) {
  try {
    const url = new URL(entry.url);
    return `${entry.method} ${url.pathname || '/'}`;
  } catch {
    return `${entry.method} ${entry.url}`;
  }
}

function formatHistoryTimestamp(executedAt: number): string {
  const date = new Date(executedAt * 1000);
  const year = date.getUTCFullYear();
  const month = padDatePart(date.getUTCMonth() + 1);
  const day = padDatePart(date.getUTCDate());
  const hour = padDatePart(date.getUTCHours());
  const minute = padDatePart(date.getUTCMinutes());

  return `${year}-${month}-${day} ${hour}:${minute} UTC`;
}

function padDatePart(value: number): string {
  return String(value).padStart(2, '0');
}

function readHistoryRetention(): string {
  const saved = window.localStorage.getItem(HISTORY_RETENTION_KEY);
  if (!saved) return '0';
  return RETENTION_OPTIONS.some((option) => option.value === saved) ? saved : '0';
}
