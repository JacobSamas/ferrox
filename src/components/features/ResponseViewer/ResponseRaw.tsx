import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FeroxResponse } from '../../../types/response';
import { Button } from '../../ui/Button';
import './ResponseRaw.css';

interface ResponseRawProps {
  response: FeroxResponse;
}

export function ResponseRaw({ response }: ResponseRawProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const rawResponse = useMemo(() => buildRawResponse(response), [response]);

  async function copyRawResponse() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(rawResponse);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <div className="response-raw-panel">
      <div className="response-raw-toolbar">
        <span>Raw response</span>
        {copyError ? <span className="response-raw-error">{copyError}</span> : null}
        <Button
          icon={copied ? <Check size={13} /> : <Copy size={13} />}
          onClick={copyRawResponse}
          type="button"
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <pre className="response-raw">{rawResponse}</pre>
    </div>
  );
}

function buildRawResponse(response: FeroxResponse): string {
  const statusLine = `HTTP ${response.status} ${response.status_text}`.trimEnd();
  const headers = response.headers.map((header) => `${header.key}: ${header.value}`).join('\n');
  const body =
    response.body_encoding === 'base64'
      ? `[binary response encoded as base64]\n${response.body}`
      : response.body;

  return [statusLine, headers, '', body].join('\n');
}
