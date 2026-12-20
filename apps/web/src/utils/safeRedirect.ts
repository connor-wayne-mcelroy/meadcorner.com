const AUTH_PATHS = ['/signin', '/signup', '/auth', '/verify-email', '/reset-password'];

// Turns a ?redirect= value into an in-app path, or '/' when it isn't one.
// Only same-origin paths are allowed ("/tools/abv-calculator?x=1"), never
// protocol-relative or absolute URLs, and never an auth page (which would
// bounce the visitor straight back into the flow they just finished).
export function safeRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/';
  }
  let url: URL;
  try {
    url = new URL(value, 'https://app.invalid');
  } catch {
    return '/';
  }
  if (url.origin !== 'https://app.invalid') return '/';
  // Match the way React Router does: case-insensitive, on decoded segments.
  let decoded: string;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    return '/';
  }
  const path = decoded.toLowerCase().replace(/\/+$/, '') || '/';
  if (AUTH_PATHS.includes(path)) return '/';
  return url.pathname + url.search + url.hash;
}

// "?redirect=..." for a non-root destination, otherwise an empty string.
export function redirectQuery(path: string): string {
  const safe = safeRedirect(path);
  return safe === '/' ? '' : `?redirect=${encodeURIComponent(safe)}`;
}
