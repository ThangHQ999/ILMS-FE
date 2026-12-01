# Knowledge graph 3D view

Date: 2026-11-30. Plan: `../knowledge-graph-redesign/PLAN_knowledge_graph_redesign.md` (defaults approved in chat,
including the `d3-force-3d` dependency; 3D first, mastery and unlocking later).

STATUS: PARTIAL

SUMMARY: `/knowledge-graph` gains a 3D view (shapes per concept type, curved edges per relation group, three
layouts), one compact toolbar and a full-height canvas on wide screens. The 2D canvas stays for editing and as the
fallback. Writes without a chosen course are refused instead of being shown as saved, and AI check is reachable again.

FILES
- Created in `src/features/knowledge-graph/`: `model/graph3d-model.ts`, `__tests__/graph3d-model.test.ts`,
  `components/scene3d/*`, `components/analytics/GraphToolbar.tsx`, `hooks/useGraphViewMode.ts`.
- Created: `src/types/d3-force-3d.d.ts`.
- Modified: `KnowledgeAnalyticsView.tsx`, `KnowledgeGraphPageView.tsx`, `GraphFilterBar.tsx`, `globals.css`
  (`--graph-*` tokens), `messages/{vi,en}.json` (`knowledgeGraph.view3d`, `knowledgeGraph.toolbar`),
  `package.json`, `package-lock.json` (`d3-force-3d`), `TASKS.md`.

CHECKS: `tsc --noEmit` clean · model tests and `graph-save` tests 12/12 · lint not run (no script) · build not run
(dev server in use). Seen in the in-app browser with a teacher account: 3D with 2, 5 and 13 nodes, dark and light,
category dimming, learning tiers, concept list, document switch, table, 2D, 375px width without horizontal
overflow. Console clean on a fresh tab.

ASSUMPTIONS: with reduced motion on or below 768px the page still opens in 2D, as the plan says; a user's choice of
view is remembered.

RISKS / LIMITATIONS
- [NOT VERIFIED] Prerequisite and causal edges (colour, arrow, particles): the graphs opened have none.
- [NOT VERIFIED] Auto rotate, particles and camera easing (the test machine has reduced motion on), path
  highlighting, the orbit layout, a course graph, frame rate, bundle size, a student account, WebGL context loss.
- Not done from the plan: mastery and unlocking, editing inside 3D, deleting an edge from the UI, animated layout
  changes, minimap/sketch/path tubes in 3D, restyled 2D canvas, 3D in fullscreen mode.
- Filter bar, inspector, 2D nodes and dialogs still have hard-coded Vietnamese text and colours.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: review the 3D view, then choose between mastery/unlocking (needs backend package B) and 3D editing.
