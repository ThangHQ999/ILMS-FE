# Same tab style on the course page; outcomes page inside the app layout

- Date: 2026-12-01
- Plan: no separate plan file; direct request from the user.

STATUS: PARTIAL

SUMMARY: The CLO, assignments and gradebook tabs now look like the other course tabs (one shared
`PillTabs`). `/courses/[id]/outcomes` now has the sidebar and header, shows the course name instead
of its id, and its header and tab labels are translated.

FILES: created `src/components/shared/PillTabs.tsx` and this report; modified
`CourseDetailPageView.tsx`, `CourseOutcomesPageView.tsx`, `src/app/courses/[id]/outcomes/page.tsx`,
`src/messages/vi.json`, `src/messages/en.json`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ (outcomes) · build not run (dev server is running)

Seen in the browser at 1440x900, dark theme, as a teacher: both pages; no console errors on a fresh load.

ASSUMPTIONS: "class detail page" in the request meant the course page, where these tabs are.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Light theme, phone width, student account.
- The matrix table and the "add CLO / PLO" controls inside it are still Vietnamese only.

DOCS: not needed (no behavior or API change)

DEPLOYMENT: not deployed

NEXT: translate the CLO-PLO matrix.
