import { useRequestStore } from '../../../store/requestStore';
import type { AuthType } from '../../../types/request';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';

const AUTH_TYPES: AuthType[] = ['none', 'bearer', 'basic', 'apikey', 'oauth2'];

export function AuthEditor() {
  const authType = useRequestStore((state) => state.activeRequest.auth_type);
  const authConfig = useRequestStore((state) => state.activeRequest.auth_config);
  const setAuthType = useRequestStore((state) => state.setAuthType);
  const setAuthField = useRequestStore((state) => state.setAuthField);

  return (
    <div className="request-auth-grid">
      <Select value={authType} onChange={(event) => setAuthType(event.target.value as AuthType)}>
        {AUTH_TYPES.map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </Select>
      {authType === 'bearer' ? (
        <Input
          onChange={(event) => setAuthField('token', event.target.value)}
          placeholder="Bearer token"
          value={stringValue(authConfig.token)}
        />
      ) : null}
      {authType === 'basic' ? (
        <div className="request-auth-fields">
          <Input
            onChange={(event) => setAuthField('username', event.target.value)}
            placeholder="Username"
            value={stringValue(authConfig.username)}
          />
          <Input
            onChange={(event) => setAuthField('password', event.target.value)}
            placeholder="Password"
            type="password"
            value={stringValue(authConfig.password)}
          />
        </div>
      ) : null}
      {authType === 'apikey' ? (
        <div className="request-auth-grid">
          <Select
            value={stringValue(authConfig.in) || 'header'}
            onChange={(event) => setAuthField('in', event.target.value)}
          >
            <option value="header">Header</option>
            <option value="query">Query parameter</option>
          </Select>
          <div className="request-auth-fields">
            <Input
              onChange={(event) => setAuthField('key', event.target.value)}
              placeholder={stringValue(authConfig.in) === 'query' ? 'Query parameter name' : 'Header name'}
              value={stringValue(authConfig.key)}
            />
            <Input
              onChange={(event) => setAuthField('value', event.target.value)}
              placeholder={stringValue(authConfig.in) === 'query' ? 'Query parameter value' : 'Header value'}
              value={stringValue(authConfig.value)}
            />
          </div>
        </div>
      ) : null}
      {authType === 'oauth2' ? (
        <div className="request-auth-grid">
          <Input
            onChange={(event) => setAuthField('token', event.target.value)}
            placeholder="Access token"
            value={stringValue(authConfig.token)}
          />
          <span className="request-auth-note">OAuth2 currently sends a bearer access token.</span>
        </div>
      ) : null}
    </div>
  );
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
