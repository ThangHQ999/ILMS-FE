// Onboarding follows the first sign-in, which now happens after the address is verified. Remembered on this
// browser only.
const KEY = 'ilms_onboarding_pending';

export function expectFirstSignIn(email: string): void {
  try {
    localStorage.setItem(KEY, email.trim().toLowerCase());
  } catch {
    // Onboarding is then skipped; nothing else depends on it.
  }
}

/** True once, for the first sign-in of an account registered here. */
export function takeFirstSignIn(email: string): boolean {
  try {
    if (localStorage.getItem(KEY) !== email.trim().toLowerCase()) return false;
    localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
