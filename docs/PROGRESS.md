# PROGRESS.md — Trạng thái dự án EasyStudys

Cập nhật: 2026-12-27 · Branch: `main` (commit mới nhất: `951aff4`).

## Đã xong & đã test (`npm test`: 8/8 file, 55/55 tests pass; `npm run build` pass ngày 2026-12-27)
- Nền tảng đa môn: Tin học GDPT (137 bài), Toán GDPT (**247 bài**, KaTeX + SVG — riêng lớp 6 gồm **43 bài**, lớp 7 gồm **37 bài**, lớp 8 gồm **39 bài**, lớp 9 gồm **32 bài**), Tin học Quốc tế IC3 (44 bài: Spark Lv1–3, GS6 Lv1–3).
- Cập nhật chương trình **Toán lớp 7** đầy đủ **37 bài / 10 chương** (Tập 1–2) theo `chuong-trinh-toan-7.md`: đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.223` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 8/9/11 (`M7-02→M7-03`, `M7-03→M7-06`, `M7-08→M7-14`, `M7-09→M7-35`, `M7-11→M7-28`, `M7-12→M7-30`).
- Cập nhật chương trình **Toán lớp 8** đầy đủ **39 bài / 10 chương** (Tập 1–2) theo `chuong-trinh-toan-8.md`: đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.314` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 9/11 (`M8-06→M8-25`, `M8-07→M8-28`, `M8-10→M8-15`, `M8-12→M8-35`).
- Cập nhật chương trình **Toán lớp 9** đầy đủ **32 bài / 10 chương** (Tập 1–2) theo `chuong-trinh-toan-9.md`: đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.102` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 10 (`M9-03→M9-06`, `M9-06→M9-18`, `M9-07→M9-19`, `M9-09→M9-11`, `M9-12→M9-26`), tổng số bài Toán lên **`247`** trong `subjects.ts` và `properties.test.ts`. Đã pass `npm test` (8/8 file, 55/55 tests) & `npm run build` (`tsc && vite build`).
- Thiết kế lại giao diện trang **Toán 9** toàn chiều ngang `1600px` (`7e1ae1a`, `ef59081`): 3 ô chức năng lớn (Hình học 3D, Ôn tập, Bộ sách đang học đổi trực tiếp không mở modal), ô Tiếp tục học, danh sách đủ bài 1→12 nổi bật bài đang học, cột phụ 30% (tìm kiếm + phân bố chủ đề thật + minh họa parabol SVG). Đã kiểm tra không tràn ngang ở `1920px`, `1366px`, `390px` và pass build/test.
- Cập nhật chương trình **Toán lớp 6** đầy đủ **43 bài / 9 chương** (Tập 1–2) theo `chuong-trinh-toan-6.md` (`951aff4`): đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.529` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 7 (`M7-01→M6-23`, `M7-02→M6-06`, `M7-06→M6-37`, `M7-12→M6-43`), tổng số bài Toán lên `175` trong `subjects.ts` và `properties.test.ts`.
- Đồng bộ câu hỏi thật IC3 GS6 Lv2 (khối 7, 261 câu đã làm sạch -> `Tong_hop_Full_cau_hoi_khoi_7_V3_CLEANED.xlsx`) & Lv3 (khối 8, từ `Ôn tập tổng hợp khối 8_VI.xlsx`) theo PPCT PDF.
- Dịch song ngữ VI/EN cho `informatics`, `math`, `intl-informatics` (đã pass `[i18nCurriculum]`).
- Xưởng Hình học không gian 3D (`packages/domain/geometry3d.ts`, 7/7 tests pass).
- Hệ thống tài khoản legacy + role (`packages/domain/account.ts`, 8/8 tests pass), mastery/Leitner, theme, i18n, mascot, 17 property tests.
- Ràng buộc mở khóa Bài 1 theo lớp & bypass lock cho `admin`.

