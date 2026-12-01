# Login Success Transition Upgrade (Option A+: Knowledge Warp + Starlight Burst & Portal Bloom)

- **Date:** 2026-12-01
- **Plan summary:** Upgrade the login-success transition from Option A to Option A+ (visual-only / silent) uniformly across Email/Password login (`/login`) and OAuth Google/GitHub callback (`/auth/callback`) without adding new npm dependencies.

```text
STATUS: PARTIAL
SUMMARY: Upgraded the login-success transition to Option A+: added a 240ms intro beat on `/login` so the emerald checkmark morph and 3D owl `cheer` are clearly visible before the welcome card reveals (skipped on `/auth/callback`), replaced CSS motes with a 36-particle Canvas 2D `StarlightBurstCanvas` (3D-tumble micro-ribbons, 4-point starlights, luminous dots, and delayed fireflies), added diagonal glass sheen, 55ms staggered content reveal, stronger 3D constellation warp, and a radial Portal Bloom + background dissolve into Dashboard.
FILES:
  created:
    - src/features/auth/components/scene/StarlightBurstCanvas.tsx
    - reports/2026-12-01-login-success-transition-2.md
  modified:
    - src/features/auth/utils/login-success.ts
    - src/features/auth/__tests__/login-success.test.ts
    - src/app/globals.css
    - src/features/auth/components/scene/KnowledgeConstellation.tsx
    - src/features/auth/components/LoginSuccessOverlay.tsx
    - src/app/auth/callback/page.tsx
    - TASKS.md
CHECKS: lint not configured (no script in package.json) · typecheck ✔ (`npx tsc --noEmit`) · tests ✔ (`npx tsx --test` 15/15 pass) · build ✔ (`npm run build`)
ASSUMPTIONS: Visual-only transition (no auto-played audio), 1450ms total on `/login` (with 240ms intro beat), 1220ms on `/auth/callback` (`skipIntroDelay`), and 420ms under `prefers-reduced-motion: reduce`, with instant skip via button or Enter/Space.
RISKS / LIMITATIONS: [NOT VERIFIED] Live browser visual QA across Light/Dark mode, Canvas 2D burst physics, OAuth callback, and post-login redirects was not run in Chrome.
DOCS: updated TASKS.md
DEPLOYMENT: not deployed
NEXT: Run `npm run dev` and test Email login, OAuth Google/GitHub callback, and `?redirect=/classes?code=...` across Light and Dark modes to inspect the A+ choreography live.
```
