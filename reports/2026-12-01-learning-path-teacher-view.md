# Teachers can look at a learning path

- Date: 2026-12-01
- Plan: direct request from the user.

STATUS: PARTIAL

SUMMARY: Class staff can open the path to a concept, read only: the whole prerequisite way with the class average, standards and practice-question counts. Nothing is saved and no single student is shown.

CHECKS: typecheck ✔ · 80 filtered tests ✔ · lint and build not run

RISKS / LIMITATIONS: [NOT VERIFIED] against a running server: it still runs the older code, so the screen was seen with the preview answer stubbed inside the page. Question counts for staff are bank questions that allow practice; a student may have fewer usable ones.

DOCS: updated api-spec (backend)

DEPLOYMENT: not deployed

NEXT: restart the backend and open a path as a teacher.