## Đã commit trên `main` nhưng CHƯA có test tự động (cần kiểm thử tay/E2E)
- Tích hợp Supabase Auth/Postgres/RLS (`90c616a`, `ed300ba`, `fe42c78`, `fb2ec2d`, `c48cb81`).
- Realtime presence online/offline & bạn cùng trường/lớp (`7d29c0a`).
- Vai trò `teacher`, đăng ký username-only + liên kết email tùy chọn (`7a0819b`, `b6eebe1`, `84ed4b1`).
- Lớp học kiểu Google Classroom (`15ab4b4`, `4b30cdf`): link mời, duyệt học sinh, giao bài, theo dõi tiến độ, tạo đề từ ngân hàng câu hỏi.
- `AdminDashboard` tại `/admin` (`bc75dbe`) & routing đa trang (`9396ae6`).
- Chỉnh sửa UI mới nhất (`56f2bf4`..`a6b7e91`): bỏ mascot, đồng nhất font, bỏ đối chiếu SGK/chữ "chặng", bắt sửa câu trắc nghiệm sai, sửa render KaTeX inline.
- `npm run build`: CHƯA chạy lại trong phiên 2026-12-22 (lần cuối được ghi trong chat trước các commit Supabase là pass).

## Đang làm dở / chưa commit
- `src/components/ClassroomView.tsx` (modified, -6 dòng): đang xóa thông báo `setAlert` success khi bật/tắt `inviteEnabled` trong hàm toggle link mời — CHƯA RÕ có chủ đích giữ hay revert.
- `docs/superpowers/specs/2026-12-21-ic3-exam-prep-design.md` (untracked): bản nháp thiết kế chức năng Ôn luyện & Thi thử IC3 (6 dạng câu hỏi + Storage bucket `ic3-exam-media`), **chưa duyệt, chưa code**.
- `chuong-trinh-toan-6.md` (untracked): tài liệu nguồn chương trình Toán lớp 6 (KNTT 2026–2027).
- `chuong-trinh-toan-7.md` (untracked): tài liệu nguồn chương trình Toán lớp 7 (KNTT 2026–2027).
- `chuong-trinh-toan-8.md` (untracked): tài liệu nguồn chương trình Toán lớp 8 (KNTT 2026–2027).
- `chuong-trinh-toan-9.md` (untracked): tài liệu nguồn chương trình Toán lớp 9 (KNTT 2026–2027).
- 3 file ảnh untracked ở root: `trang chủ chọn môn.jpg`, `trang môn học.jpg`, `trang vào bài học chặng.jpg`.

## Lỗi còn lại / cần lưu ý
- `src/data/informatics.curriculum.json` vừa static import ở `App.tsx` vừa dynamic import ở `subjects.ts` (Vite cảnh báo không tách chunk riêng).
- `src/components/ClassroomView.tsx` đã rất dài (~1.875 dòng), khó bảo trì.
- Chấm điểm IC3 Exam Prep (theo spec) dự kiến làm phía client MVP; chưa có Edge Function/RPC chống xem đáp án qua DevTools.
- Độ bao phủ kiểm thử của `supabaseBackend.ts`, `classroomService.ts`, `ClassroomView.tsx`, `AdminDashboard.tsx`: CHƯA RÕ (hiện chưa có unit/integration test).
- `PLAN.md` ở root đã cũ (dừng ở `U-034`, chưa phản ánh Supabase/EasyStudys/Classroom).

## Cách đã thử nhưng thất bại
- Chạy `npm run dev -- --port 5173 --host 127.0.0.1` trên npm/Windows: bị nuốt cờ `--port` khiến Vite serve sai/404; khắc phục bằng `npx vite --port 5173 --host 127.0.0.1`.
- Dùng `&&` hoặc cú pháp bash trong PowerShell 5.1: lỗi cú pháp; dùng `; if ($?) { ... }`.
- Tạo 1 file `build_ic3_gs6_lv2` ban đầu đặt sai dòng header Excel (row 6 thay vì row 11) → đã sửa phát hiện động dòng `STT`.

## Bước tiếp theo đề xuất
1. Chốt trạng thái thay đổi chưa commit ở `src/components/ClassroomView.tsx` (commit hoặc revert) và xử lý 3 ảnh `.jpg` untracked.
2. Duyệt `docs/superpowers/specs/2026-12-21-ic3-exam-prep-design.md`, sau đó triển khai migration `20261221_ic3_exam_prep.sql` + `packages/domain/ic3Exam.ts` + unit test.
3. Chạy `npm run build` kiểm tra TypeScript/Vite sau các commit mới nhất.
4. Viết test cơ bản cho `classroomService` / `supabaseBackend` (hoặc kiểm thử tay end-to-end luồng GV–HS–Admin).
