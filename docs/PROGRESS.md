# PROGRESS.md — Trạng thái dự án EasyStudys

Cập nhật: 2027-01-01 · Branch: `main` (commit mới nhất: `bfaaaed` + dọn cấu trúc thư mục chưa commit).

## Đã xong & đã test (`npm test`: 9/9 file, 60/60 tests pass; `npm run build` pass)
- **Hoàn thiện đợt A → B → C (2027-01-02):**
  - **A (Sửa lỗi):** (1) Ghi nhớ chỉ hiện `"Em đã nắm rõ kiến thức (đạt ≥ 80%)."` khi `isPassing`; (2) Menu 5 bước chỉ vẽ `✓` khi hoàn thành thật (Khởi động có gửi đáp án, Tương tác có `gameScore > 0`, Luyện tập đạt 100% quiz), bước đã xem nhưng chưa xong hiện chấm `•`; (3) Toán 6 (`WorldMap.tsx`) hiển thị liên tục Bài 1 → 43 đúng thứ tự mở khóa, giữ nguyên ID `M6-01..M6-43` nên không mất tiến độ đã lưu; (4) Nền menu trái `#f4f7f5` kéo dài hết chiều cao trang (`md:self-stretch` + sticky `<nav>`); (5) `VisualExampleCard.tsx` sửa lỗi không render `data.points` trên trục số (`M6-03`, `M6-13`); (6) `M6-01` Khởi động đã đề xuất câu hỏi rõ ràng chờ duyệt (chưa tự sửa nội dung toán); (7) Đổi `"Sắp xếp thứ tự & chứng minh"` → `"Sắp xếp thứ tự"`; (8) Thống nhất tên phần 5 là `"Ghi nhớ"` và chỉ giữ 1 dòng bản quyền **`EasyStudys © 2027`**.
  - **B (Bỏ chi tiết thừa):** Trang chủ bỏ thẻ `"Toán học"` lớn bên phải, nút `"Đăng nhập"` giữa trang và nền kẻ ô; bỏ nhãn `"Hình ảnh minh họa trực quan"` ở `VisualExampleCard.tsx` và hình parabol ở trang Toán 6; đổi `"Góc Nháp & Tự Giải Nhanh"` → `"Nháp"`.
  - **C (Hiệu ứng 150–300ms, tắt khi bật `prefers-reduced-motion`):** Chuyển bước `200ms`, vẽ nét `✓` `240ms`, điểm trục số hiện lần lượt `200ms` (stagger `120ms`), lời giải ví dụ mở từng bước, thẻ `MathOrderGame` & quiz đổi màu mượt / sai rung nhẹ 1 lần `260ms`, lời giải thích trượt xuống `220ms`, điểm tổng kết đếm từ `0` trong `600ms`.
- **Sửa lỗi cắt nội dung & lệch khung khi chụp toàn trang ở trang bài học (`LessonModal.tsx`, 2027-01-01):**
  - Trước đây, dù đã tách route `/bai-hoc/:lessonId` (không render `WorldMap` và `Footer`), bên trong `LessonModal.tsx` ở chế độ `asPage` vẫn còn `overflow-hidden` ở khung chia 2 cột và `overflow-y-auto` ở vùng nội dung bên phải, khiến trình duyệt cuộn nội bộ thay vì cuộn toàn trang (gây cắt phần dài khi chụp full-page screenshot và giữ vị trí cuộn cũ khi đổi bước).
  - Đã bỏ `overflow-hidden` / `overflow-y-auto` / `min-h-0` ở chế độ `asPage` để toàn bộ trang cuộn tự nhiên cho cả 5 bước trên desktop & mobile.
  - Đã chuyển `<header>` (`sticky top-0 z-30`) và sidebar 5 bước `<aside>` (`sticky top-[59px]`, `md:self-start`, `md:min-h-[calc(100vh-59px)]`, `md:overflow-visible`) sang `position: sticky`, không che nội dung.
  - Đã thêm `window.scrollTo({ top: 0, behavior: 'auto' })` khi chuyển bước ở chế độ `asPage` để tránh lệch khung ở bước ngắn (vd: Ghi nhớ).
  - **Đã giữ nguyên** màu sắc, font, khoảng cách, bố cục, nội dung bài học, logic tiến độ/điểm số/khóa mở bước, và giữ nguyên route `/bai-hoc/:lessonId`.
