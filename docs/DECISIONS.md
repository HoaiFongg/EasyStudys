# DECISIONS.md — Sổ quyết định kỹ thuật & sản phẩm

Mỗi quyết định ghi ngắn gọn: **chốt gì** — **vì sao**.

1. **Tên thương hiệu `EasyStudys`** (`90c616a`, `package.json`) — Đổi từ `EasyTin` → `EasyLearn` → `EasyStudys` để đồng nhất nhận diện nền tảng đa môn; giữ khóa `localStorage` cũ ở helper legacy nếu còn tương thích.
2. **Tái sử dụng `grade: 3..8` cho IC3 Spark & GS6** (`packages/domain/subjects.ts`) — Ánh xạ `3..5` = IC3 Spark Lv 1–3, `6..8` = IC3 GS6 Lv 1–3 để dùng chung `LeitnerManager`, lock gate và cấu trúc dữ liệu không phá schema.
3. **Không lọc bỏ node thiếu `textbook_mapping`** (`packages/domain/curriculumFilter.ts`) — Tránh ẩn mất toàn bộ bài học quốc tế (IC3) khi bộ lọc SGK mặc định là `kntt`.
4. **Chỉ chọn môn ở Trang chủ (`HomeHub`)** (`Header.tsx`, `WorldMap.tsx`) — Bỏ thanh chuyển môn trên Header/WorldMap để giao diện học gọn gàng và rõ luồng.
5. **Ràng buộc mở khóa theo Bài 1 của lớp** (`curriculumFilter.ts`) — Cho phép học sinh vào mọi lớp/cấp, nhưng bắt buộc xong Bài 1 của lớp đang chọn để mở bài sau; tài khoản `admin` có `bypassLock = true`.
6. **Chuyển từ `localStorage` thuần sang Supabase PostgreSQL + Auth + RLS** (`90c616a`, `ed300ba`, `supabase/migrations/`) — Cần đồng bộ dữ liệu thật giữa học sinh, giáo viên và admin; xóa tài khoản legacy localStorage khi Supabase Auth bật để tránh xung đột/lỗ hổng.
7. **Đăng nhập bằng username hoặc email, username-only khi đăng ký** (`7a0819b`, `fe42c78`) — Dễ dùng cho học sinh chưa có email; cho phép liên kết email tùy chọn trong hồ sơ.
8. **Fallback public Supabase URL & publishable key trong `src/lib/supabase.ts`** (`fb2ec2d`) — Tránh lỗi build trên Vercel nếu thiếu biến môi trường; chỉ dùng publishable/anon key công khai, không đưa secret/service role key vào client.
9. **3 vai trò `student` | `teacher` | `admin`** (`types.ts`, `b6eebe1`, `84ed4b1`) — Chỉ `teacher`/`admin` được tạo/giải tán lớp học; ẩn chọn lớp/khối khi đăng ký tài khoản `teacher`.
10. **Làm sạch đề IC3 GS6 Lv2 (khối 7) theo PPCT & nội dung đáp án** (`Tong_hop_Full_cau_hoi_khoi_7_V3_CLEANED.xlsx`) — Xóa 5 câu trùng đề trùng đáp án, giữ 2 cặp trùng đề khác đáp án, sửa `ob7JEZFcSA` sang `Đúng/Sai`, phân loại lại 60 câu từ Chủ đề 1 sang Chủ đề 2–7.
11. **Tách riêng module & bảng Supabase cho IC3 Exam Prep (ĐANG CHỜ DUYỆT)** (`docs/superpowers/specs/2026-12-21-ic3-exam-prep-design.md`) — Dùng 3 bảng (`ic3_exams`, `ic3_exam_sessions`, `ic3_exam_attempts`) + Storage bucket `ic3-exam-media` + thư mục `src/components/ic3-exam/` để không phình thêm `ClassroomView.tsx` (~1.875 dòng) và tái sử dụng 1 đề cho nhiều lớp/phiên thi.
12. **2 chế độ Ôn luyện / Thi thử IC3 Exam Prep (ĐANG CHỜ DUYỆT)** (spec 2026-12-21) — Ôn luyện bắt sửa câu sai mới qua câu và câu sai lần đầu = 0 điểm; Thi thử có giới hạn câu & thời gian, lưu nháp `localStorage` chống mất bài khi reload, lưu `questions_snapshot` khi nộp.
13. **Routing đa trang bằng `window.history.pushState`** (`src/App.tsx`) — Tách rõ URL `/`, `/mon-hoc`, `/mon-hoc/toan/hinh-hoc-3d`, `/lop-hoc`, `/gioi-thieu`, `/dang-nhap`, `/dang-ky`, `/admin` mà không thêm dependency router.
14. **Đồng nhất font, bỏ mascot, bỏ đối chiếu SGK & chữ "chặng", bắt sửa câu trắc nghiệm sai** (`9396ae6`, `a6b7e91`) — Tối giản giao diện học tập nghiêm túc và nâng hiệu quả phản hồi sư phạm.
15. **Bảo mật thông tin tài liệu** — Không lưu mật khẩu mặc định, API key bí mật hay thông tin đăng nhập admin trong `AGENTS.md`, `docs/PROGRESS.md`, `docs/DECISIONS.md`.
