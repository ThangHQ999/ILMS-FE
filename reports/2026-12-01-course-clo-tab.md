# CLO tab in the course page with per-outcome targets

Date: 2026-12-01. Plan: `../knowledge-graph-redesign/PLAN_clo_target_score.md` (C1-C5 approved in chat).

STATUS: PARTIAL

SUMMARY: The course page has a CLO tab. Teachers add and delete outcomes and set the score from which each is met,
or one score for all; students read it. It uses the existing CLO endpoints.

FILES: new `features/outcomes/components/{CourseCloTab,CloTargetRow,CloCreateForm}.tsx`, `hooks/useCloTargets.ts`,
`utils/clo-target.ts`, a test, `app/courses/[id]/CloSlot.tsx`; modified the CLO schema and outcomes index,
`CourseDetailPageView.tsx`, the course route, `messages/{vi,en}.json`, `TASKS.md`.

CHECKS: `tsc --noEmit` clean · outcomes, knowledge graph, mastery and `graph-save` tests 64/64 · lint not run (no
script) · build not run · seen in the in-app browser: the tab with its empty state, no console errors.

RISKS / LIMITATIONS
- [NOT VERIFIED] Rows, saving, adding and deleting: no course had a CLO, and the backend with the new column has not
  been restarted.
- Existing bug, not changed: the attainment schemas expect `cloAttainments`, `cloCode`, `averageAttainmentScore`,
  `ploSummaries`, while the backend sends `clos`, `code`, `classAverageScore`, `ploSummary`. The attainment
  dashboard therefore cannot show real results, and its "70" target is still a schema default.
- Toasts of the existing CLO hooks are Vietnamese only.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: fix the attainment schema mismatch.
