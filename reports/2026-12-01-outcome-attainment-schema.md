# Fix the outcome attainment report

- Date: 2026-12-01
- Plan: no separate plan file; the user asked to fix the report page after the mismatch noted in `reports/2026-12-01-course-clo-tab.md`.

STATUS: PARTIAL

SUMMARY: The attainment schemas expected field names the backend does not send, so outcome rows and
names were lost and a target of 70 was invented. The schemas now read the backend names
(`dto/attainment`) and convert them to the names the screens use. A missing target shows "—". The KPI
caption no longer claims a fixed ">= 70%". `?tab=attainment` now opens that tab.

FILES:
- modified: `src/features/outcomes/schemas/outcome-attainment.schema.ts`,
  `src/features/outcomes/components/OutcomeAttainmentDashboard.tsx`,
  `src/features/outcomes/components/CourseOutcomesPageView.tsx`,
  `src/features/classes/components/detail/StudentGradeReportView.tsx`,
  `src/messages/vi.json`, `src/messages/en.json`, `TASKS.md`
- created: `src/features/outcomes/__tests__/attainment-schema.test.ts`, this report

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ (68 filtered, including 4 new; 3 of them
failed before the fix) · build not run (dev server is running)

Seen in the browser (read only): the class report loads as a teacher, the API answers 200, no console
errors, empty state shown, and the `?tab=attainment` link opens the tab.

ASSUMPTIONS:
- The server sends no target for programme outcomes; the screen shows 70, the value the server judges
  them against (`OutcomeAttainmentService.PROGRAMME_TARGET`).

RISKS / LIMITATIONS:
- [NOT VERIFIED] A report with real data: none of the courses has a CLO.
- [NOT VERIFIED] The student report view and a student account.
- The outcomes page still shows the course id where a title belongs, and several of its labels are
  not translated. Not changed here.

DOCS: not needed (no API change; the frontend now matches the existing response).

DEPLOYMENT: not deployed

NEXT: add one CLO linked to a concept in a test course, press "Recalculate" and check the numbers.
