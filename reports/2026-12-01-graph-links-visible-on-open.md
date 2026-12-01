# Relation lines visible as soon as the graph opens

- Date: 2026-12-01
- Plan: direct bug report from the user.

STATUS: PARTIAL

SUMMARY: Lines existed but could not be seen on opening. Causes: linked cards overlapped in 2D (and linked
spheres hid behind each other in 3D), lines were very faint until a node was active, and the 3D camera flew
to the selected node when the links arrived after the graph, pushing others off screen. Fixed layout
spacing, line colour/width, arrows for prerequisites, refit when links arrive, and camera movement only on a
new selection.

FILES: `useForceLayout.ts`, `GraphCanvas.tsx`, `SceneEdge.tsx`, `CameraRig.tsx`, `GraphScene3D.tsx`,
`graph3d-model.ts`, `TASKS.md`, this report

CHECKS: typecheck ✔ · tests ✔ filtered · lint and build not run

Seen in the browser (full screen, 2D and 3D, dark theme, a course with 4 concepts and 2 links).

RISKS / LIMITATIONS: [NOT VERIFIED] large graphs, light theme, phone width. In full screen the concept card
that opens by itself still covers the right part of the graph.

DEPLOYMENT: not deployed

## Follow-up (same day)
At the user's request full screen no longer opens the concept card by itself; it opens when a concept is
picked, or when the address names one (`KnowledgeFocusView.tsx`). Typecheck ✔; seen in the browser in 3D.
