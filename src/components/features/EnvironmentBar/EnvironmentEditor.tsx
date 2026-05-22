import { Download, Save, Search, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useEnvironments } from '../../../hooks/useEnvironments';
import {
  buildEnvironmentExport,
  environmentExportFileName,
  importEnvironment,
} from '../../../lib/environmentExport';
import { downloadTextFile } from '../../../lib/export';
import { useEnvironmentStore } from '../../../store/environmentStore';
import type { EnvVariable } from '../../../types/environment';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';

export function EnvironmentEditor() {
  const [draft, setDraft] = useState<EnvVariable>(emptyVariable(''));
  const [environmentName, setEnvironmentName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [variableSearch, setVariableSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const { activate, create, deleteVariable, rename, remove, upsertVariable } = useEnvironments();
  const activeEnvironment = environments.find((environment) => environment.id === activeEnvironmentId);
  const normalizedVariableSearch = variableSearch.trim().toLowerCase();
  const visibleVariables = activeEnvironment
    ? activeEnvironment.variables.filter((variable) =>
        normalizedVariableSearch ? variableMatchesSearch(variable, normalizedVariableSearch) : true,
      )
    : [];

  useEffect(() => {
    setEnvironmentName(activeEnvironment?.name ?? '');
  }, [activeEnvironment?.name]);

  if (!activeEnvironment) {
    return (
      <div className="environment-editor">
        <span className="environment-editor-title">No active environment</span>
        <div className="environment-empty-actions">
          <Button icon={<Upload size={14} />} onClick={() => fileInputRef.current?.click()} type="button">
            Import
          </Button>
          <input
            accept=".json,.env.json"
            className="environment-import-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                importEnvironmentFile(file).catch((error: unknown) =>
                  setImportError(error instanceof Error ? error.message : String(error)),
                );
              }
            }}
            ref={fileInputRef}
            type="file"
          />
        </div>
        {importError ? <span className="environment-import-error">{importError}</span> : null}
      </div>
    );
  }

  async function saveVariable(variable: EnvVariable) {
    if (!activeEnvironment) return;
    if (!variable.key.trim()) {
      setEditorMessage('Variable name is required');
      return;
    }
    setEditorMessage(null);
    try {
      await upsertVariable(activeEnvironment.id, { ...variable, key: variable.key.trim() });
      if (!variable.id) {
        setDraft(emptyVariable(activeEnvironment.id));
      }
      setEditorMessage('Variable saved');
      window.setTimeout(() => setEditorMessage(null), 1600);
    } catch (error) {
      setEditorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function renameEnvironment() {
    if (!activeEnvironment) return;
    if (!environmentName.trim()) {
      setEditorMessage('Environment name is required');
      return;
    }
    setEditorMessage(null);
    try {
      await rename(activeEnvironment.id, environmentName.trim());
      setEditorMessage('Environment renamed');
      window.setTimeout(() => setEditorMessage(null), 1600);
    } catch (error) {
      setEditorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function deleteEnvironment() {
    if (!activeEnvironment) return;
    if (!window.confirm(`Delete environment "${activeEnvironment.name}"?`)) return;
    setEditorMessage(null);
    try {
      await remove(activeEnvironment.id);
      await activate(null);
    } catch (error) {
      setEditorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  async function removeVariable(id: string) {
    setEditorMessage(null);
    try {
      await deleteVariable(id);
      setEditorMessage('Variable deleted');
      window.setTimeout(() => setEditorMessage(null), 1600);
    } catch (error) {
      setEditorMessage(error instanceof Error ? error.message : String(error));
    }
  }

  function exportEnvironment() {
    if (!activeEnvironment) return;
    downloadTextFile(
      environmentExportFileName(activeEnvironment),
      buildEnvironmentExport(activeEnvironment),
    );
  }

  async function importEnvironmentFile(file: File) {
    setImportError(null);
    try {
      const imported = importEnvironment(await file.text(), file.name);
      const environment = await create(imported.name);
      for (const variable of imported.variables) {
        await upsertVariable(environment.id, {
          id: '',
          environment_id: environment.id,
          key: variable.key,
          value: variable.value,
          is_secret: variable.is_secret,
          is_enabled: variable.is_enabled,
        });
      }
      await activate(environment.id);
      setEditorMessage('Environment imported');
      window.setTimeout(() => setEditorMessage(null), 1600);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : String(error));
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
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
        <Button icon={<Upload size={14} />} onClick={() => fileInputRef.current?.click()} type="button">
          Import
        </Button>
        <Button icon={<Download size={14} />} onClick={exportEnvironment} type="button">
          Export
        </Button>
        <Button icon={<Trash2 size={14} />} onClick={deleteEnvironment} type="button">
          Delete
        </Button>
        <input
          accept=".json,.env.json"
          className="environment-import-input"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              importEnvironmentFile(file).catch((error: unknown) =>
                setImportError(error instanceof Error ? error.message : String(error)),
              );
            }
          }}
          ref={fileInputRef}
          type="file"
        />
      </div>
      {importError ? <span className="environment-import-error">{importError}</span> : null}
      {editorMessage ? (
        <span className="environment-editor-message" role="status">
          {editorMessage}
        </span>
      ) : null}
      <div className="environment-variable-toolbar">
        <span className="environment-editor-title">
          {normalizedVariableSearch
            ? `${visibleVariables.length}/${activeEnvironment.variables.length} variables`
            : 'Variables'}
        </span>
        <label className="environment-variable-search">
          <Search size={14} />
          <Input
            aria-label="Search environment variables"
            onChange={(event) => setVariableSearch(event.target.value)}
            placeholder="Search variables"
            value={variableSearch}
          />
        </label>
      </div>
      {visibleVariables.map((variable) => (
        <VariableRow
          onDelete={removeVariable}
          key={variable.id}
          onSave={saveVariable}
          variable={variable}
        />
      ))}
      {activeEnvironment.variables.length > 0 && visibleVariables.length === 0 ? (
        <span className="environment-variable-empty">No matching variables</span>
      ) : null}
      <VariableRow
        onChange={setDraft}
        onDelete={removeVariable}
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
        onClick={() => {
          if (window.confirm(`Delete variable "${localVariable.key || 'Untitled'}"?`)) {
            onDelete(localVariable.id);
          }
        }}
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

function variableMatchesSearch(variable: EnvVariable, query: string): boolean {
  return variable.key.toLowerCase().includes(query) || variable.value.toLowerCase().includes(query);
}
