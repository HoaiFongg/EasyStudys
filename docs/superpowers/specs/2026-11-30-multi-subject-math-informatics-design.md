# EasyTin Multi-Subject Design Spec: Toán học (Lớp 1–12) & Tin học (Lớp 3–12) Chuẩn GDPT 2018

**Ngày lập:** 30/11/2026  
**Phạm vi:** Mở rộng EasyTin thành nền tảng học tập đa môn chuẩn Chương trình GDPT 2018 & 3 bộ SGK (*Kết nối tri thức với cuộc sống*, *Cánh Diều*, *Chân trời sáng tạo*). Giai đoạn 1 hỗ trợ đầy đủ **Tin học (Lớp 3–12)** và **Toán học (Lớp 1–12)**, đồng thời chuẩn hóa kiến trúc cắm ghép (*subject registry*) để sẵn sàng bổ sung Vật lí, Hóa học, KHTN, Tiếng Anh ở các giai đoạn sau.

---

## 1. Mục tiêu, Ràng buộc & Phạm vi Không làm (Non-Goals)

### Mục tiêu
1. **Kiến trúc đa môn mở rộng được (`SubjectRegistry`):** Mọi cấu hình môn học (tên, dải lớp hợp lệ, thế giới cấp học, bảng màu accent, bộ nạp dữ liệu) tách rời khỏi UI thông qua registry thống nhất `packages/domain/subjects.ts`.
2. **Tối ưu tải trang bằng Lazy-Load per Subject:** Tách dữ liệu Tin học (`src/data/informatics.curriculum.json`, 137 bài) và Toán học (`src/data/math.curriculum.json`, 144 bài trải đều Lớp 1–12: 12 bài cốt lõi mỗi lớp, phủ đủ 3 mạch GDPT 2018 và ánh xạ cả 3 bộ SGK) thành các chunk Vite độc lập tải động khi học sinh chọn môn.
3. **Mở rộng dải lớp `Grade` từ `3..12` thành `1..12`:** Hỗ trợ Lớp 1–2 cho môn Toán mà không làm hỏng bộ chọn Lớp 3–12 khi đang xem Tin học (`clampGradeForSubject`), giữ an toàn 100% dữ liệu tiến độ và tài khoản đã lưu của người dùng cũ (`G3-01..G12-15`).
4. **Hiển thị Công thức Toán học chuẩn & Tương tác Giải Toán:** Tích hợp `katex` với component `<MathText />` render tức thì phân số, lũy thừa, căn thức, hệ phương trình, tích phân, vectơ (`$...$` và `$$...$$`); bổ sung 2 template bài tập Toán tương tác (`math-solve` điền đáp số/bước giải, `math-order` sắp xếp thứ tự chứng minh/biểu thức/giá trị) bên cạnh tái sử dụng 6 template sẵn có (`sort-drag`, `match-memory`, `branch-story`, `bug-hunt`, `logic-puzzle`, `boss-quiz`).
5. **Kiểm chứng Toán học & Bất biến hệ thống:** Mọi bài học Toán phải qua test tự động kiểm tra DAG phi chu trình, mapping 3 SGK đầy đủ, đáp án quiz hợp lệ, không chứa công thức KaTeX lỗi cú pháp, và các hàm thuần (`clampGradeForSubject`, `scoreMathSolve`, `scoreMathOrder`, `filterAndGroupNodes`) được kiểm chứng bằng `fast-check`.

### Ràng buộc Toàn cục (Global Constraints)
- **Chuẩn GDPT 2018 & 3 SGK:** 100% bài học có đủ `textbook_mapping` cho `kntt`, `canhdieu`, `ctst`; tuyệt đối không chèn chuỗi trích dẫn văn bản quy phạm nhạy cảm hay nhãn game phản sư phạm.
- **Bảo toàn dữ liệu cũ:** ID bài Tin học giữ nguyên `G3-01..G12-15`; ID bài Toán dùng tiền tố `M1-01..M12-12` để không bao giờ xung đột khóa trong `mastery` hoặc `localStorage`.
- **Hiệu năng Bundle:** Không import tĩnh `math.curriculum.json` vào bundle chính; `index-*.js` ban đầu (chưa tính vendor/KaTeX CSS) tăng tối thiểu.
- **Light & Dark Mode + A11y:** Tuân thủ hệ thống CSS Variables `--bg-*`, `--text-*`, `--accent`, `darkMode: 'class'`, `[data-reduced-motion="true"]`, `--font-scale`.

