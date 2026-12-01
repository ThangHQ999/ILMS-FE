const AUTH_REDIRECT_STORAGE_KEY = 'ilms_post_login_redirect';
const REDIRECT_TTL_MS = 30 * 60 * 1000;

const AUTH_FLOW_PREFIXES = [
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
];

function isAuthFlowPath(path: string): boolean {
  const pathname = path.split('?')[0]?.split('#')[0] ?? '';
  return AUTH_FLOW_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Validates that a redirect path is a safe relative internal route
 * (and not an auth page that would cause a redirect loop).
 */
export function getSafeRedirectPath(
  rawPath: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    isAuthFlowPath(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Persists a post-login redirect path across login, registration, email verification,
 * and external OAuth round-trips (both sessionStorage and localStorage with 30m TTL).
 */
export function savePostLoginRedirect(rawPath: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  const safePath = getSafeRedirectPath(rawPath, '');
  if (!safePath) return;
  const payload = JSON.stringify({ path: safePath, savedAt: Date.now() });
  try {
    sessionStorage.setItem(AUTH_REDIRECT_STORAGE_KEY, payload);
  } catch {
    // Ignore storage quota / private mode errors
  }
  try {
    localStorage.setItem(AUTH_REDIRECT_STORAGE_KEY, payload);
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function readStoredRedirect(storage: Storage | undefined): string {
  if (!storage) return '';
  try {
    const raw = storage.getItem(AUTH_REDIRECT_STORAGE_KEY);
    if (!raw) return '';
    if (raw.startsWith('/')) {
      return getSafeRedirectPath(raw, '');
    }
    const parsed = JSON.parse(raw) as { path?: unknown; savedAt?: unknown };
    if (typeof parsed?.path !== 'string') return '';
    if (
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt > REDIRECT_TTL_MS
    ) {
      return '';
    }
    return getSafeRedirectPath(parsed.path, '');
  } catch {
    return '';
  }
}

function clearStoredRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(AUTH_REDIRECT_STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(AUTH_REDIRECT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Builds a `/login?redirect=...` URL preserving the intended destination.
 */
export function buildLoginRedirectUrl(targetPath: string): string {
  const safeTarget = getSafeRedirectPath(targetPath, '/dashboard');
  if (safeTarget !== '/dashboard') {
    savePostLoginRedirect(safeTarget);
  }
  return `/login?redirect=${encodeURIComponent(safeTarget)}`;
}

/**
 * Resolves the post-login destination (query param first, then session/local storage),
 * clearing any stored redirect state.
 */
export function consumePostLoginRedirect(
  fallback = '/dashboard',
  queryRedirect?: string | null
): string {
  const safeQuery = getSafeRedirectPath(queryRedirect, '');
  if (typeof window === 'undefined') {
    return safeQuery || fallback;
  }
  const fromSession = readStoredRedirect(window.sessionStorage);
  const fromLocal = readStoredRedirect(window.localStorage);
  clearStoredRedirect();
  return safeQuery || fromSession || fromLocal || fallback;
}
