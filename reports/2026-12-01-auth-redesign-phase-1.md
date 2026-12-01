# Sign-in and sign-up redesign, phase 1
2026-12-01. Plan: `../auth-redesign/PLAN_auth_redesign.md` (approved; owl option A for phase 3).

STATUS: PARTIAL
SUMMARY: `/login` and `/register` are full-screen with the landing page's backdrop, a glass card with Sign in / Sign up tabs, a story column (hidden on phones) and the existing owl image. Light and dark follow the user. Form logic unchanged. The old fixed security-certification badges are no longer shown.
FILES: new features/auth/components/shell/AuthShell.tsx, components/shared/AtmosphericHorizonBackdrop.tsx; changed LoginForm, RegisterForm, LoginPageView, RegisterPageView, LandingPageView, globals.css, vi.json, en.json; the old landing backdrop file now re-exports the shared one.
CHECKS: typecheck passed; auth tests 3/3; lint not run (no script); build not run. Browser (signed-out via 127.0.0.1, not interactive there): login dark, register light, register at 375px with no sideways scroll, landing page unchanged.
ASSUMPTIONS: Routes were not moved into a `(auth)` group: Windows refuses to delete or rename the old route files (their permissions allow writing only), so each view renders the shell and changing tab redraws the backdrop.
RISKS / LIMITATIONS: [NOT VERIFIED] typing, errors, submit, OAuth buttons and the theme button on the new pages; Vietnamese texts on screen. Unused and not deleted: LoginShowcase, RegisterShowcase, RegisterTrustMetrics, AuthHeader, AuthFooter, RegisterHeader, RegisterFooter and the two showcase images.
DEPLOYMENT: not deployed
NEXT: try both pages in a private window; before phase 2, move the two route files so the 3D scene is not reloaded on tab change.