### Non-Goals (Giai đoạn 1)
- Chưa sinh dữ liệu cho Lý, Hóa, KHTN, Ngữ văn, Tiếng Anh (chỉ đăng ký khung kiến trúc sẵn sàng mở rộng).
- Chưa xây dựng máy chủ backend đồng bộ đám mây; tiếp tục chạy 100% offline/client-side với `localStorage`.

---

## 2. Phương án Kiến trúc Đã Chọn & Lý do (Approaches)

| Phương án | Mô tả | Đánh giá |
| :--- | :--- | :--- |
| A. Dồn tất cả vào một `curriculum.json` | Thêm 144 bài Toán vào chung file JSON hiện tại. | Loại bỏ: tệp vượt >1.8 MB ngay lần tải đầu, khó bảo trì và phình bộ nhớ khi thêm môn thứ 3–5. |
| **B. Subject Registry + Lazy JSON + Unified Engine (Đề xuất)** | Định nghĩa `SUBJECT_CATALOG` gồm `informatics` và `math`; tách `src/data/*.curriculum.json` tải lười theo demand qua `loadSubjectCurriculum(subjectId)` có cache; namespace ID (`G*` vs `M*`); tích hợp `katex` + 2 template Toán. | **Tối ưu nhất**: giữ chunk khởi tạo nhỏ, mở khóa Lớp 1–12 riêng cho Toán, dùng chung toàn bộ Leitner SRS, Bento UI, VietJack/VnDoc TOC và `ModalShell`. |
| C. Tách thành 2 ứng dụng riêng biệt | Dựng trang `/math` và `/tin` độc lập. | Loại bỏ: nhân đôi UI, tài khoản, hồ sơ streak và XP; trái mục tiêu hợp nhất đa môn của người dùng. |

---

## 3. Thiết kế Chi tiết Theo Thành Phần

### 3.1 Domain & Data Schema (`packages/domain/`)
- **`types.ts`**:
  - `export type SubjectId = 'informatics' | 'math';`
  - `export type Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;`
  - `GameTemplateType`: bổ sung `'math-solve' | 'math-order'`.
  - `CurriculumNode`: bổ sung `subject?: SubjectId;` (mặc định chuẩn hóa thành `'informatics'` nếu thiếu để tương thích ngược).
  - `UserProgressState`: bổ sung `selectedSubject?: SubjectId;` (mặc định `'informatics'`).
- **`subjects.ts`** (mới):
  - `SUBJECT_CATALOG`: khai báo `informatics` (`Tin học`, Lớp `3..12`, màu Emerald, 3 thế giới `w1..w3`) và `math` (`Toán học`, Lớp `1..12`, màu Indigo/Blue, 3 thế giới `math-w1` Lớp 1–5 *Vương quốc Số học & Hình học*, `math-w2` Lớp 6–9 *Thung lũng Đại số & Hình phẳng*, `math-w3` Lớp 10–12 *Đỉnh cao Giải tích & Xác suất*).
  - `getSubjectMeta(id)`, `clampGradeForSubject(grade, subjectId)`, `loadSubjectCurriculum(subjectId)` (kèm in-memory cache `Map<SubjectId, SubjectCurriculum>`).
- **`curriculumFilter.ts`**:
  - Mở rộng `getGradesForLevel(level, availableGrades?: Grade[])` để cấp Tiểu học hiển thị `[1,2,3,4,5]` khi học Toán và `[3,4,5]` khi học Tin học.
  - `getTemplateLabel` bổ sung `'math-solve': 'Giải toán từng bước'` và `'math-order': 'Sắp xếp thứ tự / bước giải'`.
- **`storage.ts` & `account.ts`**:
  - Cho phép `Grade` từ `1..12` trong `LocalStorageAdapter.loadProgress`, `importProgressCode`, và `AccountManager.createAccount`/`updateProfile`.
  - Bổ sung trường `subj` tùy chọn trong mã đồng bộ `exportProgressCode` / `importProgressCode`.
  - Cập nhật `getRankTitle` theo hướng trung tính học thuật đa môn (phù hợp cả Toán và Tin học).
