import { X } from 'lucide-react';
import { useRequestStore } from '../../../store/requestStore';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';

export function ParamsEditor() {
  const params = useRequestStore((state) => state.queryParams);
  const setQueryParam = useRequestStore((state) => state.setQueryParam);
  const addQueryParam = useRequestStore((state) => state.addQueryParam);
  const removeQueryParam = useRequestStore((state) => state.removeQueryParam);

  return (
    <div className="key-value-editor">
      {params.map((param, index) => (
        <div className="key-value-row" key={index}>
          <input
            checked={param.enabled}
            className="key-value-enabled"
            onChange={(event) => setQueryParam(index, { enabled: event.target.checked })}
            type="checkbox"
          />
          <Input
            onChange={(event) => setQueryParam(index, { key: event.target.value })}
            placeholder="Parameter"
            value={param.key}
          />
          <Input
            onChange={(event) => setQueryParam(index, { value: event.target.value })}
            placeholder="Value"
            value={param.value}
          />
          <Button
            aria-label="Remove parameter"
            icon={<X size={14} />}
            onClick={() => removeQueryParam(index)}
            type="button"
          />
        </div>
      ))}
      <div>
        <Button onClick={addQueryParam} type="button">
          Add parameter
        </Button>
      </div>
    </div>
  );
}
