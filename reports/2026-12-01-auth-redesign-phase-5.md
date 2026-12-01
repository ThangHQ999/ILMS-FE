# Auth redesign — phase 5: final checks

- Date: 2026-12-01
- Plan: verify the whole redesign (typecheck, tests, three widths, light/dark, 3D on and off) and report.
- Approved plan: `D:\ILMS project\auth-redesign\PLAN_auth_redesign.md`
- Earlier phases: `reports/2026-12-01-auth-redesign-phase-{1,2,3,4}.md`

STATUS: PARTIAL

SUMMARY: `/login`, `/register`, `/forgot-password` and `/reset-password` share one full-screen design with the owl.
This phase changed no code.

FILES:
- created: this report
- modified: `TASKS.md`
- deleted: none

CHECKS: lint not run (no lint script) · typecheck ✔ · tests 182/189 (all auth and scene tests pass) ·
build not run (dev server running)

The 7 failures are in `features/assignments` (6) and `features/classes` (1). Those folders have other
uncommitted work, the tests exercise their own services, and this task did not touch them.

Verified in the app browser (pages loaded in same-origin frames):
- 4 pages × 1366, 768, 375px × light and dark, 3D off: no horizontal scroll, form present, theme applied, tabs only
  on sign-in and sign-up, every input labelled, no 3D chunk requested, no canvas.
- 3D off: the owl is drawn from the four picture layers. 3D on: two canvases on all 4 pages at 1366 and 375px.
- Empty sign-in and sign-up submits show errors without calling the API; `?error=oauth_failed` shows its banner.
- `vi.json` and `en.json` have the same 7231 keys; no hard-coded sentences in the auth components in use.
- Console: 401s are the logged-out session check. Two older entries (`owl is not defined`, `auth.shell.owlFlat`)
  date from earlier editing; neither reference exists in the code now.

CLEANUP (same day, approved by the user): deleted `AuthHeader`, `AuthFooter`, `LoginShowcase`, `RegisterHeader`,
`RegisterFooter`, `RegisterShowcase`, `RegisterTrustMetrics` (`.tsx`), their six export lines in
`features/auth/index.ts`, and `public/images/auth/owl-idle.png`. Not deleted: `login-showcase.png` and
`register-showcase.png`, unused but only administrators may delete them. Afterwards typecheck passed, auth and scene
tests 15/15, the four pages returned 200.

ASSUMPTIONS:
- None.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Real sign-in, sign-up, Google/GitHub, `?redirect=` after signing in; forgot/reset success states.
- [NOT VERIFIED] Smoothness in a real browser for the final owl on weak machines; a real phone.
- Switching between sign-in and sign-up drops `?redirect=` (the tab and form links are plain paths).
- Changing tab redraws the backdrop: the pages are not under a shared route layout (Windows permissions blocked
  moving the old folders).
- The four-level password rule is enforced in the browser only.
- The landing page still uses the picture owl.
- The two showcase images are still on disk (see Cleanup).

DOCS: updated TASKS.md

DEPLOYMENT: not deployed

NEXT: sign in, sign up and reset a password for real, once.
