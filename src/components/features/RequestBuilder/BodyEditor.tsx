import { X } from 'lucide-react';
import { arrayBufferToBase64 } from '../../../lib/binaryBody';
import {
  emptyFormField,
  fileFieldDescription,
  formFieldFileName,
  parseFormBody,
  serializeFormBody,
} from '../../../lib/formBody';
import { useRequestStore } from '../../../store/requestStore';
import type { KeyValue } from '../../../types/common';
import type { BodyType } from '../../../types/request';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';

const BODY_TYPES: BodyType[] = ['none', 'json', 'form', 'multipart', 'raw', 'binary'];

export function BodyEditor() {
  const bodyType = useRequestStore((state) => state.activeRequest.body_type);
  const body = useRequestStore((state) => state.activeRequest.body);
  const setBodyType = useRequestStore((state) => state.setBodyType);
  const setBody = useRequestStore((state) => state.setBody);
  const canEditBody = bodyType !== 'none' && bodyType !== 'binary';
  const formFields = bodyType === 'form' || bodyType === 'multipart' ? parseFormBody(body) : [];

  function updateFormField(index: number, patch: Partial<KeyValue>) {
    const next = formFields.map((field, itemIndex) =>
      itemIndex === index ? { ...field, ...patch } : field,
    );
    setBody(serializeFormBody(next));
  }

  function addFormField() {
    setBody(serializeFormBody([...formFields, emptyFormField()]));
  }

  function removeFormField(index: number) {
    setBody(serializeFormBody(formFields.filter((_, itemIndex) => itemIndex !== index)));
  }

  async function loadMultipartFile(index: number, file: File | null) {
    if (!file) return;
    updateFormField(index, {
      value: arrayBufferToBase64(await file.arrayBuffer()),
      description: fileFieldDescription(file.name),
    });
  }

  async function loadBinaryFile(file: File | null) {
    if (!file) return;
    setBody(arrayBufferToBase64(await file.arrayBuffer()));
  }

  function clearBinaryBody() {
    setBody(null);
  }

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
      {bodyType === 'binary' ? (
        <div className="binary-body-editor">
          <Input
            aria-label="Binary body file"
            key={body ? 'loaded' : 'empty'}
            onChange={(event) => void loadBinaryFile(event.target.files?.[0] ?? null)}
            type="file"
          />
          <div className="binary-body-actions">
            <span className="binary-body-status">
              {body ? 'Binary body loaded' : 'No binary body selected'}
            </span>
            <Button disabled={!body} onClick={clearBinaryBody} type="button">
              Clear
            </Button>
          </div>
        </div>
      ) : bodyType === 'form' || bodyType === 'multipart' ? (
        <div className="key-value-editor">
          {formFields.map((field, index) => (
            <div
              className={`key-value-row ${bodyType === 'multipart' ? 'multipart-key-value-row' : ''}`}
              key={index}
            >
              <input
                checked={field.enabled}
                className="key-value-enabled"
                onChange={(event) => updateFormField(index, { enabled: event.target.checked })}
                type="checkbox"
              />
              <Input
                onChange={(event) => updateFormField(index, { key: event.target.value })}
                placeholder="Field"
                value={field.key}
              />
              <Input
                disabled={formFieldFileName(field) !== null}
                onChange={(event) =>
                  updateFormField(index, { value: event.target.value, description: null })
                }
                placeholder={formFieldFileName(field) ?? 'Value'}
                value={formFieldFileName(field) ?? field.value}
              />
              {bodyType === 'multipart' ? (
                <Input
                  aria-label="Multipart file"
                  onChange={(event) =>
                    void loadMultipartFile(index, event.target.files?.[0] ?? null)
                  }
                  type="file"
                />
              ) : null}
              <Button
                aria-label="Remove form field"
                icon={<X size={14} />}
                onClick={() => removeFormField(index)}
                type="button"
              />
            </div>
          ))}
          <div>
            <Button onClick={addFormField} type="button">
              Add form field
            </Button>
          </div>
        </div>
      ) : (
        <textarea
          className="request-body-textarea"
          disabled={!canEditBody}
          onChange={(event) => setBody(event.target.value)}
          placeholder={canEditBody ? 'Request body' : 'Body disabled for this mode'}
          value={body ?? ''}
        />
      )}
    </div>
  );
}
