# Thiết kế: Chức năng Ôn luyện Đề thi Môn Tin học Quốc tế (IC3)

**Ngày:** 2026-12-21  
**Trạng thái:** Bản nháp chờ duyệt  
**Phạm vi:** Tính năng cấp dự án (Project) trong Easytin (`d:\Project\Easytin`)

---

## 1. Mục tiêu & Lý do (Intent & Why)

Giáo viên dạy Tin học Quốc tế (IC3 Spark / IC3 GS6) cần công cụ đưa **đề thi thật của riêng mình** lên Easytin với đầy đủ **6 dạng câu hỏi tương tác chuẩn thi Certiport IC3**, cho học sinh làm theo 2 chế độ:
- **Ôn luyện (Practice):** phản hồi đúng/sai ngay lập tức bằng màu xanh lá / đỏ; học sinh **bắt buộc sửa lại cho đúng** mới được chuyển sang câu tiếp theo, và **câu trả lời sai ở lần đầu không được tính điểm**.
- **Thi thử (Mock Exam):** giáo viên chủ động **mở phiên thi** từ một đề có sẵn, tùy chọn **số câu hỏi** và **thời gian làm bài**; học sinh làm hết giờ hoặc tự nộp bài.

Cả 2 chế độ đều **hiển thị điểm cho học sinh** ngay khi hoàn thành và **gửi điểm về cho giáo viên** để theo dõi.

## 2. Mục tiêu, Ngoài phạm vi & Anti-goals

### Mục tiêu (Goals)
- Giáo viên (`role = 'teacher'` hoặc `'admin'`) tạo, sửa, xóa và quản lý đề thi IC3 trực tiếp trên web, hỗ trợ đủ 6 dạng câu hỏi tương tác (kể cả tải ảnh lên và kéo khoanh vùng đáp án đúng trên ảnh).
- Hỗ trợ đúng **2 chế độ làm bài**: Ôn luyện (sửa sai bắt buộc, câu sai lần đầu = 0 điểm) và Thi thử (giáo viên mở phiên thi, chọn số câu + thời gian làm bài).
- Tự động chấm điểm cả 6 dạng câu hỏi, hiển thị điểm cho học sinh và gửi kết quả về giáo viên theo lớp học.
- Schema câu hỏi (TypeScript + JSONB) sạch sẽ, có phiên bản/trường mở rộng rõ ràng để sau này gắn thêm **import Excel** mà không phải thiết kế lại.

### Ngoài phạm vi giai đoạn này (Non-goals)
- **Nhập đề từ file Excel** (`.xlsx`) — sẽ chốt format và làm ở giai đoạn sau.
- Áp dụng cho môn Toán hoặc Tin học phổ thông GDPT 2018 (tập trung môn `intl-informatics`, dù kiến trúc bảng vẫn dễ tái sử dụng sau này).
- Chống gian lận nâng cao (khóa toàn màn hình, quay webcam, phát hiện đổi tab).
- Tự luận chấm tay bởi giáo viên (cả 6 dạng đều tự động chấm).

