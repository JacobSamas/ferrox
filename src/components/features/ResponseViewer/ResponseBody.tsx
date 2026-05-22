import { Check, Copy, Download } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
  const [copyError, setCopyError] = useState<string | null>(null);
  const isBinary = response.body_encoding === 'base64';
  const imageMimeType = isBinary ? responseImageMimeType(response) : null;
  const body = responseBodyText(response, viewMode, isBinary);
  const matchCount = useMemo(() => countMatches(body, query), [body, query]);
  const tokens = useMemo(() => (!isBinary && response.is_json && viewMode === 'pretty' ? tokenizeJson(body) : null), [
    body,
    isBinary,
    response.is_json,
    viewMode,
  ]);

  useEffect(() => {
    setViewMode(response.is_json ? 'pretty' : 'raw');
  }, [response.body_encoding, response.is_json]);

  async function copyBody() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(isBinary ? response.body : body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : String(error));
    }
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
        {copyError ? <span className="response-copy-error">{copyError}</span> : null}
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
      {imageMimeType ? (
        <div className="response-image-preview">
          <img alt="Response body preview" src={`data:${imageMimeType};base64,${response.body}`} />
        </div>
      ) : (
        <pre className="response-body">
          {tokens
            ? tokens.map((token, index) => (
                <span className={`json-token json-token-${token.kind}`} key={`${index}-${token.kind}`}>
                  {renderSearchSegments(token.value, query, `${index}-${token.kind}`)}
                </span>
              ))
            : renderSearchSegments(body, query, 'raw')}
        </pre>
      )}
    </div>
  );
}

function responseBodyText(response: FeroxResponse, viewMode: BodyViewMode, isBinary: boolean): string {
  if (isBinary) {
    return `Binary response encoded as base64 (${response.body_size_bytes} bytes). Use Save to download the original body.`;
  }
  return viewMode === 'pretty' && response.is_json ? prettyJson(response.body) : response.body;
}

function responseImageMimeType(response: FeroxResponse): string | null {
  const contentType = response.headers
    .find((header) => header.key.toLowerCase() === 'content-type')
    ?.value.split(';')[0]
    ?.trim()
    .toLowerCase();
  return contentType?.startsWith('image/') ? contentType : null;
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
