# Mastery as a layer on the knowledge graph

Date: 2026-11-30. Plan: proposal approved in chat (single graph, mastery on by default, 2D/3D in fullscreen).

STATUS: PARTIAL

SUMMARY: `/knowledge-graph` now shows mastery on its own 3D and 2D nodes, with a switch, instead of a separate
page. A bare URL opens a course that has a graph. Fullscreen offers 2D / 3D and the same switch. Frontend only.

FILES
- Created: `model/mastery-overlay.ts` and its test, `hooks/useAppliedMastery.ts`,
  `components/mastery/{MasteryBar,MasteryDetail}.tsx`, `components/nodes/NodeProgressBadge.tsx`,
  `app/knowledge-graph/{KnowledgeGraphContent.tsx,useMasteryOverlay.ts,useDefaultCourse.ts}`.
- Modified: page, analytics, fullscreen, 2D node, scene controls and concept list, `messages/{vi,en}.json`.
- Removed (added earlier the same day, never committed): `app/knowledge-graph/MasterySlot.tsx`,
  `components/mastery/MasteryExplorer.tsx`. `?view=mastery` links now open the graph.
- The fixed "Đang học" badge and the always-empty score on 2D nodes are gone.

CHECKS: `tsc --noEmit` clean · knowledge graph, mastery and `graph-save` tests 58/58 (3 new) · lint not run (no
script) · build not run (dev server in use). Seen in the in-app browser with a teacher account, against the
restarted backend: default course chosen, 3D with progress panel and "learn first" editor, 2D badges, fullscreen
2D and 3D. The heatmap request took about 6 s there.

ASSUMPTIONS: teachers also get the layer on by default (class average); the switch is remembered.

RISKS / LIMITATIONS
- [NOT VERIFIED] Student account, locked state, practice, adding or removing a link, document view of a course.
- Mastery appears only when a course is known; the published document list has no course id.
- Only nodes whose canonical code the course measures take part.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: add one prerequisite as a teacher, then check with a student account.
