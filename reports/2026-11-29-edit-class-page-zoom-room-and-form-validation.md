# Nâng cấp Form Tạo Lớp, Thêm Trang Sửa Lớp học & Chuẩn hóa Validation

- **Ngày:** 2026-11-29
- **Tóm tắt kế hoạch:** Cài đặt `react-hook-form` + `@hookform/resolvers`, chuyển Lịch học tự động sang cột trái kèm trường Số buổi học dự kiến FE tự tính, mặc định Phòng Zoom, dùng `ClassCardItem` thật trong modal xem trước, tạo trang `/classes/[id]/edit` kèm link ở Phần 1 `ClassSettingsTab`, chuẩn hóa validation hiển thị lỗi dưới từng field và đa ngôn ngữ `vi`/`en` đối xứng.

```text
STATUS: COMPLETE
SUMMARY: Upgraded `/classes/create` and added `/classes/[id]/edit` using `react-hook-form` + Zod (`buildClassFormSchema`) with inline field errors, moved `ClassScheduleBuilder` to the left column, added auto-calculated Estimated Sessions, defaulted schedule rooms to Zoom, rendered `ClassCardItem` inside the preview modal, added the "Edit class info" link in `ClassSettingsTab` Section 01, and ensured 100% vi/en i18n key symmetry (415 keys).
FILES:
- created: src/features/classes/utils/classSchedule.utils.ts
- created: src/features/classes/components/EditClassPageView.tsx
- created: src/app/classes/[id]/edit/page.tsx
- created: src/app/classes/[id]/edit/loading.tsx
- created: src/app/classes/[id]/edit/error.tsx
- created: src/features/classes/__tests__/classSchedule.test.ts
- created: reports/2026-11-29-edit-class-page-zoom-room-and-form-validation.md
- modified: package.json, package-lock.json
- modified: src/features/classes/schemas/class.schema.ts
- modified: src/features/classes/components/ClassScheduleBuilder.tsx
- modified: src/features/classes/components/CreateClassPageView.tsx
- modified: src/features/classes/components/detail/ClassSettingsTab.tsx
- modified: src/features/classes/index.ts
- modified: src/messages/vi.json, src/messages/en.json
- modified: TASKS.md
CHECKS: lint not configured (no lint script in package.json) · typecheck ✔ (`npx tsc --noEmit`) · tests ✔ (3/3 in `classSchedule.test.ts` + 415/415 `classes` i18n keys symmetric) · build ✔ (`npm run build`, 44/44 pages)
ASSUMPTIONS: `PUT /api/v1/classes/{id}` accepts `startAt`, `endAt`, `visibility`, `requireApproval`, `isCodeActive`, `backgroundUrl`, `maxCapacity`, `name`, `title`, `description`, `academicYear`, `major`.
RISKS / LIMITATIONS: [NOT VERIFIED] Live browser form submission against running BE for `/classes/create` and `/classes/[id]/edit` was not executed.
DOCS: updated TASKS.md
DEPLOYMENT: not applicable
NEXT: Test creating and editing a class in the running dev environment to verify validation messages, Zoom room default, preview card, and `/classes/[id]/edit` save flow.
```
