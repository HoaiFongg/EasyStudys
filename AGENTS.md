# AGENTS.md — EasyStudys

## 1. Mục tiêu dự án
Nền tảng học tập đa môn song ngữ VI/EN cho học sinh Việt Nam (từ trước mang tên `EasyTin` → `EasyLearn` → hiện tại **`EasyStudys`**):
- **Tin học (GDPT 2018):** Lớp 3–12 (137 bài).
- **Toán học (GDPT 2018):** Lớp 1–12 (247 bài — riêng lớp 6 gồm 43 bài, lớp 7 gồm 37 bài, lớp 8 gồm 39 bài, lớp 9 gồm 32 bài theo KNTT 2026–2027) + Xưởng Hình học không gian 3D.
- **Tin học Quốc tế (IC3):** Cấp 1 `IC3 Spark` Lv 1–3 & Cấp 2 `IC3 GS6` Lv 1–3 (44 bài, Grade 3–8).
- **Lớp học & Quản trị:** Vai trò `student` / `teacher` / `admin`, lớp học kiểu Google Classroom, giao bài, theo dõi tiến độ, Admin Dashboard.

## 2. Công nghệ chính
- Frontend: React 18, TypeScript 5.6, Vite 5.4, Tailwind CSS 3.4, `lucide-react`, KaTeX (`katex`).
- Backend & Auth: Supabase (`@supabase/supabase-js` v2 — Postgres, Auth, Realtime Presence, RLS).
- Testing: Vitest 2.1, `fast-check` (property-based tests).
- Deploy: Vercel (`vercel.json`).

## 3. Bản đồ thư mục
- `src/App.tsx`: Routing đa trang (`/`, `/mon-hoc`, `/mon-hoc/toan/hinh-hoc-3d`, `/lop-hoc`, `/gioi-thieu`, `/dang-nhap`, `/dang-ky`, `/admin`), lazy-load các view & curriculum EN.
- `src/components/`:
  - `HomeHub.tsx`: Trang chủ chọn môn (3 cột Tin học / Toán / IC3) & card shuffle.
  - `WorldMap.tsx`: Lộ trình học theo cấp/lớp/chủ đề, tìm kiếm, chế độ list/grid.
  - `LessonModal.tsx`, `LeitnerReviewModal.tsx`: Học bài, trắc nghiệm (bắt sửa câu sai), ôn tập Leitner 4 hộp.
  - `Geometry3DLab.tsx`: Xưởng hình học không gian 3D (xoay, trải/gấp nét khuất).
  - `ClassroomView.tsx` (~1.875 dòng): Lớp học, link mời + duyệt thành viên, giao bài, theo dõi tiến độ, tạo đề.
  - `AdminDashboard.tsx` (~735 dòng): Thống kê, quản lý user/role/trạng thái, audit log (`/admin`).
  - `AuthModal.tsx`, `UserProfileModal.tsx`, `SettingsModal.tsx`, `Header.tsx`, `AboutPage.tsx`, `MathText.tsx`, `VisualExampleCard.tsx`, `ui.tsx`.
- `src/games/`: 10 game tương tác (`BlockMaze`, `BossQuiz`, `BranchStory`, `BugHunt`, `LogicPuzzle`, `MatchMemory`, `MathOrder`, `MathSolve`, `SortDrag`, `TypeRun`).
- `src/data/`: `*.curriculum.json` và `*.en.json` cho `informatics`, `math`, `intl-informatics`.
- `src/lib/`: `supabase.ts` (khởi tạo Supabase client), `presence.ts` (Realtime online/offline + heartbeat).
- `src/services/`: `supabaseBackend.ts` (Auth/Admin/Presence/Audit), `classroomService.ts` (CRUD lớp học, thành viên, bài tập, nộp bài).
- `packages/domain/`:
  - `types.ts`: Kiểu dữ liệu cốt lõi (`SubjectId`, `Grade`, `AccountRole`, `CurriculumNode`, `UserAccount`).
  - `subjects.ts`: `SUBJECT_CATALOG`, lazy loader curriculum & từ điển EN, `formatGradeOrLevelLabel`.
  - `curriculumFilter.ts`: Lọc/nhóm chủ đề, mở khóa bài 1 theo lớp & `bypassLock` cho admin.
  - `account.ts`: Legacy localStorage account helper (có `DEFAULT_ADMIN_CREDENTIALS` — không ghi mật khẩu vào tài liệu).
  - `geometry3d.ts`, `geometryFormulas.ts`, `gameEngine.ts`, `mastery.ts`, `streak.ts`, `preferences.ts`, `storage.ts`, `i18n.ts`, `theme.ts`.
- `supabase/migrations/`: 5 file SQL migration (auth username-first, classrooms & assignments, member progress, presence & classmates, teacher role & permissions).
- `docs/superpowers/specs/` & `docs/superpowers/plans/`: Tài liệu đặc tả & kế hoạch.

## 4. Lệnh chạy & kiểm thử
- Dev server: `npm run dev` (hoặc `npx vite --port 5173 --host 127.0.0.1` — lưu ý `npm run dev -- --port 5173` có thể bị npm nuốt flag trên Windows).
- Test: `npm test` (`vitest run`).
- Build: `npm run build` (`tsc && vite build`).
- Preview build: `npm run preview`.
- Shell trên máy: Windows PowerShell 5.1 (dùng `; if ($?) { ... }`, không dùng `&&`).

## 5. Quy ước & kiến trúc
- Giữ logic nghiệp vụ thuần (scoring, filter, lock, Leitner, geometry) trong `packages/domain/` để test bằng Vitest.
- Giao diện hỗ trợ Dark/Light mode qua biến CSS (`--bg-surface`, `--text-primary`, `--accent`, `--border-subtle`) và song ngữ VI/EN qua `useI18n()`.
- Màu chủ đạo theo môn: Tin học `#10b981`, Toán `#6366f1`, Tin học Quốc tế IC3 `#0ea5e9`.
- `filterAndGroupNodes` không được lọc bỏ bài không có `textbook_mapping` (ví dụ IC3) khi chọn SGK.
- Giữ nguyên tài liệu đặc tả IC3 Exam Prep tại `docs/superpowers/specs/2026-12-21-ic3-exam-prep-design.md` trước khi code chức năng mới.

## 6. Những điều cấm
- **Không** ghi mật khẩu, token, service role key hoặc API key bí mật vào git/docs/markdown.
- **Không** làm phình thêm `src/components/ClassroomView.tsx` (đã ~1.875 dòng); tính năng mới (như IC3 Exam Prep) phải tách module riêng.
- **Không** nhồi 6 dạng câu hỏi IC3 vào `classroom_assignments.questions`.
- **Không** trộn dữ liệu legacy `localStorage` account khi Supabase Auth đang hoạt động (`ed300ba`).
- **Không** chạy `rm -rf` hay giả định cờ POSIX trong PowerShell 5.1.
- **Không** bịa dữ liệu câu hỏi/PPCT ngoài file nguồn người dùng cung cấp (`Tong_hop_Full_cau_hoi_khoi_7_V3_CLEANED.xlsx`, `Ôn tập tổng hợp khối 8_VI.xlsx`, các PDF PPCT).
- **Không** tự ý sửa mã nguồn nếu chưa xác nhận xong spec đang chờ duyệt hoặc chưa đọc file thực tế.
