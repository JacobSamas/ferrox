import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useEnvironments } from '../../../hooks/useEnvironments';
import { useEnvironmentStore } from '../../../store/environmentStore';
import { Button } from '../../ui/Button';
import { Select } from '../../ui/Select';
import { EnvironmentEditor } from './EnvironmentEditor';
import './EnvironmentBar.css';

export function EnvironmentBar() {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const { refresh, activate, create } = useEnvironments();

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  async function createEnvironment() {
    const environment = await create('Local');
    await activate(environment.id);
    setIsEditorOpen(true);
  }

  return (
    <>
      <div className="environment-bar">
        <Select
          value={activeEnvironmentId ?? ''}
          onChange={(event) => activate(event.target.value || null).catch(() => undefined)}
        >
          <option value="">No environment</option>
          {environments.map((environment) => (
            <option key={environment.id} value={environment.id}>
              {environment.name}
            </option>
          ))}
        </Select>
        <Button
          icon={<Plus size={14} />}
          onClick={createEnvironment}
          title="Create environment"
          type="button"
        />
        <Button onClick={() => setIsEditorOpen((value) => !value)} type="button">
          Variables
        </Button>
      </div>
      {isEditorOpen ? <EnvironmentEditor /> : null}
    </>
  );
}
