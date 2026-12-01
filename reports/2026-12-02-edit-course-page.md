# Edit course page

- Date: 2026-12-02
- Plan: direct request from the user.

STATUS: PARTIAL

SUMMARY: New page `/courses/[id]/edit` (name, description, cover image, status, visibility), opened by an
"Edit course" button on the course banner. Only changed fields are sent, using the existing course APIs.

FILES: created `app/courses/[id]/edit/page.tsx`, `components/EditCoursePageView.tsx`,
`services/course-edit.service.ts`, `__tests__/course-edit.test.ts`, this report; modified the courses
index, `CourseBanner`, `CourseDetailPageView`, `vi.json`, `en.json`, `TASKS.md`

CHECKS: lint not run (no script) · typecheck ✔ · tests ✔ 3 new · build not run

Seen in the browser (course owner, dark theme): the form loads the real course. Nothing was saved.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Saving, image upload, the non-owner message, light theme, phone width.
- The server lets only the owner or an administrator save; class teachers cannot.
- Course code, credits and semester cannot be changed: the update API has no such fields.
- Status and details are two requests; if the second fails the first stays saved.
- Leaving the page with unsaved changes does not ask first.

DEPLOYMENT: not deployed

NEXT: change a description on a test course and save.
