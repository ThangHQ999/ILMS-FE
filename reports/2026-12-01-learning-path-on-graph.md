# Learning path on the knowledge graph (phase 1)

- Date: 2026-12-01
- Plan: approved in chat; `D:\ILMS project\adaptive-learning-path\PLAN_path_on_graph.md`

STATUS: PARTIAL

SUMMARY: A student can open "show the path to this concept" from a concept card. The prerequisite branches
are lit in 2D, 3D and full screen with step number and score / standard, a foldable panel lists the steps,
and the first step can be practised. Nothing is saved.

FILES: created `model/learning-path.ts`, `components/mastery/LearningPathPanel.tsx`, mastery
`learning-path` schema, service and hook, `learning-path.test.ts`, this report; modified the overlay model,
both graph canvases and their labels, both layouts, the concept progress panel,
`app/knowledge-graph/useMasteryOverlay.ts`, `vi.json`, `en.json`, `docs/api-spec.md`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ 71 filtered (3 new) · build not run

Seen in the browser at 1440x900, dark theme: as a teacher the button is absent. The student view was seen
with the answers stubbed inside the page (nothing written to the server): 2D, 3D, full screen, fold, no
console errors.

DIFFERENCES FROM THE PLAN: the panel is not shown in the table view; the button lives in the mastery part
of the card, so it is absent while the mastery layer is off; no "follow this path" yet.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Real data end to end: needs the restarted backend and a student account.
- [NOT VERIFIED] Light theme and phone width.
- The one course looked at has no prerequisite link at all, so its paths would be a single concept.

DOCS: updated `docs/api-spec.md`

DEPLOYMENT: not deployed

NEXT: add prerequisite links to a test course, then try with a student account.
