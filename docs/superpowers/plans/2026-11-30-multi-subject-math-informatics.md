# Multi-Subject (Toán 1–12 & Tin học 3–12) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mở rộng EasyTin thành nền tảng học tập đa môn chuẩn Chương trình GDPT 2018 & 3 bộ SGK (*Kết nối tri thức*, *Cánh Diều*, *Chân trời sáng tạo*), tích hợp đầy đủ **Toán học Lớp 1–12 (144 bài)** song song với **Tin học Lớp 3–12 (137 bài)** kèm render công thức KaTeX và 2 dạng bài tập Toán tương tác.

**Architecture:** Áp dụng mẫu **Subject Registry + Lazy Per-Subject Curriculum Chunks**. Dữ liệu từng môn tách thành tệp riêng (`src/data/informatics.curriculum.json`, `src/data/math.curriculum.json`), tải động có cache qua `loadSubjectCurriculum(subjectId)`. Không gian tên mã bài (`G*` cho Tin học, `M*` cho Toán) cho phép dùng chung `LeitnerManager`, `storage.ts`, `AccountManager` và `WorldMap` mà không xung đột tiến độ cũ.

**Tech Stack:** React 18, TypeScript, Tailwind CSS (`darkMode: 'class'`), `katex` (typesetting công thức toán học), `vitest`, `fast-check` (property-based testing), Vite dynamic chunk splitting.

**Spec:** `docs/superpowers/specs/2026-11-30-multi-subject-math-informatics-design.md`

---

## Global Constraints
- 100% bài học có đủ `textbook_mapping` cho 3 bộ SGK (`kntt`, `canhdieu`, `ctst`); không chứa chuỗi pháp lý/nhãn nhạy cảm (`thông tư`, `32/2018`, `GAME HỌC TẬP`, `5 Hộp Leitner`).
- Bảo toàn 100% dữ liệu tiến độ và tài khoản đã lưu của người dùng cũ: giữ nguyên ID Tin học `G3-01..G12-15`; ID bài Toán dùng tiền tố `M<grade>-<index>` (`M1-01..M12-12`).
- Không import tĩnh `math.curriculum.json` vào entry bundle; bắt buộc tải động qua `loadSubjectCurriculum` và bật `katex/dist/katex.min.css`.
- Hỗ trợ trọn vẹn Light & Dark Mode (`darkMode: 'class'`), `--font-scale`, `[data-reduced-motion="true"]`.

## Review Focus
1. **Chuyển từ Toán Lớp 1–2 sang Tin học (Lớp không hợp lệ với môn đích):** `clampGradeForSubject(1, 'informatics')` phải tự kẹp về `3` thay vì để màn hình rỗng hay làm vỡ `WorldMap`; được kiểm chứng trong **Task 1**.
2. **Định dạng đáp số Toán học đa dạng của học sinh (`0,5` vs `0.5`, khoảng trắng thừa, viết hoa/thường biến, giá trị không hợp lệ):** `normalizeMathAnswer` & `scoreMathSolve` phải chuẩn hóa nhất quán và luôn trả về số thực hữu hạn $\in [0, 1]$; được kiểm chứng bằng `fast-check` trong **Task 3**.
3. **Di trú tiến độ `localStorage` & mã đồng bộ cũ (`selectedSubject` vắng mặt, `selectedGrade = 1` hoặc `99`):** `loadProgress` và `importProgressCode` phải gán mặc định an toàn (`'informatics'`, kẹp khối `[1..12]`), không đánh mất bản ghi `mastery` hiện có; được kiểm chứng trong **Task 2**.
4. **Tính đúng đắn toán học & cú pháp KaTeX trên toàn bộ 144 bài Toán (`math.curriculum.json`):** Mọi bài Toán phải là DAG phi chu trình, ngoặc `$...$` cân bằng, đáp án quiz khớp chỉ số hợp lệ, và cấu hình `math-solve`/`math-order` không rỗng; được kiểm chứng tự động trong **Task 6**.
5. **Tải động bất đồng bộ khi chuyển môn nhanh liên tiếp (Race Condition):** Nếu học sinh bấm Toán rồi bấm lại Tin học trước khi chunk Toán tải xong, UI phải dùng kết quả của môn được chọn sau cùng (`requestSeq` guard), không ghi đè ngược state; được kiểm chứng trong **Task 8**.

