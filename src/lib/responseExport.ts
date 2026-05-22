import type { FeroxResponse } from '../types/response';

const CONTENT_TYPE_EXTENSIONS: Array<[string, string]> = [
  ['application/json', 'json'],
  ['text/html', 'html'],
  ['text/css', 'css'],
  ['text/csv', 'csv'],
  ['text/xml', 'xml'],
  ['application/xml', 'xml'],
  ['application/javascript', 'js'],
  ['text/javascript', 'js'],
  ['image/svg+xml', 'svg'],
];

export function responseBodyFileName(response: FeroxResponse): string {
  return `response-${response.status}.${responseBodyExtension(response)}`;
}

export function responseBodyMimeType(response: FeroxResponse): string {
  return headerValue(response, 'content-type')?.split(';')[0]?.trim() || 'text/plain';
}

export function downloadResponseBody(response: FeroxResponse) {
  const blob = new Blob([responseBodyBytes(response)], { type: responseBodyMimeType(response) });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = responseBodyFileName(response);
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function responseBodyBytes(response: FeroxResponse): ArrayBuffer | string {
  if (response.body_encoding !== 'base64') return response.body;

  const binary = atob(response.body);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

function responseBodyExtension(response: FeroxResponse): string {
  const contentType = headerValue(response, 'content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!contentType) return response.is_json ? 'json' : 'txt';

  const match = CONTENT_TYPE_EXTENSIONS.find(([mime]) => contentType === mime);
  if (match) return match[1];
  if (contentType.startsWith('text/')) return 'txt';
  return response.is_json ? 'json' : 'txt';
}

function headerValue(response: FeroxResponse, key: string): string | null {
  return response.headers.find((header) => header.key.toLowerCase() === key)?.value ?? null;
}
