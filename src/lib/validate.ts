import { isValidBase64Body } from './binaryBody';
import { isFormFileField, parseFormBody } from './formBody';
import type { FeroxRequest } from '../types/request';

export function validateRequest(request: FeroxRequest): string | null {
  if (!request.url.trim()) return 'URL is required';
  try {
    new URL(request.url);
  } catch {
    return 'URL must be absolute';
  }

  if (request.body_type === 'json' && request.body?.trim()) {
    try {
      JSON.parse(request.body);
    } catch {
      return 'JSON body is invalid';
    }
  }

  if (request.body_type === 'binary') {
    if (!request.body?.trim()) return 'Binary body file is required';
    if (!isValidBase64Body(request.body)) return 'Binary body is invalid';
  }

  if (request.body_type === 'multipart') {
    for (const field of parseFormBody(request.body)) {
      if (field.enabled && isFormFileField(field) && !isValidBase64Body(field.value)) {
        return 'Multipart file body is invalid';
      }
    }
  }

  const authError = validateAuthConfig(request);
  if (authError) return authError;

  return null;
}

function validateAuthConfig(request: FeroxRequest): string | null {
  if (request.auth_type === 'none') return null;

  if (request.auth_type === 'bearer' && !stringField(request.auth_config, 'token')) {
    return 'Bearer token is required';
  }

  if (request.auth_type === 'oauth2' && !stringField(request.auth_config, 'token')) {
    return 'OAuth2 access token is required';
  }

  if (request.auth_type === 'basic' && !stringField(request.auth_config, 'username')) {
    return 'Basic auth username is required';
  }

  if (request.auth_type === 'apikey') {
    if (!stringField(request.auth_config, 'key')) return 'API key name is required';
    if (!stringField(request.auth_config, 'value')) return 'API key value is required';
  }

  return null;
}

function stringField(config: Record<string, unknown>, field: string): string {
  const value = config[field];
  return typeof value === 'string' ? value.trim() : '';
}