---

## File Structure Map

- **Tạo mới:**
  - `packages/domain/subjects.ts` — `SUBJECT_CATALOG`, `getSubjectMeta`, `clampGradeForSubject`, `loadSubjectCurriculum` (có cache).
  - `src/components/MathText.tsx` — Component render chuỗi chứa `$...$` / `$$...$$` bằng `katex`.
  - `src/games/MathSolveGame.tsx` — Dạng bài tập Giải toán từng bước / Điền đáp số.
  - `src/games/MathOrderGame.tsx` — Dạng bài tập Sắp xếp bước giải / Giá trị tăng giảm.
  - `src/data/informatics.curriculum.json` — Di chuyển từ `curriculum.json` (137 bài Tin học).
  - `src/data/math.curriculum.json` — Dữ liệu chuẩn Chương trình GDPT 2018 môn Toán Lớp 1–12 (144 bài).
  - `tools/generate_math_curriculum.mjs` — Script sinh & kiểm chuẩn cấu trúc JSON 144 bài Toán (chạy kiểm toán xong không giữ script rác nếu không cần, hoặc đặt sạch trong `tools/`).
- **Cập nhật:**
  - `package.json` (`katex`, `@types/katex`).
  - `packages/domain/types.ts`, `storage.ts`, `account.ts`, `curriculumFilter.ts`, `gameEngine.ts`, `i18n.ts`.
  - `packages/domain/properties.test.ts`, `account.test.ts`, `src/curriculum.test.ts`.
  - `src/main.tsx`, `src/index.css`, `vite.config.ts`.
  - `src/App.tsx`, `src/components/Header.tsx`, `src/components/WorldMap.tsx`, `src/components/LessonModal.tsx`, `src/components/LeitnerReviewModal.tsx`, `src/components/AuthModal.tsx`, `src/components/UserProfileModal.tsx`, `src/components/SettingsModal.tsx`, `src/components/AboutPage.tsx`, `src/components/PixelIcons.tsx`.
  - Các game tái sử dụng cho Toán (`SortDragGame.tsx`, `MatchMemoryGame.tsx`, `BranchStoryGame.tsx`, `BugHuntGame.tsx`, `BossQuizGame.tsx`) tích hợp `<MathText />`.
  - `PLAN.md` (cập nhật `U-029`).

---

### Task 1: Mở rộng `types.ts` & Tạo `packages/domain/subjects.ts`

**Files:**
- Modify: `packages/domain/types.ts:1-108`
- Create: `packages/domain/subjects.ts`
- Modify: `packages/domain/properties.test.ts`

**Interfaces:**
- Produces:
  - `SubjectId = 'informatics' | 'math'`
  - `Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12`
  - `GameTemplateType` bổ sung `'math-solve' | 'math-order'`
  - `SubjectMeta`, `SUBJECT_CATALOG`, `getSubjectMeta(id: SubjectId): SubjectMeta`, `clampGradeForSubject(grade: Grade, subjectId: SubjectId): Grade`, `loadSubjectCurriculum(subjectId: SubjectId): Promise<{ worlds: CurriculumWorld[]; nodes: CurriculumNode[] }>`

- [ ] **Step 1: Viết property test & unit test thất bại cho `SubjectRegistry` và `clampGradeForSubject`**

```ts
// Trong packages/domain/properties.test.ts
it('clampGradeForSubject always returns a grade allowed by target subject', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 12 }) as fc.Arbitrary<Grade>,
      fc.constantFrom<SubjectId>('informatics', 'math'),
      (grade, subject) => {
        const clamped = clampGradeForSubject(grade, subject);
        const meta = getSubjectMeta(subject);
        expect(meta.availableGrades).toContain(clamped);
        if (meta.availableGrades.includes(grade)) expect(clamped).toBe(grade);
      }
    ),
    { numRuns: 100 }
  );
});
```

- [ ] **Step 2: Chạy Vitest xác nhận test FAIL**

