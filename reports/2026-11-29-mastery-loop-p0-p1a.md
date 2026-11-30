# Mastery Loop — P0 (sửa lỗi gắn concept, khung `features/mastery`) và P1a (GV: bảng, điểm nghẽn, drawer)

- **Date:** 2026-11-29
- **Plan summary:** Sửa lưu/đọc concept của ngân hàng câu hỏi, dựng `src/features/mastery`, thêm tab "Bản đồ tri thức" trong trang chi tiết lớp bằng API sẵn có (field mới đều tùy chọn).
- **Plan đã duyệt:** PRD / BE SPEC `knowledge_mastery_loop` và `mastery-loop/API_CONTRACT.md` (ngoài repo).

```text
STATUS: COMPLETE (phạm vi FE của đợt này; chưa chạy với backend thật hay trong app đang chạy)
SUMMARY: Câu hỏi có concept không còn bị mất khỏi ngân hàng, concept đi trọn vòng đọc-sửa-lưu, mọi chỗ chọn concept dùng danh mục canonical_code của môn, studio tạo quiz gắn được concept. Giảng viên có tab Bản đồ tri thức (bảng, điểm nghẽn, drawer chi tiết học sinh).
CHECKS: lint not run (repo không có script lint) · typecheck ✔ (tsc exit 0) · tests ✔ 72 test, 65 pass, 7 fail có sẵn từ trước (baseline 40/33/7, cùng 7 file) · build not run (theo yêu cầu)
DEPLOYMENT: not applicable (chưa commit)
```

## Files
**Tạo mới**
- `src/features/mastery/` — `schemas/`, `services/`, `hooks/`, `constants.ts` (query keys), `utils/`, `components/shared/`, `components/teacher/`, `index.ts`, `__tests__/`
- `src/features/assignments/`: `components/question-bank/ConceptPicker.tsx`, `hooks/useConceptCatalog.ts`, `services/concept-catalog.service.ts`, `utils/concept-mapping.ts`, `__tests__/question-concepts.test.ts`
- `reports/2026-11-29-mastery-loop-p0-p1a.md`

**Sửa**
- Ngân hàng câu hỏi: `question-bank.service.ts`, `question-bank.schema.ts`, `quiz.schema.ts`, `QuestionEditorModal.tsx`, `QuestionAiImportConceptModals.tsx`, `AzotaEditorSplitView.tsx`, `QuestionBankFilterBar.tsx`, `QuestionBankPageView.tsx`, `TeacherCreateQuizStudioView.tsx`
- Lớp học: `ClassDetailPageView.tsx`, `ClassDetailBanner.tsx`, `useClassDetail.ts`, `AzotaInlinePasteTab.tsx`, `src/app/classes/[id]/page.tsx`
- `src/messages/vi.json`, `en.json` (chỉ thêm namespace `mastery` ở cuối), `TASKS.md`, `docs/api-spec.md` (§9.2, §21), `docs/glossary.md`, `docs/design-system.md`

## Đối chiếu phát hiện của SPEC
- **B0.1 — mô tả cơ chế chưa đúng, lỗi nặng hơn.** Đọc `c.id` là có thật, nhưng trước đó `bankQuestionItemSchema` bắt buộc `concepts[].id` mà BE không gửi, nên câu có concept **bị loại hẳn khỏi danh sách** (không mở sửa được); tạo câu có concept báo lỗi dù BE đã lưu; bản nháp AI có concept bị bỏ. Đã tái hiện bằng test thất bại trước khi sửa.
- **B0.2 — đúng.** Ngoài editor và modal AI, màn Azota và ô lọc concept ở ngân hàng cũng dùng id dòng mapping; đã sửa cả bốn.
- **B0.4 — đúng.**

