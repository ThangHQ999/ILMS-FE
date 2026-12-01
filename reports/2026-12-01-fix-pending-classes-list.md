# Fix `/classes` Pending Approval ("Chờ duyệt") List Across BE & FE

- **Date:** 2026-12-01
- **Plan summary:** Support `memberStatus` query filtering and response mapping in `ILMS-BE`, add a dedicated `pendingQuery` on `/classes`, switch to the `PENDING` tab automatically after requesting to join an approval-required class, and let pending members cancel their request instead of hitting a 403 class link.

```text
STATUS: PARTIAL
SUMMARY: Fixed the empty "Chờ duyệt" (`PENDING`) tab on `/classes` across `ILMS-BE` and `ILMS-FE`. Backend `GET /api/v1/classes` now accepts `memberStatus` (defaulting to `ACTIVE` so other views stay untouched) and returns `memberStatus` in `ClassResponseDTO`; Frontend queries `memberStatus=PENDING` independently, shows an accurate badge count, routes pending joins to the `PENDING` tab, and replaces the enter-class button with "Hủy yêu cầu".
FILES:
  created:
    - reports/2026-12-01-fix-pending-classes-list.md
  modified:
    - d:\ILMS project\ILMS-BE\src\main\java\com\example\ilms\dto\classDTO\ClassResponseDTO.java
    - d:\ILMS project\ILMS-BE\src\main\java\com\example\ilms\repository\ClassRepository.java
    - d:\ILMS project\ILMS-BE\src\main\java\com\example\ilms\service\ClassService.java
    - d:\ILMS project\ILMS-BE\src\main\java\com\example\ilms\controller\ClassController.java
    - src/features/classes/schemas/class.schema.ts
    - src/features/classes/services/class.service.ts
    - src/features/classes/components/JoinClassModal.tsx
    - src/features/classes/components/ClassListPageView.tsx
    - src/features/classes/components/ClassCardItem.tsx
    - src/messages/vi.json
    - src/messages/en.json
    - TASKS.md
CHECKS: lint not configured (no script in package.json) · typecheck ✔ (`npx tsc --noEmit`) · tests ✔ (BE `.\gradlew.bat test` for `ClassServiceTest`, `ClassControllerTest`, `ClassOverviewServiceTest` ✔ · FE `classes` i18n parity 2088 keys ✔) · build ✔ (`npm run build`)
ASSUMPTIONS: `POST /api/v1/classes/{classId}/leave` removes `PENDING` `ClassMember` rows for students wishing to cancel their join request; callers omitting `memberStatus` expect `ACTIVE` classes only.
RISKS / LIMITATIONS: [NOT VERIFIED] Live browser + restarted Spring Boot end-to-end flow (joining an approval-required class, viewing it in "Chờ duyệt", cancelling it, or teacher approving it) has not been executed yet; `ILMS-BE` must be restarted for the new `memberStatus` parameter/field to take effect.
DOCS: updated TASKS.md
DEPLOYMENT: not deployed (restart ILMS-BE required locally)
NEXT: Restart `ILMS-BE` and test joining a class that requires approval on `/classes`, confirming it appears in "Chờ duyệt" with the badge count and can be cancelled cleanly.
```
