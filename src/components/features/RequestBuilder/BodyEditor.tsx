import { useRequestStore } from '../../../store/requestStore';
import type { BodyType } from '../../../types/request';
import { Select } from '../../ui/Select';

const BODY_TYPES: BodyType[] = ['none', 'json', 'form', 'raw', 'binary'];

export function BodyEditor() {
  const bodyType = useRequestStore((state) => state.activeRequest.body_type);
  const body = useRequestStore((state) => state.activeRequest.body);
  const setBodyType = useRequestStore((state) => state.setBodyType);
  const setBody = useRequestStore((state) => state.setBody);
  const canEditBody = bodyType !== 'none' && bodyType !== 'binary';

  return (
    <div>
      <div className="request-body-controls">
        <Select
          value={bodyType}
          onChange={(event) => setBodyType(event.target.value as BodyType)}
        >
          {BODY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
      </div>
      <textarea
        className="request-body-textarea"
        disabled={!canEditBody}
        onChange={(event) => setBody(event.target.value)}
        placeholder={canEditBody ? 'Request body' : 'Body disabled for this mode'}
        value={body ?? ''}
      />
    </div>
  );
}
