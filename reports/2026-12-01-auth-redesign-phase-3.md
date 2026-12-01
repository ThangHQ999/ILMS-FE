# Sign-in and sign-up redesign, phase 3: 3D owl
2026-12-01. Plan: `../auth-redesign/PLAN_auth_redesign.md`, owl option A.

STATUS: PARTIAL
SUMMARY: An owl built from simple shapes replaces the picture where the device gets 3D. It looks at the pointer and towards the card, covers its eyes for passwords, peeks when one is shown, shows password levels as a halo, shakes on new errors, cheers on sign-up success, hops and gives a tip when pressed. It receives only the kind of field and the outcome.
FILES: new auth/components/scene/{owl-mood,OwlContext,OwlScene,AuthMascot}, owl-mood test; changed AuthShell, AuthEffects, LoginForm, RegisterForm, PasswordStrengthMeter, globals.css, vi.json, en.json.
CHECKS: typecheck passed; auth and render-tier tests 10/10; lint not run (no script); build not run. Browser: idle, covering and peeking seen on sign-in and sign-up.
ASSUMPTIONS: Sign-in success redirects at once, so the owl only cheers on sign-up; no delay was added.
RISKS / LIMITATIONS: [NOT VERIFIED] shake, cheer, hop and tips, looking towards the card, the halo in its new place behind the owl (the in-app pane is too slow and drops back to the picture), small owl on phones, smoothness in a real browser.
DEPLOYMENT: not deployed
NEXT: try the reactions in Chrome; phase 4 (forgot and reset password, remove unused files).

## Follow-up: the owl is now two pictures
- The code-built owl is replaced by the user's art (`public/images/auth/owl-idle.png`, `owl-cover.png`, cut out from screenshots they shared) with CSS tilt, swap on password focus, shake, hop, cheer and the strength halo. Works at every device tier; the 3D switch now only affects the background graph.
- Credit "Mascot made with Meshy (CC BY 4.0)" in the footer; remove if the pictures turn out not to need it.
- `scene/OwlScene.tsx` is no longer imported; not deleted.
- CHECKS: typecheck passed; tests 10/10; both cut-outs checked on a blue sheet. [NOT VERIFIED] in the browser: the dev server on port 3000 was not running.
- Checked in the browser after the dev server was restarted (signed out): idle, lean after the pointer, cover on password, open eyes when shown, shake on empty submit, tip bubble, halo at 3 and 4 levels, one owl and no sideways scroll at 375px. Fixed: the bubble is solid, and the halo no longer overlaps the text above it.
- [NOT VERIFIED] cheer (needs a real sign-up), light theme with the picture owl.

## Follow-up: the eyes are covered gradually
- The open pose is now three layers cut from the idle picture (`owl-body.png`, `owl-wing-left.png`, `owl-wing-right.png`); the wings turn about the shoulders for 0.7s and the covered picture then takes over. A shown password keeps one wing lower, so one eye looks out. `owl-idle.png` is no longer used by the page.
- The wing movement is kept even with reduced motion (the user's machine reports it, which had made the swap instant); floating and leaning stay off there.
- CHECKS: typecheck passed; frames previewed as stills; in the browser the wing angle rose 15 → 78 → 130 → 152 degrees over about 0.6s, one-eye peek seen, covered picture reaches full and goes away again.

## Follow-up: a second owl built in code, to compare
- `OwlScene` rebuilt after the picture (gradient body, layered chest feathers, glowing visor, headphones, cap, feather-fan wings that move to cover the eyes). A footer button switches "Mascot: Picture / 3D" (`ilms_owl_style`, default picture).
- CHECKS: typecheck passed; tests 10/10; the 3D owl seen covering and peeking in the in-app browser. [NOT VERIFIED] its open pose after the last adjustments, and smoothness in a real browser.

## Follow-up: a more lifelike 3D owl
- Instanced feathers over body, head and face discs, three-row wing feathers, painted glossy irises with catchlights, velvet plumage and glossy visor, headphones and beak, reflections from a generated room, a tone curve that keeps the blues. New `scene/owl-feathers.ts` with test.
- CHECKS: typecheck passed; auth tests 9/9; seen enlarged (open and covering) and at page size in the in-app browser. [NOT VERIFIED] smoothness in a real browser, light theme, phone size.

## Follow-up: jagged edges on small screens
- Cause: below 220px the owl was drawn without antialiasing at one sample a pixel. Now always antialiased at 2.5-3 samples; fewer, broader, flatter feathers; no face rings (the face discs stand forward instead); rounder visor and cap; the phone owl is 210px.
- CHECKS: typecheck passed; seen at 375px in the in-app browser. [NOT VERIFIED] on a real phone.

## Decision: the 3D owl replaces the pictures
- The 3D owl is the default and the picture/3D button is gone. Pictures (and their Meshy credit) appear only where 3D is not drawn: no or software WebGL, data saving, 4 GB or 4 cores or less, "3D effects: Off", or drawing below 20 frames a second. Reduced motion alone does not remove the owl.
- CHECKS: typecheck passed; tests 14/14; in-app browser at 1280px shows the 3D owl, no pictures, no credit. [NOT VERIFIED] the fallback on a real weak device.
- Not done: removing unused files (`owl-idle.png`, old showcase components and images); the landing page still uses its picture owl.
