/** Backend error codes that have their own wording under `auth.verification`. */
const MESSAGE_KEYS: Record<string, 'notVerified' | 'disabled' | 'emailNotFound' | 'emailExisted'> = {
  EMAIL_NOT_VERIFIED: 'notVerified',
  USER_DISABLED: 'disabled',
  OAUTH_EMAIL_NOT_FOUND: 'emailNotFound',
  EMAIL_EXISTED: 'emailExisted',
};

export function authErrorKey(code: string | null | undefined) {
  return code && Object.hasOwn(MESSAGE_KEYS, code) ? MESSAGE_KEYS[code] : null;
}

export function errorCodeOf(error: unknown): string | undefined {
  return (error as { errorCode?: string } | null | undefined)?.errorCode;
}

/** What opening a verification link led to, from the error it came back with. */
export function verificationFailure(error: unknown): 'invalid' | 'disabled' | 'unreachable' {
  const code = errorCodeOf(error);
  if (code === 'USER_DISABLED') return 'disabled';
  return code === 'INVALID_OR_EXPIRED_TOKEN' || code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN'
    ? 'invalid'
    : 'unreachable';
}