- **`gameEngine.ts`**:
  - `normalizeMathAnswer(raw: string): string` (chuẩn hóa khoảng trắng, dấu phẩy/chấm thập phân `0,5` ↔ `0.5`, phân số tối giản/chuỗi số).
  - `scoreMathSolve(steps: MathStep[], answers: Record<string, string>): number` $\in [0, 1]$.
  - `scoreMathOrder(orderedIds: string[], expectedIds: string[]): number` $\in [0, 1]$ (tính tỉ lệ vị trí khớp chính xác).

### 3.2 Cấu trúc Chương trình Toán Lớp 1–12 Chuẩn Bộ GD&ĐT Việt Nam (`src/data/math.curriculum.json`)
Tổng cộng **144 bài học chuẩn hóa** (`12` bài cốt lõi/lớp $\times$ `12` lớp = `144` bài), mỗi khối lớp chia đủ **3 mạch kiến thức GDPT 2018**:
1. **Tiểu học (Lớp 1–5 — 60 bài, `M1-01 .. M5-12`):**
   - *Lớp 1:* Các số 0–10, phép cộng/trừ trong phạm vi 10, các số 11–100, cộng/trừ không nhớ phạm vi 100, nhận dạng hình vuông/tròn/tam giác/chữ nhật & khối lập phương/hộp chữ nhật, đo độ dài (cm), xem giờ đúng & ngày trong tuần.
   - *Lớp 2:* Phép cộng/trừ có nhớ phạm vi 100, phép nhân & bảng nhân 2–5, phép chia & bảng chia 2–5, các số đến 1000, điểm–đoạn thẳng–đường gấp khúc, khối trụ–khối cầu, đơn vị kg/lít/m/km, thu thập–kiểm đếm & biểu đồ tranh, khả năng xảy ra (*chắc chắn, có thể, không thể*).
   - *Lớp 3:* Bảng nhân/chia 6–9, nhân/chia số có ba chữ số, làm quen biểu thức & thứ tự phép tính, góc vuông & góc không vuông, chu vi & diện tích hình chữ nhật–hình vuông, số đến 100.000, xem đồng hồ (phút) & tiền Việt Nam, thu thập số liệu & bảng thống kê.
   - *Lớp 4:* Số có nhiều chữ số & làm tròn số, tính chất giao hoán/kết hợp/phân phối, phép chia cho số có hai chữ số, hai đường thẳng vuông góc–song song, hình bình hành & hình thoi, khái niệm phân số & quy đồng/so sánh, cộng trừ nhân chia phân số, biểu đồ cột & dãy số liệu, xác suất thực nghiệm tung đồng xu/xúc xắc.
   - *Lớp 5:* Ôn tập phân số & hỗn số, số thập phân & hàng của số thập phân, 4 phép tính với số thập phân, tỉ số phần trăm, diện tích hình tam giác & hình thang, chu vi & diện tích hình tròn, hình hộp chữ nhật & hình lập phương (diện tích xung quanh, thể tích), chuyển động đều ($v, s, t$), biểu đồ hình quạt tròn.
