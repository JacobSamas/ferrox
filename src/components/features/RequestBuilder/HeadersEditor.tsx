import { X } from 'lucide-react';
import { useRequestStore } from '../../../store/requestStore';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';

export function HeadersEditor() {
  const headers = useRequestStore((state) => state.activeRequest.headers);
  const setHeader = useRequestStore((state) => state.setHeader);
  const addHeader = useRequestStore((state) => state.addHeader);
  const removeHeader = useRequestStore((state) => state.removeHeader);

  return (
    <div className="key-value-editor">
      {headers.map((header, index) => (
        <div className="key-value-row" key={index}>
          <input
            checked={header.enabled}
            className="key-value-enabled"
            onChange={(event) => setHeader(index, { enabled: event.target.checked })}
            type="checkbox"
          />
          <Input
            onChange={(event) => setHeader(index, { key: event.target.value })}
            placeholder="Header"
            value={header.key}
          />
          <Input
            onChange={(event) => setHeader(index, { value: event.target.value })}
            placeholder="Value"
            value={header.value}
          />
          <Button
            aria-label="Remove header"
            icon={<X size={14} />}
            onClick={() => removeHeader(index)}
            type="button"
          />
        </div>
      ))}
      <div>
        <Button onClick={addHeader} type="button">
          Add header
        </Button>
      </div>
    </div>
  );
}
