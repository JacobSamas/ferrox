import { Send } from 'lucide-react';
import { useRequest } from '../../../hooks/useRequest';
import { useKeyboard } from '../../../hooks/useKeyboard';
import { useRequestStore } from '../../../store/requestStore';
import type { HttpMethod } from '../../../types/request';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import './RequestBuilder.css';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export function RequestBuilder() {
  const request = useRequestStore((state) => state.activeRequest);
  const setMethod = useRequestStore((state) => state.setMethod);
  const setUrl = useRequestStore((state) => state.setUrl);
  const setBody = useRequestStore((state) => state.setBody);
  const { execute, isLoading, error } = useRequest();
  useKeyboard(execute);

  return (
    <section className="request-builder">
      <div className="request-builder-bar">
        <Select value={request.method} onChange={(event) => setMethod(event.target.value as HttpMethod)}>
          {METHODS.map((method) => (
            <option key={method} value={method}>
              {method}
            </option>
          ))}
        </Select>
        <Input value={request.url} onChange={(event) => setUrl(event.target.value)} />
        <Button
          disabled={isLoading}
          icon={<Send size={14} />}
          onClick={execute}
          type="button"
          variant="primary"
        >
          {isLoading ? 'Sending' : 'Send'}
        </Button>
      </div>
      <textarea
        className="request-body"
        onChange={(event) => setBody(event.target.value)}
        placeholder="JSON body"
        value={request.body ?? ''}
      />
      {error ? <div className="request-error">{error}</div> : null}
    </section>
  );
}
