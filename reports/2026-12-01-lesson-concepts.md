# Concepts on lessons and "Study this concept"

- Date: 2026-12-01
- Plan: approved in chat before implementation.

STATUS: PARTIAL

SUMMARY: The lesson page shows the concepts it teaches and lets teachers choose them. The concept card on the
graph (side panel and full screen) has "Study this concept", which opens the lesson the server picks; it
replaces the old button that relied on lesson ids inside the graph data.

FILES: created `courses/components/learning/LessonConceptsBar.tsx`, `courses/services/lesson-concept.service.ts`,
`knowledge-graph/components/StudyConceptButton.tsx`, `knowledge-graph/services/concept-lesson.service.ts`,
`concept-lesson.test.ts`, this report; modified both concept cards, both graph layouts,
`KnowledgeGraphPageView`, `LessonLearningWorkspace`, `vi.json`, `en.json`, `docs/api-spec.md`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ 68 filtered (2 new) · build not run

Seen in the browser at 1440x900, dark theme, teacher account, with the new endpoints stubbed inside the page
(the running server has older code): the bar, the picker with the real course concepts (cancelled, nothing
saved), the button and the jump to the lesson.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Saving, and the lesson choice against real progress; student account; full screen card;
  light theme; phone width.
- Until the backend is restarted the bar is hidden and the button offers to retry.

DOCS: updated `docs/api-spec.md`

DEPLOYMENT: not deployed

NEXT: restart the backend and try with a student account.
