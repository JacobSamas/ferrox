import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { KeyValue } from '../../../types/common';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import './ResponseHeaders.css';

interface ResponseHeadersProps {
  headers: KeyValue[];
}

export function ResponseHeaders({ headers }: ResponseHeadersProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const visibleHeaders = useMemo(
    () =>
      normalizedQuery
        ? headers.filter((header) => headerMatchesSearch(header, normalizedQuery))
        : headers,
    [headers, normalizedQuery],
  );

  async function copyHeaders() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(headers.map((header) => `${header.key}: ${header.value}`).join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <div className="response-headers">
      <div className="response-headers-toolbar">
        <span>{normalizedQuery ? `${visibleHeaders.length}/${headers.length} headers` : 'Headers'}</span>
        <Input
          aria-label="Search response headers"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search headers"
          value={query}
        />
        {copyError ? <span className="response-headers-error">{copyError}</span> : null}
        <Button
          icon={copied ? <Check size={13} /> : <Copy size={13} />}
          onClick={copyHeaders}
          type="button"
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      {visibleHeaders.map((header) => (
        <div className="response-header" key={`${header.key}-${header.value}`}>
          <span>{header.key}</span>
          <code>{header.value}</code>
        </div>
      ))}
      {headers.length === 0 ? <span className="response-headers-empty">No response headers</span> : null}
      {headers.length > 0 && visibleHeaders.length === 0 ? (
        <span className="response-headers-empty">No matching headers</span>
      ) : null}
    </div>
  );
}

function headerMatchesSearch(header: KeyValue, query: string): boolean {
  return header.key.toLowerCase().includes(query) || header.value.toLowerCase().includes(query);
}