- **Tái cấu trúc toàn bộ website sang kiến trúc đa trang chuẩn Google-style (2027-01-01):**
  - Thêm bộ định tuyến thuần TypeScript không cài thêm thư viện tại `src/router/` (`courses.ts`, `routes.ts`, `RouterContext.tsx`, `routes.test.ts` — 5/5 tests pass).
  - Đầy đủ đường dẫn cho toàn bộ website: `/`, `/khoa-hoc`, `/khoa-hoc/:courseSlug` (vd: `/khoa-hoc/ic3-gs6-l1`, `/khoa-hoc/ic3-spark-l1`, `/khoa-hoc/tin-hoc-6`, `/khoa-hoc/toan-7`), `/bai-hoc/:lessonId` (vd: `/bai-hoc/ic3-g1-01`), `/tien-do`, `/xuong-3d`, `/lop-hoc`, `/lop-hoc/:classId`, `/gioi-thieu`, `/ho-so`, `/cai-dat`, `/dang-nhap`, `/dang-ky`, `/admin`, và trang `404` (`NotFoundPage`) cho đường dẫn sai.
  - Tự động chuyển hướng các đường dẫn cũ (`/mon-hoc` → `/khoa-hoc`, `/mon-hoc/toan/hinh-hoc-3d` → `/xuong-3d`) và giữ nguyên link mời lớp `?class=...`.
  - Tách layout dùng chung `src/layouts/MainLayout.tsx` + `src/components/layout/Footer.tsx` và layout học bài tối giản `src/layouts/LessonLayout.tsx`.
  - Thêm hỗ trợ `asPage` cho `LessonModal.tsx`, `UserProfileModal.tsx`, `SettingsModal.tsx` để chạy toàn trang tại `/bai-hoc/:lessonId` (thanh trên gọn "Về danh sách bài", không có chân trang), `/ho-so` và `/cai-dat` mà không nhân đôi code giao diện.
  - Cập nhật `src/components/Header.tsx` dùng `<Link>` với trạng thái `aria-current="page"` sáng đúng mục đang xem (kể cả trang con).
  - Tạo đầy đủ 13 trang trong `src/pages/`.
  - Thêm bài học mới vào `src/data/*.curriculum.json` tự động có trang `/bai-hoc/:id`, không cần tạo thêm giao diện.
- **Tổ chức lại cấu trúc thư mục gốc dự án (2027-01-01):** Dọn 29 file rời ở root về đúng nhóm chức năng bằng `git mv` / `Move-Item` để giữ lịch sử Git sạch:
  - `docs/archive/`: 15 tài liệu cũ (`00-requirements.md`..`07-plan-on-a-page.md`, `bo-ke-hoach-tich-hop.md`, `PLAN.md`).
  - `docs/curriculum/`: 5 tài liệu KNTT 2026–2027 (`chuong-trinh-tin-hoc-6.md`, `chuong-trinh-toan-6..9.md`) + 2 PDF PPCT IC3 (`PPCT_THQT_IC3_GS6__LV2.pdf`, `PPCT_THQT_IC3_GS6__LV3.pdf`).
  - `docs/design/`: 3 ảnh mockup giao diện (`trang chủ chọn môn.jpg`, `trang môn học.jpg`, `trang vào bài học chặng.jpg`).
  - `data-sources/ic3/`: 3 file Excel ngân hàng câu hỏi nguồn IC3.
  - `schemas/`: `curriculum.schema.json`, `sprite-spec.schema.json`, `palette.json`.
  - Cập nhật đường dẫn tương ứng trong `tools/sprite-forge/forge.js`, `tools/assemble_full_curriculum.py`, `tools/generate_all_extract_docs.py` và bản đồ thư mục trong `AGENTS.md`.
