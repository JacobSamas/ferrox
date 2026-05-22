import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { KeyValue } from '../../../types/common';
import { Button } from '../../ui/Button';
import './ResponseHeaders.css';

interface ResponseHeadersProps {
  headers: KeyValue[];
}

export function ResponseHeaders({ headers }: ResponseHeadersProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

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
        <span>Headers</span>
        {copyError ? <span className="response-headers-error">{copyError}</span> : null}
        <Button
          icon={copied ? <Check size={13} /> : <Copy size={13} />}
          onClick={copyHeaders}
          type="button"
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      {headers.map((header) => (
        <div className="response-header" key={`${header.key}-${header.value}`}>
          <span>{header.key}</span>
          <code>{header.value}</code>
        </div>
      ))}
    </div>
  );
}
