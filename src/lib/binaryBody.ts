export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';

  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

export function isValidBase64Body(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  try {
    atob(trimmed);
    return true;
  } catch {
    return false;
  }
}