Run: `npx vitest run packages/domain/properties.test.ts`  
Expected: FAIL vì `subjects.ts` và `SubjectId` chưa tồn tại.

- [ ] **Step 3: Mở rộng `packages/domain/types.ts` và cài đặt `packages/domain/subjects.ts`**
  - Mở rộng `Grade` thành `1..12`, thêm `SubjectId`, `subject?: SubjectId` trên `CurriculumNode`, `selectedSubject?: SubjectId` trên `UserProgressState`.
  - Tạo `packages/domain/subjects.ts` định nghĩa `SUBJECT_CATALOG` (`informatics` Lớp `3..12`, `math` Lớp `1..12`), `clampGradeForSubject`, và `loadSubjectCurriculum` sử dụng dynamic `import(...)` kèm in-memory cache + chuẩn hóa `node.subject = subjectId`.

- [ ] **Step 4: Chạy Vitest xác nhận PASS**

Run: `npx vitest run packages/domain/properties.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit Task 1**

```bash
git add packages/domain/types.ts packages/domain/subjects.ts packages/domain/properties.test.ts
git commit -m "feat(domain): add SubjectId registry, Grade 1-12 support, and lazy loader"
```

---

### Task 2: Mở rộng Lưu trữ, Tài khoản & Bộ lọc cho Lớp 1–12 và Đa môn

**Files:**
- Modify: `packages/domain/storage.ts:1-98`
- Modify: `packages/domain/account.ts:54-195`
- Modify: `packages/domain/curriculumFilter.ts:1-85`
- Test: `packages/domain/account.test.ts`, `packages/domain/properties.test.ts`

**Interfaces:**
- Consumes: `SubjectId`, `Grade`, `getSubjectMeta` từ `packages/domain/subjects.ts`
- Produces: `createDefaultProgress(selectedGrade?: Grade, selectedSubject?: SubjectId): UserProgressState`, `getGradesForLevel(level: SchoolLevel, allowedGrades?: Grade[]): Grade[]`

- [ ] **Step 1: Viết failing tests cho di trú storage, `createAccount` với Lớp 1–2, và `getGradesForLevel` theo môn**
  - Test `AccountManager.createAccount({ ..., grade: 1 })` thành công (`grade === 1`).
  - Test `LocalStorageAdapter.importProgressCode` chấp nhận `g: 1..12` và bảo toàn/khôi phục `selectedSubject` (`'math' | 'informatics'`), từ chối `g: 0` hoặc `g: 13`.
  - Property test (`fast-check`): `getGradesForLevel('elementary', getSubjectMeta('math').availableGrades)` bằng `[1,2,3,4,5]`, còn với `'informatics'` bằng `[3,4,5]`.

- [ ] **Step 2: Chạy Vitest xác nhận FAIL**

Run: `npx vitest run packages/domain/account.test.ts packages/domain/properties.test.ts`  
Expected: FAIL do giới hạn `grade < 3` trong `account.ts` / `storage.ts`.

- [ ] **Step 3: Cập nhật `storage.ts`, `account.ts`, và `curriculumFilter.ts`**
  - `storage.ts`: thêm `selectedSubject: 'informatics'` mặc định trong `createDefaultProgress`, nới validate `grade >= 1 && grade <= 12`, đọc/ghi thêm field `sub` (`'math' | 'informatics'`) trong `exportProgressCode`/`importProgressCode`.
  - `account.ts`: nới validate `grade >= 1 && grade <= 12` trong `createAccount` & `updateProfile`; chỉnh nhãn rank trong `getRankTitle` mang tính học thuật đa môn.
  - `curriculumFilter.ts`: nhận tham số `allowedGrades?: Grade[]` trong `getGradesForLevel` và thêm label cho `'math-solve'`, `'math-order'`.

- [ ] **Step 4: Chạy Vitest xác nhận PASS**

Run: `npx vitest run packages/domain/account.test.ts packages/domain/properties.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add packages/domain/storage.ts packages/domain/account.ts packages/domain/curriculumFilter.ts packages/domain/account.test.ts packages/domain/properties.test.ts
git commit -m "feat(domain): support grades 1-12 and subject metadata in storage, accounts, and filters"
```

---

### Task 3: Bổ sung Math Scoring Engines (`gameEngine.ts`) & Tích hợp KaTeX (`MathText.tsx`)

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify: `packages/domain/gameEngine.ts`
- Modify: `packages/domain/properties.test.ts`
- Create: `src/components/MathText.tsx`
- Modify: `src/main.tsx`, `src/index.css`

**Interfaces:**
- Produces:
  - `normalizeMathAnswer(raw: string): string`
  - `scoreMathSolve(steps: MathSolveStep[], answers: Record<string, string>): number`
  - `scoreMathOrder(orderedIds: string[], expectedIds: string[]): number`
  - `<MathText text={string} className?={string} />`

- [ ] **Step 1: Cài đặt `katex` và `@types/katex`, viết property test thất bại cho `normalizeMathAnswer`, `scoreMathSolve`, `scoreMathOrder`**

Run: `npm install katex && npm install -D @types/katex`

```ts
// Assertions trong properties.test.ts
expect(normalizeMathAnswer(' 0,5 ')).toBe('0.5');
expect(normalizeMathAnswer(' 2 x + 1 ')).toBe('2x+1');
// fc.assert: scoreMathSolve(...) in [0, 1], Number.isFinite === true, kể cả steps = []
// fc.assert: scoreMathOrder(expected, expected) === 1 (khi non-empty) và 0 khi empty
```

- [ ] **Step 2: Chạy Vitest xác nhận FAIL**

Run: `npx vitest run packages/domain/properties.test.ts`  
Expected: FAIL vì chưa export các hàm math scoring.

- [ ] **Step 3: Cài đặt `normalizeMathAnswer`, `scoreMathSolve`, `scoreMathOrder` trong `gameEngine.ts`, tạo `src/components/MathText.tsx` & import CSS KaTeX**
  - `normalizeMathAnswer`: trim, đổi dấu phẩy thập phân `(\d),(\d)` thành `.`, loại bỏ khoảng trắng quanh toán tử hoặc toàn bộ khoảng trắng không cần thiết, lowercase.
  - `MathText.tsx`: tách chuỗi theo regex `/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g`, gọi `katex.renderToString(expr, { displayMode, throwOnError: false, strict: false })`, giữ an toàn text thường qua JSX text node (không XSS với văn bản thường).
  - Thêm `import 'katex/dist/katex.min.css';` trong `src/main.tsx` và quy tắc màu tương thích Dark/Light cho `.katex` trong `src/index.css`.

- [ ] **Step 4: Chạy test & build xác nhận PASS**

Run: `cmd /c "npx vitest run packages/domain/properties.test.ts && npm run build"`  
Expected: PASS và build thành công.

- [ ] **Step 5: Commit Task 3**

```bash
git add package.json package-lock.json packages/domain/gameEngine.ts packages/domain/properties.test.ts src/components/MathText.tsx src/main.tsx src/index.css
git commit -m "feat(math): add math scoring engines and KaTeX MathText renderer"
```

---

### Task 4: Xây dựng 2 Interactive Math Game Templates & Hỗ trợ `<MathText />` trên Các Game Tái sử dụng

**Files:**
- Create: `src/games/MathSolveGame.tsx`
- Create: `src/games/MathOrderGame.tsx`
- Modify: `src/games/BossQuizGame.tsx`, `src/games/SortDragGame.tsx`, `src/games/MatchMemoryGame.tsx`, `src/games/BranchStoryGame.tsx`, `src/games/BugHuntGame.tsx`

**Interfaces:**
- Consumes: `scoreMathSolve`, `scoreMathOrder`, `normalizeMathAnswer` từ `packages/domain/gameEngine.ts`; `<MathText />` từ `src/components/MathText.tsx`
- Produces: `<MathSolveGame config={...} onComplete={...} />`, `<MathOrderGame config={...} onComplete={...} />`

- [ ] **Step 1: Tạo `src/games/MathSolveGame.tsx`**
  - Cấu hình `config`: `{ title?: string; problem: string; steps: Array<{ id: string; prompt: string; answer: string; hint?: string; unit?: string }> }`.
  - Hỗ trợ nhập đáp số trực tiếp hoặc chọn gợi ý, có nút "Kiểm tra kết quả" chấm qua `scoreMathSolve`, hiển thị đúng/sai từng bước, âm thanh `sound.playCorrect()`/`sound.playMistake()`, hỗ trợ Dark/Light semantic tokens.

- [ ] **Step 2: Tạo `src/games/MathOrderGame.tsx`**
  - Cấu hình `config`: `{ instruction: string; items: Array<{ id: string; label: string }>; correct_order: string[] }`.
  - Hiển thị các thẻ có công thức KaTeX ở trạng thái xáo bằng `shuffleFisherYates`, cho phép bấm lên/xuống hoặc chọn thứ tự vào khay đích, chấm điểm qua `scoreMathOrder`.

- [ ] **Step 3: Bọc `<MathText />` vào đề/đáp án/giải thích của `BossQuizGame`, `SortDragGame`, `MatchMemoryGame`, `BranchStoryGame`, `BugHuntGame`**
  - Văn bản thường không có `$` render y hệt 100% (zero regression cho Tin học); văn bản có `$...$` tự động render công thức toán đẹp mắt.

- [ ] **Step 4: Chạy TypeScript & Vite build xác nhận PASS**

Run: `npm run build`  
Expected: Exit code 0, zero TypeScript errors.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/games/
git commit -m "feat(games): add MathSolveGame, MathOrderGame, and KaTeX support in reusable games"
```

