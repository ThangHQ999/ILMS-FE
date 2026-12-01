# Follow a learning path, reviews and dashboard card (phases 2 and 3)

- Date: 2026-12-01
- Plan: approved in chat; `D:\ILMS project\adaptive-learning-path\PLAN_path_on_graph.md`

STATUS: PARTIAL

SUMMARY: The path panel can follow a path (with an optional higher standard) and stop it, shows due reviews
and locked steps, and asks before replacing. "My path" reopens it; the dashboard has a card for learners;
reminder links open the path.

FILES: created `components/student/FollowedPathCard.tsx` (mastery) and this report; modified the mastery
schema, service, hooks, constants and index, the overlay model, `LearningPathPanel`, `MasteryBar`,
`app/knowledge-graph/useMasteryOverlay.ts`, `app/dashboard/ReviewSlot.tsx`, `vi.json`, `en.json`, one test,
`docs/api-spec.md`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ 79 filtered · build not run

Seen in the browser at 1440x900, dark theme, with every learning-path answer stubbed inside the page:
follow, due review, locked steps, stop confirmation. No console errors.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Anything against the real server: needs the restart with the new migration.
- [NOT VERIFIED] The dashboard card, the "My path" button, the reminder link, replacing a path, light theme,
  phone width.

DOCS: updated `docs/api-spec.md`

DEPLOYMENT: not deployed

NEXT: try the whole flow with a student account.
