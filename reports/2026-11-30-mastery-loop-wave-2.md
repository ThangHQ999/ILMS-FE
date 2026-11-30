# Mastery Loop — đợt 2 (P1b, P2, P3, P4, P5)

- **Date:** 2026-11-30
- **Plan summary:** Đồ thị nhiệt, trang kiến thức của học sinh, độ phủ concept khi giao bài, gợi ý và luyện tập, dọn mock.
- **Plan đã duyệt:** PRD / BE SPEC `knowledge_mastery_loop`, `mastery-loop/API_CONTRACT.md`, đối chiếu `ILMS-BE/docs/api-spec.md` §21.4–21.7.

```text
STATUS: PARTIAL (chức năng đã viết và kiểm bằng typecheck, test, trình duyệt headless với HTTP giả; chưa chạy với backend thật; còn 2 file cũ chưa xóa được)
CHECKS: lint not run (repo không có script) · typecheck ✔ · tests 79: 72 pass, 7 fail có sẵn · build not run (theo yêu cầu)
DEPLOYMENT: not applicable (chưa commit)
```

## Đã làm
- **P1b:** chế độ `view=graph` ở tab Bản đồ tri thức (`@xyflow/react`, chỉ xem; cả lớp hoặc một học sinh; đường gốc rễ lỗ hổng; chế độ danh sách; màn hẹp mặc định chỉ hiện nút yếu).
- **P2:** `/competency` thay mock bằng bản đồ của chính học sinh (chọn lớp/môn trên URL); khối "Tiến bộ kiến thức" ở trang kết quả (`WAITING_FOR_RESULTS` hiện ghi chú, `ENGINE_DISABLED` ẩn).
- **P3:** banner độ phủ, hộp thoại khi giao (Gán ngay / Vẫn công bố / Hủy), đồng bộ concept, "Cần xác nhận" + xác nhận, khái niệm chính/phụ, giới hạn 5 concept.
- **P4:** gợi ý ôn tập, `/competency/practice/[sessionId]` (player, kết quả kèm giải thích, luyện lại câu sai, bỏ phiên), ô `allow_practice`. `AzotaInProgressPlayer` chuyển sang `components/shared` và được dịch (namespace `quizPlayer`).
- **P5:** xóa `features/competency` (mock); heatmap cũ rời `features/outcomes`, trang `/courses/[id]/outcomes` ghép bảng mới ở tầng route.
- **Việc tồn đọng:** `ConceptManagerModal` nay chỉ xem danh mục (không còn tạo dòng có mã = tên); soạn nhanh trong lớp có bộ chọn concept; ngân hàng câu hỏi chọn được môn mình sở hữu khi chưa chọn lớp (`GET /courses`).

## Cần bạn làm
Xóa tay hai file: `src/features/outcomes/components/ClassKnowledgeHeatmapMatrix.tsx` và `src/features/outcomes/schemas/knowledge-heatmap.schema.ts`. Tài khoản chạy agent có quyền ghi nhưng không có quyền xóa (ACL); nội dung đã được thay bằng `export {};`, không còn nơi nào import.

## Giả định và chỗ phải đoán
- Xác nhận concept: `ConceptMappingDTO` không có id dòng và trạng thái duyệt, nên FE đọc `GET /question-concepts?questionId=` (`id`, `conceptId`, `reviewedAt`).
- Gợi ý `EXPLORE_NEW` tạo phiên `mode: CONCEPT`.
- Danh sách học sinh để chọn trên đồ thị lấy 50 dòng đầu của heatmap.
- "Gán ngay" mở ngân hàng câu hỏi theo lớp và môn, không mở thẳng từng câu.
- Nếu gọi độ phủ lỗi thì vẫn cho giao (chỉ cảnh báo, không chặn).
- Số "làm chủ / yếu" ở trang học sinh đếm theo `masteryStatus`, không dùng `weakCount` của BE (nghĩa khác).

## Chưa đáp ứng
- `GET /me/practice-sessions` (lịch sử) chưa có giao diện (không nằm trong danh sách việc).
- Báo cáo PLO bị 403 với người không phải admin: FE không có giao diện gọi API này (chỉ có hàm service), nên không có gì để ẩn.
- Nút "Luyện lại câu sai" không biết trước có câu hợp lệ hay lớp đã lưu trữ; lỗi được báo bằng thông báo.
- Hộp thoại độ phủ chỉ gắn ở các đường giao bài đang được dùng; `CreateClassworkDrawer` và `TeacherExamManagementView` (không màn nào render) không gắn.
- Giảng viên vào `/competency` thấy trạng thái trống (trang chỉ cho lớp mình là học sinh).
- Chọn môn khi chưa chọn lớp chỉ gồm môn mình sở hữu (admin: tất cả); giảng viên chỉ được phân dạy vẫn cần chọn lớp.
- Namespace `competency` trong messages không còn được dùng bởi trang đã xóa; chưa gỡ.
- Chuỗi tiếng Việt cứng có sẵn ở các màn cũ được sửa chưa i18n hóa; vài thông báo mới trong các màn đó theo cùng kiểu.

## Checks
- `npx --no-install tsc --noEmit -p tsconfig.json`: exit 0.
- `npx --no-install tsx --test "src/**/__tests__/*.test.ts"`: 79 test, 72 pass, 7 fail (baseline đợt này 72/65/7; cùng 7 file, kết quả từng assertion giống ban đầu).
- Trình duyệt headless với HTTP giả và shim `next/navigation`: trang học sinh (engine mặc định), đồ thị, tạo/nộp phiên luyện, khối delta, hộp thoại giao bài; ảnh chụp trang học sinh và đồ thị.

## Chưa kiểm chứng
Chưa gọi backend thật; chưa chạy trong app Next. Chưa thao tác thử: nối hộp thoại độ phủ vào từng màn giao bài, banner đồng bộ, xác nhận concept, modal danh mục, soạn nhanh trong lớp, bảng ở trang chuẩn đầu ra, đồ thị phía giảng viên. Chưa xem giao diện tối của các màn đợt 2.

## Next
Chạy FE với BE đã xong (cả `latest-accuracy` và `ema`) và đi một vòng: gắn concept → giao quiz → học sinh nộp → xem delta → luyện tập.
