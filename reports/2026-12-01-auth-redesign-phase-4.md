# Auth redesign — phase 4: forgot and reset password

- Date: 2026-12-01
- Plan: put the two recovery pages in the same full-screen shell as sign-in, connect the owl, list old files.
- Approved plan: `D:\ILMS project\auth-redesign\PLAN_auth_redesign.md`

STATUS: PARTIAL

SUMMARY: `/forgot-password` and `/reset-password` now use `AuthShell` (no login/register tabs there), their forms
use the glass styling and the owl reacts to errors, password visibility, strength and success. Their old headers
and footers are gone, including the "#support" link and the unverified SSL/ISO badges. The reset page now shows
its own error keys as translated text and its strength meter counts the same four levels as sign-up.

FILES:
- modified: `ForgotPasswordPageView.tsx`, `ResetPasswordPageView.tsx`, `ForgotPasswordForm.tsx`,
  `ForgotPasswordSuccess.tsx`, `ResetPasswordForm.tsx`, `shell/AuthShell.tsx` (all under
  `src/features/auth/components/`), `src/messages/vi.json`, `src/messages/en.json`
- created: this report
- deleted: none

CHECKS: lint not run (no lint script) · typecheck ✔ · tests ✔ (14/14, auth and scene) · build not run (dev server running)

Seen in the app browser: both pages on desktop and at 375px without horizontal scroll, dark theme; forgot page in
light theme; empty-email error; mismatch error on reset with no request sent; strength meter; owl covering its
eyes when the password is shown.

FOLLOW-UP (same day, approved by the user): reset password is now refused until all four levels are met, as at
sign-up, with the missing ones named. Changed `auth.schema.ts`, `ResetPasswordForm.tsx`, the description text in
`vi.json`/`en.json`, and `password-rules.test.ts`. Tests 15/15; refusal of a weak password seen in the browser.
Typecheck now fails only in `src/features/courses/index.ts`, which exports two component files that are not on
disk; that is outside this task.

ASSUMPTIONS:
- None.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Both success states, resend countdown and server errors: they need real emails and tokens.
- [NOT VERIFIED] Reset page in light theme; real phone.
- The four-level rule is checked in the browser only; the backend has no password rule.
- Unused, awaiting permission to delete (under `src/features/auth/components/`): `AuthHeader.tsx`,
  `AuthFooter.tsx`, `LoginShowcase.tsx`, `RegisterHeader.tsx`, `RegisterFooter.tsx`, `RegisterShowcase.tsx`,
  `RegisterTrustMetrics.tsx`, their export lines in `src/features/auth/index.ts`, and
  `public/images/auth/{login-showcase,register-showcase,owl-idle}.png`.

DOCS: updated TASKS.md

DEPLOYMENT: not deployed

NEXT: try both pages with a real email, then decide about deleting the unused files.
