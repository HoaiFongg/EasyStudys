# Home & Post-Login Subject Selection Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a clean Enterprise Welcome / Subject Hub page as the default entry view (`home`) and post-login destination so learners can log in/register or pick Math (Grades 1–12) / Informatics (Grades 3–12) with live per-subject progress.

**Architecture:** Extract pure subject-level progress & grade-jump computation (`inferSubjectFromNodeId`, `getSubjectMasteryStats`, `defaultGradeForLevel`) into `packages/domain/subjects.ts` so it can be property-tested cleanly without loading JSON curricula eagerly. Build `src/components/HomeHub.tsx` consuming semantic CSS variables, update `AuthModal.tsx` with `initialTab` and reactive `--accent` styling, update `Header.tsx` navigation to support `'home' | 'curriculum' | 'about'`, and wire `App.tsx` default/post-auth/logout routes to `'home'`.

**Tech Stack:** React 18, TypeScript, Tailwind CSS, Vitest, fast-check.

**Spec:** `docs/superpowers/specs/2026-11-30-landing-subject-hub-design.md`

## Global Constraints
- `totalLessons`: Informatics `137`, Math `144` (matching exact verified node counts).
- Strict VI/EN key parity in `packages/domain/i18n.ts`.
- Zero static import of `math.curriculum.json` in `HomeHub.tsx` or `App.tsx` to preserve lazy chunk splitting.
- Zero forbidden circular numbers or placeholder AI-slop UI.

## Review Focus
- `masteryPct` and `completed` must never exceed `total` or drop below `0` even if `mastery` contains duplicate/stale/legacy node IDs or invalid `box`/`stars` numbers.
- Choosing a grade-level shortcut (e.g. Elementary on Informatics) must clamp cleanly to that subject's lowest grade in that tier (`Grade 3` for Informatics vs `Grade 1` for Math).
- Logging out or switching account mid-lesson must clear any open modal cleanly and bring user to the Subject Hub (`home`) cleanly.
- Guest learners without an account can pick either subject directly in 1 click without being blocked by a login wall.
- Opening `AuthModal` via "Đăng nhập" vs "Tạo tài khoản" on `HomeHub` opens directly to the requested tab (`'login'` vs `'register'` vs `'accounts'`).

---

### Task 1: Subject Progress Helpers & i18n Keys (TDD)

**Files:**
- Modify: `packages/domain/subjects.ts`
- Modify: `packages/domain/i18n.ts`
- Test: `packages/domain/properties.test.ts`

- [ ] **Step 1: Add failing tests for `inferSubjectFromNodeId`, `getSubjectMasteryStats`, and `defaultGradeForLevel`** in `packages/domain/properties.test.ts`.
- [ ] **Step 2: Run Vitest to observe failure** (`vitest run packages/domain/properties.test.ts`).
- [ ] **Step 3: Implement `totalLessons`, `highlights`, `inferSubjectFromNodeId`, `getSubjectMasteryStats`, `defaultGradeForLevel` in `packages/domain/subjects.ts` and symmetric keys in `packages/domain/i18n.ts`.**
- [ ] **Step 4: Re-run tests to confirm green.**

### Task 2: HomeHub Component & AuthModal Tab Support

**Files:**
- Create: `src/components/HomeHub.tsx`
- Modify: `src/components/AuthModal.tsx`

- [ ] **Step 1: Create `src/components/HomeHub.tsx`** displaying welcome/account card, saved-account quick switch, and interactive Math/Informatics cards with live stats and level-jump buttons.
- [ ] **Step 2: Add `initialTab?: 'register' | 'login' | 'accounts'` and reactive `var(--accent)` active styles to `src/components/AuthModal.tsx`.**

### Task 3: Header & App Navigation Integration

**Files:**
- Modify: `src/components/Header.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Update `Header.tsx`** (`currentView: 'home' | 'curriculum' | 'about'`, Logo -> `'home'`, add `Trang chủ` tab).
- [ ] **Step 2: Update `App.tsx`** (`useState<'home' | 'curriculum' | 'about'>('home')`, `onAuthSuccess` & `onLogout` route to `'home'`, `authInitialTab` state, render `HomeHub` when `currentView === 'home'`).

### Task 4: Verification, PLAN.md Update & Commit

- [ ] **Step 1: Run `cmd /c "npm test && npm run build"`** to verify all tests pass (`vitest`) and TypeScript + Vite build succeed cleanly.
- [ ] **Step 2: Update `PLAN.md` (`U-030`) and commit to Git.**
