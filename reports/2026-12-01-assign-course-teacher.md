# Phân công giảng viên dạy môn học (ILMS-BE & ILMS-FE)

Date: 2026-12-01
Plan summary: Enforce class-level write authorization, auto-enroll assigned teachers into `class_members`, and support `clearTeacher` in `ILMS-BE`, then build `AssignCourseTeacherModal`, `ChangeCourseInstructorModal`, and teacher picker flows in `ILMS-FE` with symmetric `vi`/`en` i18n.

```text
STATUS: PARTIAL
SUMMARY: Implemented end-to-end teacher assignment for class courses (`POST`/`PUT /classes/{classId}/courses`) and course lead instructor updates (`PATCH /courses/{id}/instructor`) across ILMS-BE and ILMS-FE. Backend auto-adds assigned teachers to `class_members` (`TEACHER`/`ACTIVE`), blocks assigning active students, enforces class-scoped write authorization, and supports `clearTeacher`.
FILES:
- ILMS-BE modified:
  - src/main/java/com/example/ilms/exception/ErrorCode.java
  - src/main/java/com/example/ilms/dto/classDTO/UpdateClassCourseMetadataRequestDTO.java
  - src/main/java/com/example/ilms/controller/ClassCourseController.java
  - src/main/java/com/example/ilms/service/ClassCourseService.java
- ILMS-FE created:
  - src/features/classes/components/detail/AssignCourseTeacherModal.tsx
  - src/features/courses/components/detail/ChangeCourseInstructorModal.tsx
- ILMS-FE modified:
  - src/features/classes/schemas/class-detail.schema.ts
  - src/features/classes/services/class-detail.service.ts
  - src/features/classes/hooks/useClassDetail.ts
  - src/features/classes/components/detail/ClassDetailPageView.tsx
  - src/features/classes/components/detail/ClassSubjectsTab.tsx
  - src/features/classes/components/detail/ClassDetailModals.tsx
  - src/features/classes/components/detail/CreateSubjectModal.tsx
  - src/features/courses/schemas/course.schema.ts
  - src/features/courses/services/course.service.ts
  - src/features/courses/hooks/useCourse.ts
  - src/features/courses/components/detail/CourseBanner.tsx
  - src/features/courses/components/detail/CourseDetailPageView.tsx
  - src/messages/vi.json
  - src/messages/en.json
  - TASKS.md
CHECKS: lint not run (no lint script in package.json) · typecheck ✔ (npx tsc --noEmit passed) · tests not run (BE `gradlew.bat testClasses` passed; runtime/JUnit tests not run) · build ✔ (`npm run build` passed)
ASSUMPTIONS: `/chat/users/search` is accessible to class owners/teachers/admins for searching instructors; `ClassMember.id` maps to `user.id` per `ClassMemberResponseDTO`.
RISKS / LIMITATIONS:
- [NOT VERIFIED] Live browser flow against running Spring Boot + MySQL (`assignCourse`, `updateClassCourse`, `clearTeacher`, `updateCourseInstructor`) has not been executed yet; marked PARTIAL until runtime E2E verification passes.
- `/chat/users/search` does not filter exclusively by `ROLE_TEACHER` on the backend, so search results can include other active users.
DOCS: updated TASKS.md, reports/2026-12-01-assign-course-teacher.md
DEPLOYMENT: not applicable
NEXT: Restart `ILMS-BE` and test assigning/changing/clearing a teacher on a class course in `/classes/[id]` and changing lead instructor as Admin in `/courses/[id]`.
```

## Review
- Verified `ILMS-BE` compiles cleanly (`gradlew.bat testClasses`), enforcing `assertCanManageClass` on all 5 write methods in `ClassCourseService` and guarding against demoting `OWNER` or assigning an active `STUDENT`.
- Verified `ILMS-FE` passes `npx tsc --noEmit` and `npm run build` with 0 errors, no cross-feature imports between `courses` and `classes`, and 0 key parity diff between `vi.json` and `en.json` for modified namespaces.
