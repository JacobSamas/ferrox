import { Check, Copy, Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { prettyJson } from '../../../lib/format';
import { countMatches, segmentMatches, tokenizeJson } from '../../../lib/highlight';
import { downloadResponseBody } from '../../../lib/responseExport';
import type { FeroxResponse } from '../../../types/response';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import './ResponseBody.css';

interface ResponseBodyProps {
  response: FeroxResponse;
}

type BodyViewMode = 'pretty' | 'raw';

export function ResponseBody({ response }: ResponseBodyProps) {
  const [viewMode, setViewMode] = useState<BodyViewMode>(response.is_json ? 'pretty' : 'raw');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const body = viewMode === 'pretty' && response.is_json ? prettyJson(response.body) : response.body;
  const matchCount = useMemo(() => countMatches(body, query), [body, query]);
  const tokens = useMemo(() => (response.is_json && viewMode === 'pretty' ? tokenizeJson(body) : null), [
    body,
    response.is_json,
    viewMode,
  ]);

  async function copyBody() {
    await navigator.clipboard.writeText(body);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="response-body-panel">
      <div className="response-body-toolbar">
        <Select value={viewMode} onChange={(event) => setViewMode(event.target.value as BodyViewMode)}>
          <option value="pretty" disabled={!response.is_json}>
            Pretty
          </option>
          <option value="raw">Raw</option>
        </Select>
        <Input
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search response"
          value={query}
        />
        <span className="response-search-count">{query ? `${matchCount} matches` : ''}</span>
        <Button
          icon={copied ? <Check size={14} /> : <Copy size={14} />}
          onClick={copyBody}
          type="button"
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button
          icon={<Download size={14} />}
          onClick={() => downloadResponseBody(response)}
          type="button"
        >
          Save
        </Button>
      </div>
      <pre className="response-body">
        {tokens
          ? tokens.map((token, index) => (
              <span className={`json-token json-token-${token.kind}`} key={`${index}-${token.kind}`}>
                {renderSearchSegments(token.value, query, `${index}-${token.kind}`)}
              </span>
            ))
          : renderSearchSegments(body, query, 'raw')}
      </pre>
    </div>
  );
}

function renderSearchSegments(value: string, query: string, keyPrefix: string) {
  return segmentMatches(value, query).map((segment, index) =>
    segment.isMatch ? (
      <mark className="response-search-match" key={`${keyPrefix}-${index}`}>
        {segment.value}
      </mark>
    ) : (
      <span key={`${keyPrefix}-${index}`}>{segment.value}</span>
    ),
  );
}
