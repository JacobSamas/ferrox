import type { KeyValue } from '../../../types/common';
import './ResponseHeaders.css';

interface ResponseHeadersProps {
  headers: KeyValue[];
}

export function ResponseHeaders({ headers }: ResponseHeadersProps) {
  return (
    <div className="response-headers">
      {headers.map((header) => (
        <div className="response-header" key={`${header.key}-${header.value}`}>
          <span>{header.key}</span>
          <code>{header.value}</code>
        </div>
      ))}
    </div>
  );
}