---

### Task 5: Di chuyển Dữ liệu Tin học & Chuẩn bị Schema Chunk trong `vite.config.ts`

**Files:**
- Move/Rename: `curriculum.json` -> `src/data/informatics.curriculum.json` (có thể giữ script/test trỏ thẳng sang `src/data/informatics.curriculum.json`)
- Modify: `vite.config.ts`
- Modify: `src/curriculum.test.ts`

**Interfaces:**
- Consumes: `loadSubjectCurriculum` ở `packages/domain/subjects.ts`
- Produces: Bundle split sạch (`informatics.curriculum.json` & `math.curriculum.json` tách thành dynamic chunks)

- [ ] **Step 1: Di chuyển `curriculum.json` -> `src/data/informatics.curriculum.json` và cập nhật đường dẫn trong `subjects.ts` & `src/curriculum.test.ts`**
- [ ] **Step 2: Điều chỉnh `vite.config.ts` (`manualChunks` chỉ tách `vendor` & `katex`; để `src/data/*.curriculum.json` tự động code-split qua dynamic `import`)**
- [ ] **Step 3: Chạy `cmd /c "npm test && npm run build"`**
  Expected: `39/39` (hoặc nhiều hơn sau Task 1–3) tests pass, `dist/assets/` tách riêng chunk dữ liệu.