2. **THCS (Lớp 6–9 — 48 bài, `M6-01 .. M9-12`):**
   - *Lớp 6:* Tập hợp số tự nhiên & lũy thừa, dấu hiệu chia hết & số nguyên tố–ƯCLN/BCNN, số nguyên âm & quy tắc dấu, phân số & số thập phân nâng cao, hình phẳng đối xứng (trục/tâm), điểm–đường thẳng–tia–đoạn thẳng–góc, bảng thống kê & biểu đồ cột kép, xác suất thực nghiệm.
   - *Lớp 7:* Số hữu tỉ & lũy thừa, số vô tỉ & căn bậc hai số học–số thực, tỉ lệ thức & đại lượng tỉ lệ, biểu thức đại số & đa thức một biến, góc kề bù/đối đỉnh & hai đường thẳng song song, tổng 3 góc tam giác & các trường hợp bằng nhau, đường đồng quy trong tam giác & hình lăng trụ đứng, biểu đồ quạt/đoạn thẳng & biến cố ngẫu nhiên.
   - *Lớp 8:* Đa thức nhiều biến & 7 hằng đẳng thức đáng nhớ, phân thức đại số, hàm số bậc nhất $y = ax + b$, phương trình bậc nhất một ẩn, tứ giác (hình thang cân, bình hành, chữ nhật, thoi, vuông), định lí Thalès & tam giác đồng dạng, hình chóp tam giác/tứ giác đều, thu thập dữ liệu & xác suất biến cố.
   - *Lớp 9:* Hệ phương trình bậc nhất hai ẩn, bất đẳng thức & bất phương trình bậc nhất, căn bậc hai & căn bậc ba, hàm số $y = ax^2$ & phương trình bậc hai (công thức nghiệm, định lí Viète), tỉ số lượng giác góc nhọn & giải tam giác vuông, đường tròn–góc nội tiếp–tiếp tuyến, hình trụ–hình nón–hình cầu, bảng tần số tương đối & xác suất không gian mẫu.
3. **THPT (Lớp 10–12 — 36 bài, `M10-01 .. M12-12`):**
   - *Lớp 10:* Mệnh đề & tập hợp, bất phương trình & hệ bất phương trình bậc nhất 2 ẩn, hàm số bậc hai & dấu tam thức bậc hai, hệ thức lượng trong tam giác (Sin/Cosin), Vectơ & tích vô hướng, phương pháp tọa độ mặt phẳng Oxy (đường thẳng, đường tròn, ba đường conic), quy tắc đếm & hoán vị–chỉnh hợp–tổ hợp, nhị thức Newton & xác suất cổ điển, các số đặc trưng đo xu thế trung tâm & độ phân tán.
   - *Lớp 11:* Hàm số lượng giác & phương trình lượng giác cơ bản, dãy số–cấp số cộng–cấp số nhân, giới hạn dãy số/hàm số & hàm số liên tục, hàm số mũ & logarit, đạo hàm & quy tắc tính đạo hàm, quan hệ song song & vuông góc trong không gian (góc, khoảng cách), thể tích khối chóp/lăng trụ, xác suất có điều kiện (biến cố hợp/giao/độc lập) & quy tắc cộng/nhân.
   - *Lớp 12:* Tính đơn điệu & cực trị hàm số, GTLN/GTNN & tiệm cận–khảo sát đồ thị, nguyên hàm & tích phân, ứng dụng hình học tích phân (diện tích phẳng, thể tích vật thể tròn xoay), phương pháp tọa độ Oxyz (vectơ không gian, phương trình mặt phẳng–đường thẳng–mặt cầu), các số đặc trưng mẫu số liệu ghép nhóm, xác suất có điều kiện & công thức Bayes.

### 3.3 Giao diện & Trải nghiệm Học tập Đa môn (`src/`)
- **Component `<MathText text={...} />` (`src/components/MathText.tsx`):** Dùng `katex.renderToString`, parse an toàn đoạn `$...$` và `$$...$$`, hỗ trợ Dark/Light mode tự động (import `katex/dist/katex.min.css` trong `main.tsx`). Tích hợp vào `LessonModal` (Hook, Concept, Theory sections, Practice mission, Quiz options & explanation, Recap) và các game `MathSolveGame`, `MathOrderGame`, `BossQuizGame`, `BugHuntGame`, `MatchMemoryGame`, `SortDragGame`, `BranchStoryGame`.
- **Subject Switcher trên `Header` & `WorldMap`:** Thanh chuyển môn ngay đầu workspace / header (`Tin học` vs `Toán học`, kèm nhãn `"Sắp ra mắt: Lý · Hóa · Anh"` ở `AboutPage`), tự đổi màu accent (Emerald cho Tin học, Indigo cho Toán học), cập nhật breadcrumb, bộ lọc Lớp (`1–12` cho Toán, `3–12` cho Tin học), bảng đếm mastery riêng theo môn.
- **Tái sử dụng Leitner SRS (`LeitnerReviewModal`):** Hiển thị huy hiệu `[Toán]` hoặc `[Tin]` trên từng thẻ ôn tập và cho phép lọc theo môn hiện tại hoặc ôn tất cả.
