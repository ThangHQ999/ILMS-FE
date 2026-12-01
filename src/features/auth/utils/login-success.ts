import type { UserProfile } from '../schemas/auth.schema';

export type GreetingTimeSlot = 'morning' | 'afternoon' | 'evening';
export type RedirectDestinationKind = 'onboarding' | 'class' | 'dashboard' | 'custom';
export type UserRoleKey = 'admin' | 'teacher' | 'student';

type UserIdentity = Pick<UserProfile, 'firstName' | 'middleName' | 'lastName' | 'email'>;

/** Formats a user's display name, falling back to the email local part when no name parts exist. */
export function formatUserDisplayName(user: UserIdentity): string {
  const parts = [user.lastName, user.middleName, user.firstName]
    .map((part) => (part ?? '').trim())
    .filter(Boolean);

  if (parts.length > 0) {
    return parts.join(' ');
  }

  const email = user.email.trim();
  const atIndex = email.indexOf('@');
  if (atIndex > 0) {
    return email.slice(0, atIndex);
  }
  return email;
}

/** Returns up to two uppercase initials for avatar fallbacks. */
export function getUserInitials(user: UserIdentity): string {
  const last = (user.lastName ?? '').trim();
  const first = (user.firstName ?? '').trim();

  if (last && first) {
    return `${last[0]}${first[0]}`.toUpperCase();
  }

  const display = formatUserDisplayName(user).replace(/\s+/g, '');
  return display.slice(0, 2).toUpperCase();
}

/** Maps the current local hour to a greeting slot. */
export function getGreetingTimeSlot(date: Date = new Date()): GreetingTimeSlot {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

/** Classifies a post-login target route to tailor the welcome subtitle. */
export function getRedirectDestinationKind(targetPath: string): RedirectDestinationKind {
  const pathname = (targetPath.split(/[?#]/)[0] ?? '').trim();
  if (pathname === '/onboarding' || pathname.startsWith('/onboarding/')) {
    return 'onboarding';
  }
  if (pathname === '/classes' || pathname.startsWith('/classes/')) {
    return 'class';
  }
  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    return 'dashboard';
  }
  return 'custom';
}

/** Normalizes backend role strings to an i18n key under `auth.success.role`. */
export function getUserRoleKey(roleName?: string | null): UserRoleKey | null {
  if (!roleName) return null;
  const normalized = roleName.trim().toUpperCase();
  if (normalized === 'ADMIN' || normalized === 'ROLE_ADMIN') {
    return 'admin';
  }
  if (
    normalized === 'TEACHER' ||
    normalized === 'ROLE_TEACHER' ||
    normalized === 'INSTRUCTOR' ||
    normalized === 'ROLE_INSTRUCTOR'
  ) {
    return 'teacher';
  }
  if (
    normalized === 'STUDENT' ||
    normalized === 'ROLE_STUDENT' ||
    normalized === 'USER' ||
    normalized === 'ROLE_USER'
  ) {
    return 'student';
  }
  return null;
}

export interface TransitionTiming {
  revealDelayMs: number;
  dissolveStartMs: number;
  totalMs: number;
}

/** Resolves intro delay, dissolve start, and total duration based on motion & context. */
export function resolveTransitionTiming(
  prefersReducedMotion: boolean,
  options?: { skipIntroDelay?: boolean },
): TransitionTiming {
  if (prefersReducedMotion) {
    return { revealDelayMs: 0, dissolveStartMs: 220, totalMs: 420 };
  }
  if (options?.skipIntroDelay) {
    return { revealDelayMs: 0, dissolveStartMs: 920, totalMs: 1220 };
  }
  return { revealDelayMs: 240, dissolveStartMs: 1150, totalMs: 1450 };
}
