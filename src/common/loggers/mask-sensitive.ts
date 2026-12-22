// Field names whose values must never be written to logs (compared in lower case).
const SENSITIVE_KEYS = new Set([
  'password',
  'newpassword',
  'oldpassword',
  'confirmpassword',
  'otp',
  'token',
  'access_token',
  'accesstoken',
  'refresh_token',
  'refreshtoken',
  'authorization',
  'secret',
  'client_secret',
]);

const MASK = '***';

/**
 * Returns a copy of the value with sensitive fields replaced by '***'.
 * Works on nested objects and arrays; other values are returned as they are.
 */
export function maskSensitive(value: any, depth = 0): any {
  if (value === null || value === undefined || depth > 10) return value;
  if (Array.isArray(value)) return value.map((v) => maskSensitive(v, depth + 1));
  if (typeof value !== 'object') return value;
  if (Buffer.isBuffer(value)) return '[binary]';

  const masked: Record<string, any> = {};
  for (const [key, val] of Object.entries(value)) {
    masked[key] = SENSITIVE_KEYS.has(key.toLowerCase())
      ? MASK
      : maskSensitive(val, depth + 1);
  }
  return masked;
}

/** JSON.stringify with sensitive fields masked. */
export function stringifyMasked(value: any): string {
  try {
    return JSON.stringify(maskSensitive(value));
  } catch {
    return '[unserializable]';
  }
}
