import { Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useEnvironments } from '../../../hooks/useEnvironments';
import { useEnvironmentStore } from '../../../store/environmentStore';
import type { EnvVariable } from '../../../types/environment';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';

export function EnvironmentEditor() {
  const [draft, setDraft] = useState<EnvVariable>(emptyVariable(''));
  const [environmentName, setEnvironmentName] = useState('');
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const { activate, deleteVariable, rename, remove, upsertVariable } = useEnvironments();
  const activeEnvironment = environments.find((environment) => environment.id === activeEnvironmentId);

  useEffect(() => {
    setEnvironmentName(activeEnvironment?.name ?? '');
  }, [activeEnvironment?.name]);

  if (!activeEnvironment) {
    return (
      <div className="environment-editor">
        <span className="environment-editor-title">No active environment</span>
      </div>
    );
  }

  async function saveVariable(variable: EnvVariable) {
    if (!activeEnvironment) return;
    await upsertVariable(activeEnvironment.id, variable);
    if (!variable.id) {
      setDraft(emptyVariable(activeEnvironment.id));
    }
  }

  async function renameEnvironment() {
    if (!activeEnvironment) return;
    await rename(activeEnvironment.id, environmentName);
  }

  async function deleteEnvironment() {
    if (!activeEnvironment) return;
    if (!window.confirm(`Delete environment ${activeEnvironment.name}?`)) return;
    await remove(activeEnvironment.id);
    await activate(null);
  }

  return (
    <div className="environment-editor">
      <div className="environment-editor-header">
        <Input
          onChange={(event) => setEnvironmentName(event.target.value)}
          placeholder="Environment name"
          value={environmentName}
        />
        <Button icon={<Save size={14} />} onClick={renameEnvironment} type="button">
          Rename
        </Button>
        <Button icon={<Trash2 size={14} />} onClick={deleteEnvironment} type="button">
          Delete
        </Button>
      </div>
      <span className="environment-editor-title">Variables</span>
      {activeEnvironment.variables.map((variable) => (
        <VariableRow
          onDelete={deleteVariable}
          key={variable.id}
          onSave={saveVariable}
          variable={variable}
        />
      ))}
      <VariableRow
        onChange={setDraft}
        onDelete={deleteVariable}
        onSave={saveVariable}
        variable={{ ...draft, environment_id: activeEnvironment.id }}
      />
    </div>
  );
}

interface VariableRowProps {
  variable: EnvVariable;
  onSave: (variable: EnvVariable) => void;
  onDelete: (id: string) => void;
  onChange?: (variable: EnvVariable) => void;
}

function VariableRow({ variable, onSave, onDelete, onChange }: VariableRowProps) {
  const [localVariable, setLocalVariable] = useState(variable);

  useEffect(() => {
    setLocalVariable(variable);
  }, [variable]);

  function patch(patchValue: Partial<EnvVariable>) {
    const next = { ...localVariable, ...patchValue };
    setLocalVariable(next);
    onChange?.(next);
  }

  return (
    <div className="environment-variable-row">
      <input
        checked={localVariable.is_enabled}
        onChange={(event) => patch({ is_enabled: event.target.checked })}
        type="checkbox"
      />
      <Input
        onChange={(event) => patch({ key: event.target.value })}
        placeholder="Variable"
        value={localVariable.key}
      />
      <Input
        onChange={(event) => patch({ value: event.target.value })}
        placeholder="Value"
        type={localVariable.is_secret ? 'password' : 'text'}
        value={localVariable.value}
      />
      <label className="environment-secret-toggle">
        <input
          checked={localVariable.is_secret}
          onChange={(event) => patch({ is_secret: event.target.checked })}
          type="checkbox"
        />
        Secret
      </label>
      <Button
        icon={<Save size={14} />}
        onClick={() => onSave(localVariable)}
        type="button"
      >
        Save
      </Button>
      <Button
        disabled={!localVariable.id}
        icon={<Trash2 size={14} />}
        onClick={() => onDelete(localVariable.id)}
        type="button"
      />
    </div>
  );
}

function emptyVariable(environmentId: string): EnvVariable {
  return {
    id: '',
    environment_id: environmentId,
    key: '',
    value: '',
    is_secret: false,
    is_enabled: true,
  };
}
