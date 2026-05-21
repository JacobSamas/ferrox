import { RefreshCcw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDuration } from '../../../lib/format';
import { api, type HistoryEntry } from '../../../lib/tauri';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import './HistoryPanel.css';

export function HistoryPanel() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);

  async function refresh() {
    setEntries(await api.getHistory(50));
  }

  async function clear() {
    await api.clearHistory();
    await refresh();
  }

  useEffect(() => {
    refresh().catch(() => undefined);
  }, []);

  return (
    <section className="history-panel">
      <div className="history-header">
        <span>History</span>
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
      <div className="history-list">
        {entries.map((entry) => (
          <HistoryRow entry={entry} key={entry.id} />
        ))}
        {entries.length === 0 ? <span className="history-empty">No requests yet</span> : null}
      </div>
    </section>
  );
}

interface HistoryRowProps {
  entry: HistoryEntry;
}

function HistoryRow({ entry }: HistoryRowProps) {
  return (
    <div className="history-row" title={entry.url}>
      <div className="history-row-main">
        <Badge tone={statusTone(entry.status)}>{entry.method}</Badge>
        <span>{entry.url}</span>
      </div>
      <div className="history-row-meta">
        <span>{entry.status ?? 'ERR'}</span>
        <span>{entry.duration_ms === null ? '' : formatDuration(entry.duration_ms)}</span>
      </div>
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
