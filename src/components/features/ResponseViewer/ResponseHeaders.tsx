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

  async function copyHeaders() {
    await navigator.clipboard.writeText(headers.map((header) => `${header.key}: ${header.value}`).join('\n'));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="response-headers">
      <div className="response-headers-toolbar">
        <span>Headers</span>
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
