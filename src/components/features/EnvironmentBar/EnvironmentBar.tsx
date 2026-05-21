import { useEffect } from 'react';
import { useEnvironments } from '../../../hooks/useEnvironments';
import { useEnvironmentStore } from '../../../store/environmentStore';
import { Select } from '../../ui/Select';
import './EnvironmentBar.css';

export function EnvironmentBar() {
  const environments = useEnvironmentStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentStore((state) => state.activeEnvironmentId);
  const setActiveEnvironmentId = useEnvironmentStore((state) => state.setActiveEnvironmentId);
  const { refresh } = useEnvironments();

  useEffect(() => {
    refresh().catch(() => undefined);
  }, [refresh]);

  return (
    <div className="environment-bar">
      <Select value={activeEnvironmentId ?? ''} onChange={(event) => setActiveEnvironmentId(event.target.value || null)}>
        <option value="">No environment</option>
        {environments.map((environment) => (
          <option key={environment.id} value={environment.id}>
            {environment.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