- [ ] **Step 4: Commit Task 5**

```bash
git add -A
git commit -m "refactor(data): move informatics curriculum to src/data and enable per-subject lazy chunking"
```

---

### Task 6: Biên soạn Đầy đủ Chương trình Toán Lớp 1–12 Chuẩn Bộ GD&ĐT Việt Nam (`math.curriculum.json`) & Kiểm chứng Toán học

**Files:**
- Create: `src/data/math.curriculum.json` (`3 worlds`, `144 lessons`: `M1-01 .. M12-12`, 12 bài/lớp $\times$ 12 lớp)
- Modify: `src/curriculum.test.ts` (mở rộng test chạy cho **cả 2 môn**: Tin học + Toán học)

**Interfaces:**
- Produces: Dữ liệu Toán Lớp 1–12 hoàn chỉnh: `hook`, `concept`, `theory` (kèm ví dụ giải mẫu có LaTeX `$...$`), `practice` (`mission`, `steps`, `checklist`), `game_config` chuẩn từng template (`math-solve`, `math-order`, `sort-drag`, `match-memory`, `branch-story`, `bug-hunt`, `boss-quiz`), `quiz` (có giải thích chi tiết), và `textbook_mapping` (`kntt`, `canhdieu`, `ctst`) bám sát tên bài thật từng khối lớp.

