# Sign-in and sign-up redesign, phase 2: device tiers and 3D knowledge graph
2026-12-01. Plan: `../auth-redesign/PLAN_auth_redesign.md`.

STATUS: PARTIAL
SUMMARY: A decorative 3D graph behind the card at tiers full/lite; none (three.js not loaded) at static. Tier from WebGL support, reduced motion, data saving, memory, cores and width; slow drawing steps down; a footer switch overrides and is remembered (`ilms_3d_effects`).
FILES: new components/shared/scene/{render-tier,useRenderTier}.ts and test; auth/components/scene/{AuthEffects,KnowledgeConstellation,constellation-data}; changed AuthShell, globals.css, vi.json, en.json.
CHECKS: typecheck passed; render-tier and auth tests 7/7; lint not run (no script); build not run. Browser (in-app pane): default Off there because it reports reduced motion; switch on/off; dark and light; tab change; automatic removal when slow; register validation message and password toggle work, no request sent.
RISKS / LIMITATIONS: In the in-app pane any full-screen WebGL canvas runs at 2-4 fps (also an empty one), so smoothness on a normal browser is [NOT VERIFIED]. Whether static really downloads no three.js was not measured in a production build. The strength meter box still has the old flat style. Routes not moved, so a tab change recreates the canvas.
DEPLOYMENT: not deployed
NEXT: check smoothness in Chrome/Edge; move the route files; phase 3 (3D owl).
