# Email must be verified before signing in

- Date: 2026-12-01
- Plan: make verification links work, then refuse sessions to unverified accounts, then activate old accounts.
- Approved plan: `D:\ILMS project\email-verification\PLAN_email_verification.md` (proposed answers accepted)

STATUS: PARTIAL

SUMMARY: sign-up ends on a "check your email" screen with resend; new page `/verify-email`; sign-in offers resend when
the address is not verified; locked-account and OAuth refusals are shown in words; onboarding follows the first
sign-in on the same browser.

FILES:
- created: `VerifyEmailPageView`, `CheckEmailNotice`, `ResendVerificationButton`, `utils/auth-errors.ts`,
  `utils/first-visit.ts`, `__tests__/email-verification.test.ts`, `app/verify-email/page.tsx`, this report
- modified: auth service, constants, hooks (`useRegister`, `useRegisterForm`, `useLoginForm`), `RegisterForm`,
  `LoginForm`, `LoginPageView`, `AuthShell`, `index.ts`, `app/auth/callback`, `app/robots.ts`, `lib/axios.ts`,
  `vi.json`, `en.json`, `docs/api-spec.md`, `TASKS.md`
- deleted: none

CHECKS: lint not run (no lint script) · typecheck ✔ · tests ✔ (17/17, auth and scene) · build not run (dev server
running)

Seen in the app browser: the check-email screen and the unverified sign-in with resend (server answers faked inside
the tab, so no account or mail was created); the bad-link state from the running backend; the locked-account banner;
the verify page at 375px without horizontal scroll.

ASSUMPTIONS:
- Backend and frontend are released together.

RISKS / LIMITATIONS:
- [NOT VERIFIED] The success state with a real link; light theme of the new screens; the OAuth callback messages.
- The three new screens were checked by their text, not by looking closely at their appearance.
- On a different browser or device, the first sign-in goes to the dashboard instead of onboarding.

DOCS: updated `docs/api-spec.md`, `TASKS.md`

DEPLOYMENT: not deployed

NEXT: try the whole flow with a real email after restarting the backend.