- [ ] **Step 1: Viết bài kiểm thử thất bại trong `src/curriculum.test.ts` kiểm tra toàn bộ quy chuẩn cho `math.curriculum.json`**
  - Có đủ 3 worlds (`math-w1` `[1..5]`, `math-w2` `[6..9]`, `math-w3` `[10..12]`).
  - Có bài học cho **đủ 12 khối lớp `1..12`**, mỗi lớp $\ge 10$ bài, phủ đủ 3 mạch GDPT 2018 (*Số & Đại số/Giải tích*, *Hình học & Đo lường*, *Thống kê & Xác suất* từ Lớp 2+).
  - 100% node có prefix `M<grade>-`, đầy đủ `kntt`, `canhdieu`, `ctst`, không trùng ID với Tin học (`G*`), đồ thị `prerequisites` là DAG phi chu trình.
  - Cân bằng cặp dấu `$` trong toàn bộ nội dung Toán & kiểm tra `game_config` hợp lệ cho `math-solve` (steps non-empty, mọi step có prompt & answer) và `math-order` (items & `correct_order` khớp 1-1).

- [ ] **Step 2: Chạy Vitest xác nhận FAIL**

Run: `npx vitest run src/curriculum.test.ts`  
Expected: FAIL vì `math.curriculum.json` chưa tồn tại.

- [ ] **Step 3: Tạo `src/data/math.curriculum.json` (144 bài Toán Lớp 1–12 chuẩn Bộ GD&ĐT Việt Nam)**
  - Rà soát từng bài theo mạch kiến thức SGK Kết nối tri thức, Cánh Diều, Chân trời sáng tạo từ Lớp 1 đến Lớp 12; tính toán kiểm tra từng phép tính, nghiệm phương trình, đạo hàm, tích phân, xác suất đảm bảo chính xác 100%.

- [ ] **Step 4: Chạy Vitest xác nhận toàn bộ test `src/curriculum.test.ts` PASS**

Run: `npx vitest run src/curriculum.test.ts`  
Expected: PASS (toàn bộ 137 bài Tin + 144 bài Toán qua 100% kiểm tra DAG, mapping 3 SGK, KaTeX, đáp án và game configs).

- [ ] **Step 5: Commit Task 6**

```bash
git add src/data/math.curriculum.json src/curriculum.test.ts
git commit -m "feat(math): add 144 GDPT 2018 Mathematics lessons across Grades 1-12 mapped to KNTT, CD, CTST"
```

---

### Task 7: Cập nhật `LessonModal`, `i18n.ts`, `PixelIcons.tsx` & `LeitnerReviewModal` cho Đa môn

**Files:**
- Modify: `src/components/LessonModal.tsx`
- Modify: `src/components/LeitnerReviewModal.tsx`
- Modify: `packages/domain/i18n.ts`, `packages/domain/i18n.test.ts`
- Modify: `src/components/PixelIcons.tsx`

**Interfaces:**
- Consumes: `<MathText />`, `<MathSolveGame />`, `<MathOrderGame />`, `SUBJECT_CATALOG`

- [ ] **Step 1: Cập nhật `LessonModal.tsx` tích hợp `<MathText />` trên Hook, Concept, Theory (sections, example, tip, memorize), Practice, Quiz & Recap + 2 case `'math-solve'` và `'math-order'` trong `renderExercise()`.**
- [ ] **Step 2: Cập nhật `LeitnerReviewModal.tsx` nhận thêm tập nodes đa môn hoặc truyền nhãn `[Toán]` / `[Tin]` và nút lọc `"Môn hiện tại"` / `"Tất cả môn"`.**
- [ ] **Step 3: Bổ sung key i18n song ngữ cho Đa môn & Toán học (`packages/domain/i18n.ts`) — đảm bảo test đối xứng khóa VI/EN pass.**
- [ ] **Step 4: Chạy `npx vitest run` và `npm run build`**
  Expected: PASS.
- [ ] **Step 5: Commit Task 7**

