import { RefreshCcw, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDuration } from '../../../lib/format';
import { parseHistoryRequest, parseHistoryResponse } from '../../../lib/history';
import { api, type HistoryEntry } from '../../../lib/tauri';
import { useCollectionStore } from '../../../store/collectionStore';
import { useRequestStore } from '../../../store/requestStore';
import { useResponseStore } from '../../../store/responseStore';
import { useTabStore } from '../../../store/tabStore';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import './HistoryPanel.css';

export function HistoryPanel() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const loadHistoryRequest = useRequestStore((state) => state.loadHistoryRequest);
  const setResponse = useResponseStore((state) => state.setResponse);
  const setTabResponse = useResponseStore((state) => state.setTabResponse);
  const activeTabId = useTabStore((state) => state.activeTabId);
  const setActiveCollectionId = useCollectionStore((state) => state.setActiveCollectionId);
  const setActiveRequestId = useCollectionStore((state) => state.setActiveRequestId);
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const visibleEntries = normalizedSearchTerm
    ? entries.filter((entry) => historyEntryMatchesSearch(entry, normalizedSearchTerm))
    : entries;

  async function refresh() {
    setEntries(await api.getHistory(50));
  }

  async function clear() {
    await api.clearHistory();
    await refresh();
  }

  async function deleteEntry(id: string) {
    await api.deleteHistoryEntry(id);
    await refresh();
  }

  useEffect(() => {
    refresh().catch(() => undefined);
  }, []);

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
      <div className="history-list">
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
}

function HistoryRow({ entry, onDelete, onOpen }: HistoryRowProps) {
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
        aria-label={`Delete history entry for ${entry.method} ${entry.url}`}
        className="history-row-delete"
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
