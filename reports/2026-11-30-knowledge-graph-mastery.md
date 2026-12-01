# Knowledge graph mastery and unlocking

Date: 2026-11-30. Plan: section 3.7 of `../knowledge-graph-redesign/PLAN_knowledge_graph_redesign.md`
(soft lock, pass mark 70; approved in chat). Frontend only.

STATUS: PARTIAL

SUMMARY: `/knowledge-graph?view=mastery` shows mastery per concept on the 3D graph or a list. A student sees their
own, with concepts locked until prerequisites reach 70 and a button to practise; someone teaching the class sees the
class average and nothing locks. The lock is a guide in the UI only, not a security control.

FILES
- Created: `features/knowledge-graph/model/unlock-rules.ts` and its test, `components/mastery/*`,
  `components/scene3d/StateRing.tsx`, `state-icons.ts`, `app/knowledge-graph/MasterySlot.tsx`.
- Modified: scene components (state colours, rings, dashed links into locked concepts), `graph3d-model.ts` (tighter
  layout), `knowledge-graph.service.ts` (`getCourseClassScopes`), `GraphToolbar.tsx`, both feature `index.ts`,
  `mastery/hooks/useGraphHeatmap.ts` (no retry on 404), `app/knowledge-graph/page.tsx`, `globals.css`,
  `messages/{vi,en}.json`.

CHECKS: `tsc --noEmit` clean · knowledge graph, mastery and `graph-save` tests 54/54 (7 of them for the unlock
rules) · lint not run (no script) · build not run (dev server in use). Seen in the in-app browser with a teacher
account: a course without a graph (empty state), a course with 4 concepts (one scored), concept panel, list view.

ASSUMPTIONS: a class counts as "studying" when `/classes` reports the user as STUDENT; otherwise the class average
is shown.

RISKS / LIMITATIONS
- [NOT VERIFIED] The student view, locked state, practice button and prerequisite links: no student account was
  used and the course data seen has no prerequisite links.
- Prerequisite links between AI-extracted concepts cannot be added from the UI yet (backend package B).
- Only the first 100 class memberships are listed.
- No unlock celebration, class "view as student", or root cause hints.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: backend package B, so teachers can add prerequisite links and the locking has something to act on.
