// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EnvironmentEditor } from '../src/components/features/EnvironmentBar/EnvironmentEditor';
import { useEnvironmentStore } from '../src/store/environmentStore';

vi.mock('../src/hooks/useEnvironments', () => ({
  useEnvironments: () => ({
    activate: vi.fn(),
    create: vi.fn(),
    deleteVariable: vi.fn(),
    rename: vi.fn(),
    remove: vi.fn(),
    upsertVariable: vi.fn(),
  }),
}));

describe('EnvironmentEditor', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    useEnvironmentStore.setState({
      activeEnvironmentId: 'env-1',
      environments: [
        {
          id: 'env-1',
          name: 'Local',
          is_active: true,
          created_at: 1,
          updated_at: 1,
          variables: [
            {
              id: 'variable-1',
              environment_id: 'env-1',
              key: 'API_URL',
              value: 'https://api.example.com',
              is_secret: false,
              is_enabled: true,
            },
            {
              id: 'variable-2',
              environment_id: 'env-1',
              key: 'TOKEN',
              value: 'secret-token',
              is_secret: true,
              is_enabled: true,
            },
          ],
        },
      ],
    });
  });

  it('filters environment variables by key and value', () => {
    render(<EnvironmentEditor />);

    fireEvent.change(screen.getByLabelText('Search environment variables'), {
      target: { value: 'api' },
    });

    expect(screen.getByDisplayValue('API_URL')).toBeTruthy();
    expect(screen.queryByDisplayValue('TOKEN')).toBeNull();
    expect(screen.getByText('1/2 variables')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search environment variables'), {
      target: { value: 'missing' },
    });

    expect(screen.getByText('No matching variables')).toBeTruthy();
  });
});