## Khác với contract / spec
- `/questions/generate-ai` vẫn gửi `conceptIds` (là `canonical_code`): DTO sinh câu hỏi không có field `concepts`. Mọi request tạo/sửa câu hỏi chỉ gửi `concepts`; `conceptIds` đã bị bỏ khỏi `questionRequestSchema`.
- Bản nháp AI chỉ lưu những concept có trong danh mục môn (generator có thể bịa id kiểu `CONCEPT_1`); không khớp thì dùng lựa chọn của GV.
- Heatmap cũ (component, schema, service) **giữ nguyên trong `features/outcomes`**: `CourseOutcomesPageView` (outcomes) và `ClassHeatmapTab` (competency) đang dùng; chuyển sang `mastery` sẽ tạo import chéo feature hoặc phải ghép lại hai trang đó ở tầng route.
- Service mới chỉ có cho 3 API đang dùng; schema có đủ cho mọi shape trong contract.
- Chưa có chế độ Đồ thị (đợt sau).
- `getMasteryLevel` dùng ngưỡng MASTERED theo engine (85 với `ema`, 90 nếu không); ô và cột luôn dùng `masteryStatus` của BE.
- Mức MASTERED dùng màu teal của Tailwind (không có token). Bộ chọn môn/mức dùng `<select>` gốc có `<label>` thay vì `CustomSelect`.
- Lọc concept ở ngân hàng câu hỏi nay yêu cầu chọn môn trước.
- `docs/` được cập nhật thêm ngoài danh sách việc được giao, vì §21 và mẫu `conceptIds` ở §9.2 đã sai.

## Assumptions
- Tab Bản đồ tri thức chỉ hiện cho vai trò không phải `STUDENT` (BE vẫn là nơi kiểm tra quyền).
- Trang chi tiết lớp và bản đồ dùng chung tham số URL `courseId` với tab Bài tập; thêm `view`, `level`, `q`, `page`.
- Đổi môn trong editor sẽ bỏ các concept vừa chọn thêm; mapping đã lưu giữ nguyên nếu người dùng không sửa.

## Đã kiểm tra thế nào (giao diện)
- Test render phía server với `vi.json`/`en.json` thật (không thiếu key, tên a11y đúng).
- Ảnh chụp HTML tĩnh bằng Edge headless: sáng, tối, rộng 500px, bảng 35 concept × 30 học sinh có cuộn. Phát hiện và đã sửa: icon 24px làm phình ô; hàng lọt qua header/cột dính; nhãn nhóm concept trôi mất khi cuộn.
- Bundle tạm (ngoài repo) với HTTP giả và shim `next/navigation`: phím mũi tên, drawer (focus, Escape qua sự kiện `cancel`, backdrop), tìm kiếm/lọc/trang trên URL, vòng sửa-lưu của editor câu hỏi; 0 cảnh báo React.

## Risks / limitations
- [NOT VERIFIED] Chưa gọi API thật; chưa chạy trong app Next đang chạy (tab trên banner, phân quyền theo vai trò, tải môn của lớp chưa được thử lúc chạy).
- [NOT VERIFIED] Modal AI, màn Azota, studio tạo quiz, ô lọc concept: chỉ qua typecheck, chưa thao tác thử.
- Tìm học sinh (`search`) và `classId` tùy chọn của danh mục concept cần bản BE mới (đã thấy trong working tree `ILMS-BE`); BE cũ sẽ bỏ qua `search` và báo lỗi tải danh mục khi không chọn lớp.
- Chưa chọn lớp ở ngân hàng thì chưa có danh sách môn, nên câu mới chưa gắn được concept (hành vi có từ trước).
- Dòng mapping rác do B0.2 vẫn còn trong DB cho tới khi dọn (BE SPEC §2.1); editor hiện chúng là "không thuộc môn này" để GV bỏ.
- Chưa đụng tới: `ConceptManagerModal` vẫn tạo dòng `/question-concepts` với `conceptId` = tên; soạn nhanh Azota trong lớp chưa có bộ chọn concept.
- Chuỗi tiếng Việt viết cứng có sẵn trong các màn được sửa chưa được i18n hóa (ngoài phạm vi).
- Hai bảng heatmap (cũ ở outcomes/competency, mới ở tab lớp) tồn tại song song.
- `getClassCourses` (có sẵn) nuốt lỗi và trả danh sách rỗng, nên khi tải môn thất bại tab hiện "Lớp chưa có môn học" thay vì lỗi kèm nút thử lại.
- Tab chỉ liệt kê môn trạng thái `ACTIVE` của lớp.

## Review
Tự đọc lại diff; đã sửa:
- `classId` của lớp không chứa môn đang chọn có thể bị gửi cho danh mục concept (editor, modal AI).
- Xóa một tìm kiếm rỗng kết quả có thể chớp thông báo "lớp chưa có học sinh" từ dữ liệu placeholder.
- Ba lỗi bố cục nêu ở mục kiểm tra giao diện.

## Next
Chạy FE với BE mới (`ILMS_MASTERY_ENGINE=ema` và tắt), mở `/classes/{id}?tab=mastery`, sửa một câu đã có concept rồi lưu và kiểm tra tag còn nguyên.
