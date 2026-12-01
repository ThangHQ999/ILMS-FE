# Course page uses the full knowledge graph; readable learning path panel

- Date: 2026-12-01
- Plan: no separate plan; direct request from the user.

STATUS: PARTIAL

SUMMARY: The course page's knowledge graph tab now hosts the same view as the graph page (2D/3D, mastery,
learning path, concept card), which also ends the "no definition" text shown while the old card was still
loading. The path panel is a docked side column (floating and 400px wide in full screen) with a numbered
timeline, score bars against the standard and larger text; the lit way and its labels are bigger.

FILES: created `src/app/courses/[id]/KnowledgeGraphSlot.tsx`, this report; modified the course page route
and `CourseDetailPageView`, `KnowledgeGraphPageView`, `useGraphMode`, `GraphToolbar`,
`KnowledgeAnalyticsView`, `KnowledgeFocusView`, `LearningPathPanel`, `GraphCanvas`, `NodeProgressBadge`,
`SceneLabels`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ filtered · build not run

Seen in the browser at 1440x900, dark theme: course tab in 2D and 3D as a teacher; path panel docked and in
full screen with student data stubbed inside the page. No console errors on fresh loads.

DIFFERENCES / NOTES:
- `CourseKnowledgeGraphTab` and its inspector card are no longer rendered; the files were not deleted.
- On the course page, asking about a concept now opens the floating tutor instead of switching tabs.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Student account against the real server, light theme, phone width, full screen opened from
  the course page.
- On the course tab the 2D graph starts zoomed far out until "fit" is pressed.

DOCS: not needed

DEPLOYMENT: not deployed

NEXT: delete the unused course graph tab files if the new tab is accepted.
