const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;
const HTML_TAG_REGEX = /<[^>]*>?/gm;

export function sanitizeText(input: string, maxLength = 500): string {
  return input
    .replace(CONTROL_CHARS_REGEX, ' ')
    .replace(HTML_TAG_REGEX, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeRecord<T extends Record<string, unknown>>(record: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'string') {
      result[key] = sanitizeText(value);
    } else if (Array.isArray(value)) {
      result[key] = value.map((item) => (typeof item === 'string' ? sanitizeText(item) : item));
    } else {
      result[key] = value;
    }
  }
  return result as T;
}

/**
 * Validates post-auth redirect paths to prevent open-redirect vulnerabilities
 * (rejects external URLs, protocol-relative //evil.com, and backslash tricks).
 */
export function sanitizeNextPath(
  input: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    trimmed.includes('://')
  ) {
    return fallback;
  }
  return trimmed;
}
