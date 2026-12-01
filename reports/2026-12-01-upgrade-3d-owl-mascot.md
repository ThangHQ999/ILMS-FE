# Upgrade 3D Owl Mascot (`OwlScene`) for Natural Anatomy & Spring Physics

Date: 2026-12-01
Plan summary: Add pure spring physics, natural blink/double-blink, micro-saccades, and asymmetric breathing in `owl-physics.ts`, and upgrade `OwlScene.tsx` with 3D pivoting eyelids + glossy corneas, sculpted curved 2-part beak, animated brows, 2-joint curved wings with asymmetric follow-through, fanned tail, clawed toes, contact shadow, and corrected lite-mode DPR.

```text
STATUS: PARTIAL
SUMMARY: Upgraded the procedural 3D owl mascot in OwlScene.tsx with damped spring physics, 3D upper/lower eyelids + clearcoat corneas + rotating eyeballs, sculpted curved upper/lower beak, animated brows, 2-joint articulated wings with left/right stagger, 5-feather tail fan, clawed toes, grounded contact shadow, velocity-driven tassel pendulum, and fixed inverted isLite DPR.
FILES:
- created src/features/auth/components/scene/owl-physics.ts
- created src/features/auth/__tests__/owl-physics.test.ts
- created reports/2026-12-01-upgrade-3d-owl-mascot.md
- modified src/features/auth/components/scene/OwlScene.tsx
- modified TASKS.md
CHECKS: lint not run (no lint script in package.json) · typecheck ✔ (npx tsc --noEmit passed) · tests ✔ (npx tsx --test owl-feathers.test.ts + owl-mood.test.ts + owl-physics.test.ts: 11/11 passed) · build ✔ (npm run build passed)
ASSUMPTIONS: Existing OwlSceneProps interface, mood timings, and useSlowFrames fallback threshold remain compatible with AuthMascot.
RISKS / LIMITATIONS:
- [NOT VERIFIED] Live WebGL visual inspection in a browser on `/login` and `/register` across all 7 moods (idle/watch/cover/peek/shake/cheer/hop) has not been executed interactively yet.
DOCS: updated TASKS.md, reports/2026-12-01-upgrade-3d-owl-mascot.md
DEPLOYMENT: not applicable
NEXT: Open `/login` and `/register` in the browser to visually inspect all moods, wing covering/peeking alignment behind/around the visor, and FPS smoothness.
```

## Review
- Verified `owl-feathers.test.ts`, `owl-mood.test.ts`, and `owl-physics.test.ts` pass 11/11 assertions via `npx tsx --test`.
- Verified `npx tsc --noEmit` and `npm run build` pass cleanly with zero TypeScript or bundler errors.
- Confirmed zero `any`, `@ts-ignore`, or `console.log` in new/modified scene files, and fixed the inverted `isLite` DPR setting (`[1, 1.5]` for lite, `[1.5, 2]` for full).