### Anti-goals (Tránh tuyệt đối)
- Không làm phình thêm [ClassroomView.tsx](file:///d:/Project/Easytin/src/components/ClassroomView.tsx) (hiện đã ~1.881 dòng).
- Không trộn lẫn dữ liệu đề thi IC3 vào `classroom_assignments.questions` (vốn chỉ có cấu trúc trắc nghiệm 1 đáp án đơn giản).
- Không cho phép học sinh lấy điểm ở chế độ Ôn luyện bằng cách sửa lại sau khi đã chọn sai lần đầu.

## 3. Các phương án kiến trúc (Approaches)

| Phương án | Mô tả | Đánh đổi | Quyết định |
| :--- | :--- | :--- | :--- |
| **Phương án 1: Module & bảng Supabase riêng** | Tạo 3 bảng `ic3_exams`, `ic3_exam_sessions`, `ic3_exam_attempts` + Storage bucket `ic3-exam-media` + bộ component `src/components/ic3-exam/`. | Cần thêm 1 migration SQL và 1 Storage bucket mới. Đổi lại: **1 đề tái sử dụng cho nhiều lớp**, vừa mở Ôn luyện vừa mở nhiều đợt Thi thử với số câu & thời gian khác nhau, code tách bạch dễ bảo trì, dễ thêm Excel import sau này. | **ĐÃ CHỌN** (Phương án tốt nhất theo yêu cầu) |
| **Phương án 2: Mở rộng `classroom_assignments`** | Thêm cột chế độ, số câu, thời gian và nhồi 6 dạng câu hỏi vào JSON `questions` hiện có trong `ClassroomView.tsx`. | Tái sử dụng bảng cũ nhưng 1 đề bị khóa chặt vào 1 lớp, khó tái sử dụng và làm file `ClassroomView.tsx` quá lớn, khó bảo trì. | Loại |
| **Phương án 3: Chỉ lưu phía Client (LocalStorage)** | Không sửa Supabase. | Không thể để giáo viên mở đề từ xa hoặc gửi điểm học sinh về giáo viên. | Loại |

## 4. Ràng buộc kỹ thuật hiện có (Constraints)

- Frontend: React 18 + TypeScript + Vite + Tailwind CSS + `lucide-react`.
- Backend: Supabase Auth/Postgres/RLS. Phân quyền giáo viên dựa trên `public.profiles.role IN ('teacher', 'admin')` và helper `private.is_classroom_teacher(p_classroom_id)` / `private.is_approved_classroom_member(p_classroom_id)`.
- Hiện tại dự án **chưa có Supabase Storage bucket** — migration mới cần tạo bucket `ic3-exam-media`.
- Giao diện cần tương thích cả chế độ sáng/tối (sử dụng biến CSS `--bg-surface`, `--text-primary`, `--border-strong`, v.v. như các component hiện có) và hỗ trợ tiếng Việt (ưu tiên) / song ngữ `useI18n()`.

## 5. Thiết kế chi tiết (Design)

### 5.1. Cấu trúc dữ liệu 6 dạng câu hỏi (`packages/domain/ic3Exam.ts`)

Mỗi câu hỏi có chung phần đầu (`IC3QuestionBase`):
```ts
interface IC3QuestionBase {
  id: string;
  prompt: string;          // Nội dung câu hỏi (có thể xuống dòng)
  imageUrl?: string;       // Ảnh minh họa đề bài (tùy chọn)
  explanation?: string;    // Giải thích đáp án (tùy chọn, hiện khi ôn luyện/xem lại)
  points?: number;         // Mặc định 1 điểm/câu (builder quyết định chuẩn hóa thang 10)
}
```

6 dạng câu hỏi cụ thể (`IC3ExamQuestion` — discriminated union theo `type`):

1. **`choice` — Lựa chọn (1 hoặc nhiều đáp án)**
   - `options: { id: string; text: string; imageUrl?: string }[]`
   - `correctOptionIds: string[]` (tối thiểu 1 phần tử)
   - **Quy tắc hiển thị tự động:**
     - Nếu `correctOptionIds.length === 1` → **hình tròn (radio)**, chọn 1 đáp án.
     - Nếu `correctOptionIds.length > 1` → **hình vuông (checkbox)**, chọn nhiều đáp án.
   - Chấm đúng: tập `selectedOptionIds` trùng khớp hoàn toàn với `correctOptionIds`.

2. **`drag-drop-text` — Kéo thả đáp án (chữ)**
   - `items: { id: string; text: string }[]` (ngân hàng thẻ kéo, có thể có thẻ nhiễu)
   - `targets: { id: string; label: string; correctItemId: string }[]` (các ô đích cần điền)
   - Hỗ trợ cả **kéo thả chuột/cảm ứng** và **bấm chọn thẻ rồi bấm ô đích** (tăng độ mượt trên màn hình cảm ứng / laptop trackpad).
   - Chấm đúng: mọi ô đích đều được ghép đúng `correctItemId`.

3. **`dropdown` — Chọn đáp án từ danh sách thả xuống**
   - `rows: { id: string; prompt: string; options: string[]; correctOptionIndex: number }[]`
   - Có thể gồm 1 hoặc nhiều dòng thả xuống trong cùng 1 câu (giống dạng câu ghép IC3).
   - Chấm đúng: mọi dòng chọn đúng `correctOptionIndex`.

4. **`true-false` — Chọn Đúng / Sai**
   - `statements: { id: string; text: string; isTrue: boolean }[]`
   - Hỗ trợ 1 nhận định Đúng/Sai hoặc bảng nhiều nhận định (kiểu Yes/No – True/False đặc trưng của IC3 GS6).
   - Chấm đúng: mọi nhận định chọn đúng `isTrue`.

5. **`drag-drop-image` — Kéo thả hình ảnh**
   - `items: { id: string; imageUrl: string; label?: string }[]` (các thẻ ảnh kéo, có thể có ảnh nhiễu)
   - `targets: { id: string; label: string; correctItemId: string }[]` (các ô đích)
   - Hỗ trợ kéo thả và bấm-chọn-rồi-bấm-đích.
   - Chấm đúng: mọi ô đích đều đặt đúng `correctItemId`.

6. **`image-hotspot` — Chọn vùng đúng trên hình ảnh**
   - `hotspotImageUrl: string` (ảnh nền bắt buộc)
   - `regions: { id: string; x: number; y: number; width: number; height: number; isCorrect: boolean }[]`
     - Tọa độ chuẩn hóa theo **phần trăm `0..100`** (`x`, `y` là góc trên-trái, `width`, `height` là kích thước) để hiển thị chính xác trên mọi kích thước màn hình.
   - `selectionMode: 'single' | 'multiple'` (mặc định `'single'` khi chỉ 1 vùng `isCorrect`, `'multiple'` khi nhiều vùng đúng).
   - Khi làm bài: học sinh click trực tiếp lên ảnh; kiểm tra điểm click `(px%, py%)` nằm trong vùng nào hoặc cho phép click thẳng vào overlay vùng (trong thiết kế **không lộ viền vùng đáp án đúng** trước khi kiểm tra; chỉ hiện điểm đánh dấu/vùng đã click, sau khi kiểm tra mới tô xanh/đỏ).
   - Chấm đúng: click trúng vùng đúng (hoặc với nhiều vùng đúng: chọn đủ & đúng các vùng `isCorrect`).

### 5.2. Cơ sở dữ liệu Supabase (`supabase/migrations/20261221_ic3_exam_prep.sql`)

1. **`public.ic3_exams`** (kho đề thi tái sử dụng của giáo viên)
   - `id uuid primary key default gen_random_uuid()`
   - `teacher_id uuid not null references public.profiles(id) on delete cascade`
   - `title text not null`
   - `description text`
   - `ic3_level text not null default 'gs6-lv2'` (gợi ý: `spark-lv1..3`, `gs6-lv1..3`)
   - `questions jsonb not null default '[]'::jsonb` (mảng `IC3ExamQuestion`)
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`

2. **`public.ic3_exam_sessions`** (nguồn chân lý duy nhất để mở **Ôn luyện** hoặc **Thi thử** cho 1 lớp)
   - `id uuid primary key default gen_random_uuid()`
   - `exam_id uuid not null references public.ic3_exams(id) on delete cascade`
   - `classroom_id uuid not null references public.classrooms(id) on delete cascade`
   - `created_by uuid not null references public.profiles(id) on delete cascade`
   - `title text not null`
   - `mode text not null check (mode in ('practice', 'mock'))`
   - `question_count integer not null check (question_count > 0)` (số câu lấy từ đề; khi bắt đầu làm sẽ tự giới hạn `min(question_count, exam.questions.length)` nếu đề bị chỉnh giảm câu)
   - `time_limit_minutes integer check (time_limit_minutes is null or time_limit_minutes > 0)` (bắt buộc > 0 khi `mode = 'mock'`)
   - `max_attempts integer check (max_attempts is null or max_attempts > 0)` (mặc định `null` = không giới hạn cho `practice`; mặc định `1` cho `mock`, giáo viên có thể đổi thành nhiều lần hoặc không giới hạn)
   - `shuffle_questions boolean not null default true`
   - `is_open boolean not null default true` (giáo viên có thể mở/đóng phiên thi bất kỳ lúc nào)
   - `created_at timestamptz not null default now()`

3. **`public.ic3_exam_attempts`** (kết quả làm bài của học sinh, gửi về cho giáo viên)
   - `id uuid primary key default gen_random_uuid()`
   - `session_id uuid not null references public.ic3_exam_sessions(id) on delete cascade`
   - `exam_id uuid references public.ic3_exams(id) on delete set null`
   - `classroom_id uuid not null references public.classrooms(id) on delete cascade`
   - `student_id uuid not null references public.profiles(id) on delete cascade`
   - `mode text not null check (mode in ('practice', 'mock'))`
   - `question_ids jsonb not null default '[]'::jsonb` (thứ tự các câu học sinh được giao trong lượt này)
   - `questions_snapshot jsonb not null default '[]'::jsonb` (bản chụp đề tại thời điểm nộp bài — đảm bảo xem lại kết quả và điểm cũ không bao giờ lỗi khi giáo viên sửa/xóa đề hoặc đóng phiên)
   - `answers jsonb not null default '{}'::jsonb` (đáp án cuối cùng theo `questionId`)
   - `first_try_correct jsonb not null default '{}'::jsonb` (`Record<string, boolean>` — dùng cho chế độ Ôn luyện để ghi nhận câu nào đúng ngay lần đầu)
   - `correct_count integer not null default 0`
   - `total_questions integer not null default 0`
   - `score_percent numeric(5,2) not null default 0` (0..100)
   - `score_10 numeric(4,2) not null default 0` (0..10, làm tròn 2 chữ số)
   - `duration_seconds integer not null default 0`
   - `submitted_at timestamptz not null default now()`

4. **Storage bucket: `ic3-exam-media`**
   - Public read (để học sinh xem ảnh câu hỏi nhanh qua URL public).
   - Authenticated write chỉ cho tài khoản có `role IN ('teacher', 'admin')` (giới hạn file ảnh PNG/JPEG/WEBP/GIF).
   - Tổ chức đường dẫn: `${teacherId}/${examId || 'draft'}/${timestamp}-${random}.${ext}`.

5. **RLS (Row Level Security)**
   - `ic3_exams`:
     - Giáo viên/Admin quản lý đề do chính mình tạo (`teacher_id = auth.uid()`).
     - Học sinh đã được duyệt (`approved`) trong lớp có phiên thi mở (`ic3_exam_sessions.is_open = true`) được quyền `SELECT` đề đó. (Các lượt đã làm vẫn xem lại được qua `ic3_exam_attempts.questions_snapshot` ngay cả khi phiên thi đã đóng.)
   - `ic3_exam_sessions`:
     - Giáo viên của lớp (`private.is_classroom_teacher(classroom_id)`) được full CRUD.
     - Học sinh `approved` của lớp được `SELECT` các phiên của lớp đó.
   - `ic3_exam_attempts`:
     - Học sinh `approved` của lớp được `INSERT` kết quả của chính mình (`student_id = auth.uid()`, vẫn cho nộp nếu học sinh đã bắt đầu trước khi giáo viên đóng `is_open`) và `SELECT` lịch sử làm bài của chính mình.
     - Giáo viên của lớp (`private.is_classroom_teacher(classroom_id)`) được `SELECT` toàn bộ kết quả của học sinh trong lớp.

> **Lưu ý về chấm điểm & bảo mật (quyết định của em):** Ở giai đoạn MVP này, việc chấm điểm và tạo `first_try_correct` được thực hiện bằng pure function TypeScript (`packages/domain/ic3Exam.ts`) dùng chung cho UI và unit test, sau đó lưu lên `ic3_exam_attempts`. Với `ic3_exams` hiện học sinh cần tải câu hỏi để làm tương tác; giai đoạn sau nếu cần chống xem đáp án qua DevTools có thể chuyển bước chấm sang Edge Function / Postgres RPC.

### 5.3. Luồng nghiệp vụ 2 chế độ làm bài

#### Chế độ 1: Ôn luyện (`practice`)
1. Học sinh chọn phiên **Ôn luyện** đang mở của lớp.
2. Làm từng câu một theo thứ tự (có thanh tiến độ câu `1/N`).
3. Học sinh chọn/kéo đáp án rồi bấm **"Kiểm tra"**:
   - **Nếu đúng:** tô **xanh lá** (đáp án đúng + thông báo + giải thích nếu có). Nếu đây là lần kiểm tra đầu tiên của câu này, ghi `first_try_correct[qId] = true`. Nút **"Câu tiếp theo"** (hoặc **"Xem kết quả"** ở câu cuối) được bật.
   - **Nếu sai:** tô **đỏ** (báo sai và làm nổi rõ phần sai/cần sửa). Ghi `first_try_correct[qId] = false`. **KHÔNG** cho qua câu tiếp theo — học sinh bắt buộc chỉnh sửa lại đáp án rồi bấm **"Kiểm tra lại"** cho đến khi đúng hoàn toàn mới mở nút **"Câu tiếp theo"**.
   - Với các câu đã sai lần đầu (`first_try_correct[qId] === false`), khi học sinh sửa đúng để qua câu, câu đó vẫn **không được tính điểm** (`0` điểm).
4. Hoàn thành câu cuối: tính điểm dựa trên `first_try_correct`, tự động lưu vào `ic3_exam_attempts` (gửi về giáo viên), hiển thị màn hình kết quả gồm: **Điểm /10**, **Tỷ lệ %**, **Số câu đúng ngay lần đầu / Tổng số câu**, **Thời gian làm bài**, và nút làm lại / quay về danh sách.

#### Chế độ 2: Thi thử (`mock`)
1. Giáo viên vào mục **Ôn luyện đề thi IC3** (hoặc tab trong Lớp học), chọn 1 đề và bấm **"Mở phiên Thi thử"**:
   - Chọn **Lớp học** áp dụng.
   - Nhập **Tiêu đề phiên thi** (VD: *"Thi thử IC3 GS6 Lv2 - Đợt 1"*).
   - Chọn **Số lượng câu hỏi** (`1` đến tổng số câu trong đề — mặc định trộn ngẫu nhiên).
   - Chọn **Thời gian làm bài** (phút, VD: 15, 30, 45, 50 phút hoặc tự nhập).
   - Chọn **Số lượt thi tối đa** (mặc định `1` lần; có thể chọn nhiều lần hoặc không giới hạn).
   - Bật/tắt **Mở ngay**.
2. Học sinh thấy phiên thi thử đang mở, bấm **"Bắt đầu thi"**:
   - Đồng hồ đếm ngược hiển thị cố định phía trên.
   - Trạng thái làm bài (danh sách câu đã chọn, đáp án đang làm, mốc thời gian kết thúc) được tự động lưu nháp trên `localStorage` theo `(sessionId, studentId)` để nếu học sinh lỡ tải lại trang vẫn làm tiếp bình thường mà không mất bài hay reset đồng hồ.
   - Học sinh tự do chuyển qua lại giữa các câu, có bảng số câu (đã làm / chưa làm / đánh dấu xem lại).
   - **Không** hiện xanh/đỏ ngay khi chọn đáp án.
   - Khi học sinh bấm **"Nộp bài"** hoặc **hết giờ** (tự động nộp): hệ thống chấm điểm cả 6 dạng câu hỏi, lưu vào `ic3_exam_attempts` (gửi về giáo viên, kèm `questions_snapshot`), xóa bản nháp `localStorage`, và hiển thị **Điểm /10**, **%**, **Số câu đúng / Tổng số câu**, cùng phần xem lại chi tiết từng câu (đáp án học sinh vs đáp án đúng tô xanh/đỏ).

### 5.4. Trình soạn đề trực tiếp trên web (Teacher Exam Builder)

- Thông tin đề: Tiêu đề, cấp độ (`IC3 Spark Lv1–3`, `IC3 GS6 Lv1–3`), mô tả, chọn lớp mặc định (tùy chọn), bật/tắt cho ôn luyện.
- Danh sách câu hỏi bên trái (thêm / xóa / nhân bản / sắp xếp lên-xuống) + khung chỉnh sửa bên phải.
- Khi thêm câu hỏi mới, giáo viên chọn 1 trong 6 dạng:
  1. `Lựa chọn (1 hoặc nhiều)` — có ô tick đánh dấu đáp án đúng; tự động hiển thị huy hiệu báo cho giáo viên biết *"Tự định dạng: Hình tròn (1 đáp án đúng)"* hoặc *"Tự định dạng: Hình vuông (Nhiều đáp án đúng)"*.
  2. `Kéo thả đáp án` — thêm các thẻ đáp án (có thể thêm thẻ nhiễu) và các ô đích, chọn đáp án đúng cho từng ô.
  3. `Danh sách thả xuống` — thêm 1 hoặc nhiều dòng câu hỏi con, danh sách lựa chọn cho mỗi dòng và đáp án đúng.
  4. `Đúng / Sai` — thêm 1 hoặc nhiều nhận định và chọn Đúng / Sai.
  5. `Kéo thả hình ảnh` — tải ảnh lên cho từng thẻ (nút Upload -> Supabase Storage), tạo ô đích và ghép ảnh đúng.
  6. `Chọn vùng đúng trên hình ảnh` — tải ảnh nền lên; hiển thị ảnh ngay trong editor để giáo viên **nhấn giữ & kéo chuột vẽ hình chữ nhật (bounding box)** khoanh vùng đáp án đúng trực tiếp trên ảnh, hỗ trợ xóa/đánh dấu vùng đúng/vùng nhiễu và bật chế độ chọn 1 hay nhiều vùng.
- Có nút **"Xem trước câu hỏi"** (render bằng chính component làm bài của học sinh) để giáo viên kiểm tra ngay trải nghiệm thực tế trước khi lưu.

### 5.5. Điểm tích hợp vào UI hiện có

- **`WorldMap.tsx`:** Khi `selectedSubject === 'intl-informatics'`, hiển thị nút **"Ôn luyện đề thi IC3"** ngay trên thanh công cụ đầu trang (theo đúng pattern `onOpenGeometry3D` đang dùng cho môn Toán).
- **`App.tsx`:** Thêm view `ic3-exam` (route `/on-luyen-ic3`) render lazy component `IC3ExamPrepView`.
- **`ClassroomView.tsx`:** Chỉ thêm 1 nút liên kết nhỏ **"Ôn luyện / Thi thử IC3"** cho lớp có môn `intl-informatics` (không nhồi code logic vào `ClassroomView.tsx`).

### 5.6. Cấu trúc file mới dự kiến

- `supabase/migrations/20261221_ic3_exam_prep.sql` — 3 bảng, index, RLS, Storage bucket `ic3-exam-media` + policies.
- `packages/domain/ic3Exam.ts` — types cho 6 dạng câu hỏi, hàm chấm điểm `evaluateIC3Question()`, hàm tính điểm tổng cho cả `practice` & `mock`, hàm lấy mẫu/trộn câu hỏi `pickExamQuestions()`.
- `src/ic3Exam.test.ts` — unit test (Vitest) cho toàn bộ hàm chấm điểm 6 dạng câu hỏi và logic `practice` (sai lần đầu = 0 điểm) / `mock`.
- `src/services/ic3ExamService.ts` — CRUD Supabase cho `ic3_exams`, `ic3_exam_sessions`, `ic3_exam_attempts` và upload ảnh lên `ic3-exam-media`.
- `src/components/ic3-exam/IC3ExamPrepView.tsx` — màn hình chính (tab cho Học sinh: Ôn luyện / Thi thử / Lịch sử điểm; tab cho Giáo viên: Đề thi của tôi / Phiên thi đang mở / Bảng điểm).
- `src/components/ic3-exam/IC3ExamEditorModal.tsx` — trình soạn đề trực tiếp trên web (bao gồm công cụ kéo khoanh vùng hotspot).
- `src/components/ic3-exam/HotspotRegionEditor.tsx` — canvas tương tác để giáo viên tải ảnh và kéo vẽ/xóa các vùng chữ nhật theo `%`.
- `src/components/ic3-exam/IC3QuestionRenderer.tsx` — component hiển thị & tương tác cả 6 dạng câu hỏi (dùng chung cho Preview, Ôn luyện, Thi thử và Xem lại).
- `src/components/ic3-exam/IC3ExamRunner.tsx` — trình làm bài hoàn chỉnh cho cả chế độ Ôn luyện (khóa câu sai bắt buộc sửa) và Thi thử (đếm ngược thời gian, bảng số câu, nộp bài, xem điểm & chi tiết).

## 6. Những điểm để builder quyết định khi triển khai (Left to Builder)

- Giới hạn dung lượng ảnh upload hợp lý (đề xuất mặc định 5 MB/ảnh, chấp nhận `png`, `jpg`, `jpeg`, `webp`, `gif`).
- Thứ tự và hiệu ứng micro-interaction khi kéo thả (ưu tiên HTML5 drag-and-drop + click-to-place fallback để hoạt động tốt trên cả chuột lẫn màn hình cảm ứng).
- Chi tiết thông báo tiếng Anh trong trường hợp người dùng chuyển sang `language === 'en'`.
- Giao diện phân trang / lọc bảng điểm giáo viên theo lớp, phiên thi và chế độ (`Ôn luyện` / `Thi thử`).
