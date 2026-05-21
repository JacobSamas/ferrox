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

  return null;
}
