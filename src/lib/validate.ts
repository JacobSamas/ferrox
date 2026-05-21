import type { FeroxRequest } from '../types/request';

export function validateRequest(request: FeroxRequest): string | null {
  if (!request.url.trim()) return 'URL is required';
  try {
    new URL(request.url);
    return null;
  } catch {
    return 'URL must be absolute';
  }
}