```bash
git add src/components/LessonModal.tsx src/components/LeitnerReviewModal.tsx src/components/PixelIcons.tsx packages/domain/i18n.ts packages/domain/i18n.test.ts
git commit -m "feat(ui): render KaTeX & Math games in LessonModal and multi-subject badges in LeitnerReviewModal"
```

---

### Task 8: Nâng cấp `App.tsx`, `Header.tsx`, `WorldMap.tsx`, `AuthModal.tsx`, `UserProfileModal.tsx`, `SettingsModal.tsx` & `AboutPage.tsx` cho Bộ chuyển Môn & Lớp 1–12

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/Header.tsx`
- Modify: `src/components/WorldMap.tsx`
- Modify: `src/components/AuthModal.tsx`, `src/components/UserProfileModal.tsx`, `src/components/SettingsModal.tsx`, `src/components/AboutPage.tsx`
- Modify: `src/index.css` (thêm theme accent cho môn Toán `[data-subject="math"]` Indigo/Blue giữ nguyên hệ Light/Dark W3C)

**Interfaces:**
- Consumes: `loadSubjectCurriculum`, `clampGradeForSubject`, `SUBJECT_CATALOG`, `getGradesForLevel`

- [ ] **Step 1: Cập nhật `App.tsx` quản lý state đa môn có `requestSeq` chống race condition**
  - Theo dõi `progress.selectedSubject` (`'informatics' | 'math'`), gắn `document.documentElement.dataset.subject = selectedSubject`.
  - Khi đổi môn: tính `nextGrade = clampGradeForSubject(progress.selectedGrade, nextSubject)`, gọi `loadSubjectCurriculum(nextSubject)` với biến bộ đếm `seqRef.current` bỏ qua phản hồi lỗi thời.
  - Giữ trạng thái loading skeleton gọn nhẹ trong lúc nạp chunk JSON lần đầu (lần sau lấy tức thì từ cache).
- [ ] **Step 2: Thêm thanh **Subject Switcher Pill** trên `Header.tsx` & `WorldMap.tsx`**
  - Cho phép chuyển 1 chạm giữa **Tin học (Lớp 3–12)** và **Toán học (Lớp 1–12)**, hiển thị badge `"Sắp có: Lý · Hóa · Anh"`.
  - Cập nhật breadcrumb, tiêu đề khối lớp, `getGradesForLevel(level, subjectMeta.availableGrades)`, và số đếm bài học động từ `nodes`.
- [ ] **Step 3: Mở rộng chọn Lớp `1–12` trong `AuthModal.tsx` & `UserProfileModal.tsx`**, cập nhật thông số & giới thiệu đa môn trong `SettingsModal.tsx` & `AboutPage.tsx`.
- [ ] **Step 4: Chạy toàn bộ test suite & production build**

Run: `cmd /c "npm test && npm run build"`  
Expected: Tất cả tests pass, zero TypeScript warnings, bundle chia rõ chunk `math.curriculum-*.js` & `informatics.curriculum-*.js` được tải lười.

- [ ] **Step 5: Commit Task 8**

```bash
git add src/ packages/index* 2>/dev/null || true
git add src/ packages/
git commit -m "feat(app): integrate multi-subject switcher, lazy loading with race guard, and Grade 1-12 UI"
```

---

### Task 9: Kiểm thử Toàn diện, Kiểm tra Tỉ lệ Codebase, Cập nhật `PLAN.md` (`U-029`) & Commit Cuối

**Files:**
- Modify: `PLAN.md`

- [ ] **Step 1: Chạy toàn bộ test + property-based tests + TypeScript + Vite build**
  Run: `cmd /c "npm test && npm run build"`
- [ ] **Step 2: Kiểm tra danh sách chunk trong `dist/assets/` đảm bảo `math.curriculum` và `informatics.curriculum` tách riêng không gộp vào `index-*.js`.**
- [ ] **Step 3: Cập nhật `PLAN.md` lên `U-029` ghi nhận nâng cấp kiến trúc Đa môn (Toán 1–12 + Tin học 3–12 chuẩn GDPT 2018).**
- [ ] **Step 4: Commit cuối cùng**

```bash
git add PLAN.md
git commit -m "docs: update PLAN.md for multi-subject Math & Informatics platform (U-029)"
```
