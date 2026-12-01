# Gradebook without a column per assessment

- Date: 2026-12-01
- Plan: approved by the user in chat before implementation (summary: two vertical views instead of a wide table).

STATUS: PARTIAL

SUMMARY: The gradebook no longer grows sideways. Teachers see one row per student (submitted count,
work to grade, average) that expands into a list, or pick one assessment and see every student.
Students see their own list. Used by both the course page and the class page.

FILES: created `components/classwork/GradebookViews.tsx`, `utils/gradebook-view.ts`,
`__tests__/gradebook-view.test.ts` (all under `src/features/assignments/`) and this report; modified
`CourseClassGradebook.tsx`, `src/messages/vi.json`, `src/messages/en.json`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests: 5 new ✔; the assignments folder has 6 test
files failing and 20 entries passing; the failures shown are about other screens (create forms,
assignment lists, exams, submissions, preview), none about the gradebook · build not run

Seen in the browser (teacher, course gradebook, real data, dark theme, 1440x900): both views and
expanding a student.

ASSUMPTIONS:
- The average is the unweighted mean percentage of graded work; missing work is not counted as zero.

RISKS / LIMITATIONS:
- Search and per-assessment figures cover only the current page of 20 students (stated on screen).
- [NOT VERIFIED] Student account, class page, light theme, phone width, a class with several pages.
- [NOT VERIFIED] Whether the 6 failing test files failed before this change; none imports the files
  changed here.

DOCS: not needed (no API change)

DEPLOYMENT: not deployed

NEXT: check the student view with a student account.