- Nền tảng đa môn: Tin học GDPT (**142 bài** — riêng lớp 6 gồm **17 bài / 6 chủ đề**), Toán GDPT (**247 bài**, KaTeX + SVG — riêng lớp 6 gồm **43 bài**, lớp 7 gồm **37 bài**, lớp 8 gồm **39 bài**, lớp 9 gồm **32 bài**), Tin học Quốc tế IC3 (44 bài: Spark Lv1–3, GS6 Lv1–3).
- Cập nhật chương trình **Tin học lớp 6** đầy đủ **17 bài / 6 chủ đề** theo `docs/curriculum/chuong-trinh-tin-hoc-6.md`: đủ `hook`, `concept`, `theory` (có ghi chú 5 lỗi học sinh hay mắc), `practice`, `game_config`, `quiz`, không yêu cầu lập trình văn bản (ví dụ minh họa dùng Scratch), đồng bộ `752` chuỗi dịch EN trong `informatics.en.json`, cập nhật tiên quyết liên lớp (`G7-04→G6-09`, `G7-06→G6-12`, `G7-10→G6-14`, `G7-11→G6-15`, `G9-08→G6-04`), nâng tổng số bài Tin học lên **`142`** trong `subjects.ts` và `properties.test.ts`. Đã pass `npm test` (8/8 file, 55/55 tests) & `npm run build` (`tsc && vite build`).
- Cập nhật chương trình **Toán lớp 7** đầy đủ **37 bài / 10 chương** (Tập 1–2) theo `docs/curriculum/chuong-trinh-toan-7.md`: đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.223` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 8/9/11 (`M7-02→M7-03`, `M7-03→M7-06`, `M7-08→M7-14`, `M7-09→M7-35`, `M7-11→M7-28`, `M7-12→M7-30`).
- Cập nhật chương trình **Toán lớp 8** đầy đủ **39 bài / 10 chương** (Tập 1–2) theo `docs/curriculum/chuong-trinh-toan-8.md`: đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.314` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 9/11 (`M8-06→M8-25`, `M8-07→M8-28`, `M8-10→M8-15`, `M8-12→M8-35`).
- Cập nhật chương trình **Toán lớp 9** đầy đủ **32 bài / 10 chương** (Tập 1–2) theo `docs/curriculum/chuong-trinh-toan-9.md`: đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.102` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 10 (`M9-03→M9-06`, `M9-06→M9-18`, `M9-07→M9-19`, `M9-09→M9-11`, `M9-12→M9-26`), tổng số bài Toán lên **`247`** trong `subjects.ts` và `properties.test.ts`. Đã pass `npm test` (8/8 file, 55/55 tests) & `npm run build` (`tsc && vite build`).
- Thiết kế lại giao diện học bài **`LessonModal.tsx`** theo bố cục 2 cột tối giản trải đều toàn màn hình (chưa commit): thanh trên mảnh + thanh tiến độ tăng dần theo từng phần hoàn thành; sidebar trái 5 bước (`1. Khởi động` → `5. Ghi nhớ`) với ô active trượt mượt `220ms ease-out` và mở khóa tuần tự; **tên bài học `Bài X: ...` ghim cố định nổi bật màu `#114b36`** ở đầu vùng nội dung (`40px` desktop / `28px` mobile, không di chuyển/cuộn khi đổi bước, có hiệu ứng xuất hiện 1 lần `260ms ease-out` kèm vạch gạch chân `scaleX` `300ms ease-out`), câu hỏi khởi động `24px`, phân cấp thụt đầu dòng rõ giữa tiêu đề mục và nội dung bên dưới; mỗi màn chỉ 1 nút chính `#114b36`, nút `Gửi` mờ khi chưa nhập và hiện lại câu trả lời đã gửi, nội dung mới fade + slide `8px` (`240ms ease-out`, tôn trọng `prefers-reduced-motion`). Đã pass `npm test` (8/8 file, 55/55 tests) & `npm run build`.
- Thiết kế lại giao diện trang **Toán 9** toàn chiều ngang `1600px` (`7e1ae1a`, `ef59081`): 3 ô chức năng lớn (Hình học 3D, Ôn tập, Bộ sách đang học đổi trực tiếp không mở modal), ô Tiếp tục học, danh sách đủ bài 1→12 nổi bật bài đang học, cột phụ 30% (tìm kiếm + phân bố chủ đề thật + minh họa parabol SVG). Đã kiểm tra không tràn ngang ở `1920px`, `1366px`, `390px` và pass build/test.
- Cập nhật chương trình **Toán lớp 6** đầy đủ **43 bài / 9 chương** (Tập 1–2) theo `docs/curriculum/chuong-trinh-toan-6.md` (`951aff4`): đủ `hook`, `concept`, `theory` (ví dụ từng bước + Cần nhớ), `practice`, `game_config`, `quiz`, đồng bộ `1.529` chuỗi dịch EN trong `math.en.json`, cập nhật tiên quyết lớp 7 (`M7-01→M6-23`, `M7-02→M6-06`, `M7-06→M6-37`, `M7-12→M6-43`), tổng số bài Toán lên `175` trong `subjects.ts` và `properties.test.ts`.
- Đồng bộ câu hỏi thật IC3 GS6 Lv2 (khối 7, 261 câu đã làm sạch -> `data-sources/ic3/Tong_hop_Full_cau_hoi_khoi_7_V3_CLEANED.xlsx`) & Lv3 (khối 8, từ `data-sources/ic3/Ôn tập tổng hợp khối 8_VI.xlsx`) theo PPCT PDF trong `docs/curriculum/`.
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
- `docs/curriculum/chuong-trinh-tin-hoc-6.md` (untracked): tài liệu nguồn chương trình Tin học lớp 6 (KNTT 2026–2027).
- `docs/curriculum/chuong-trinh-toan-6.md` (untracked): tài liệu nguồn chương trình Toán lớp 6 (KNTT 2026–2027).
- `docs/curriculum/chuong-trinh-toan-7.md` (untracked): tài liệu nguồn chương trình Toán lớp 7 (KNTT 2026–2027).
- `docs/curriculum/chuong-trinh-toan-8.md` (untracked): tài liệu nguồn chương trình Toán lớp 8 (KNTT 2026–2027).
- `docs/curriculum/chuong-trinh-toan-9.md` (untracked): tài liệu nguồn chương trình Toán lớp 9 (KNTT 2026–2027).
- 3 file ảnh mockup đã dời vào `docs/design/`: `trang chủ chọn môn.jpg`, `trang môn học.jpg`, `trang vào bài học chặng.jpg`.

