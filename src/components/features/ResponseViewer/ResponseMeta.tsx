import { formatBytes, formatDuration } from '../../../lib/format';
import type { FeroxResponse } from '../../../types/response';
import { Badge } from '../../ui/Badge';
import './ResponseMeta.css';

interface ResponseMetaProps {
  response: FeroxResponse;
}

export function ResponseMeta({ response }: ResponseMetaProps) {
  const tone = response.status < 300 ? 'success' : response.status < 400 ? 'info' : response.status < 500 ? 'warning' : 'error';
  return (
    <div className="response-meta">
      <Badge tone={tone}>{response.status}</Badge>
      <span>{response.status_text}</span>
      <Badge>{formatDuration(response.duration_ms)}</Badge>
      <Badge>{formatBytes(response.body_size_bytes)}</Badge>
    </div>
  );
}