## Lỗi còn lại / cần lưu ý
- `src/data/informatics.curriculum.json` vừa static import ở `App.tsx` vừa dynamic import ở `subjects.ts` (Vite cảnh báo không tách chunk riêng).
- `src/components/ClassroomView.tsx` đã rất dài (~1.875 dòng), khó bảo trì.
- Chấm điểm IC3 Exam Prep (theo spec) dự kiến làm phía client MVP; chưa có Edge Function/RPC chống xem đáp án qua DevTools.
- Độ bao phủ kiểm thử của `supabaseBackend.ts`, `classroomService.ts`, `ClassroomView.tsx`, `AdminDashboard.tsx`: CHƯA RÕ (hiện chưa có unit/integration test).
- `docs/archive/PLAN.md` đã cũ (dừng ở `U-034`, chưa phản ánh Supabase/EasyStudys/Classroom).

## Cách đã thử nhưng thất bại
- Chạy `npm run dev -- --port 5173 --host 127.0.0.1` trên npm/Windows: bị nuốt cờ `--port` khiến Vite serve sai/404; khắc phục bằng `npx vite --port 5173 --host 127.0.0.1`.
- Dùng `&&` hoặc cú pháp bash trong PowerShell 5.1: lỗi cú pháp; dùng `; if ($?) { ... }`.
- Tạo 1 file `build_ic3_gs6_lv2` ban đầu đặt sai dòng header Excel (row 6 thay vì row 11) → đã sửa phát hiện động dòng `STT`.

## Bước tiếp theo đề xuất
1. **Kiểm tra & commit** đợt tổ chức lại thư mục gốc + cập nhật chương trình Tin học 6 / Toán 6–9 (và quyết định giữ/revert `ClassroomView.tsx` nếu có chỉnh sửa tiếp theo).
2. Duyệt `docs/superpowers/specs/2026-12-21-ic3-exam-prep-design.md`, sau đó triển khai migration `20261221_ic3_exam_prep.sql` + `packages/domain/ic3Exam.ts` + unit test.
3. Chạy `npm run build` kiểm tra TypeScript/Vite sau các commit mới nhất.
4. Viết test cơ bản cho `classroomService` / `supabaseBackend` (hoặc kiểm thử tay end-to-end luồng GV–HS–Admin).
