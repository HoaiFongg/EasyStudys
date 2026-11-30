# EasyTin Enterprise Upgrade, 50% Optimization & Property-Testing Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans / TDD to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate all 15 mathematically proven hidden bugs, convert all past and new bug invariants into `fast-check` property tests, optimize production source LOC (`src/` + `packages/`) by >= 50% without losing any feature, and upgrade the entire UI/UX to Enterprise Light/Dark SaaS/EdTech quality.

**Architecture:** Extract pure domain/game engines into modular `packages/domain/` modules tested by Vitest + `fast-check`, consolidate UI primitives via semantic CSS design tokens (`tailwind.config.js` `darkMode: 'class'` + CSS variables in `src/index.css`) and a shared `ModalShell` / `ui.tsx` kit, and split `curriculum.json` loading safely so initial bundle and UI rendering stay instant.

**Tech Stack:** React 18, TypeScript, Tailwind CSS 3 (`darkMode: 'class'`), Vite 5, Vitest 2, `fast-check`, Lucide Icons.

**Spec:** `docs/superpowers/specs/2026-11-30-hidden-bugs-proofs-and-enterprise-design.md`

---

### Task 1: Install `fast-check` & Write Failing Property-Based + Regression Tests (TDD Red Phase)
- [ ] Run `npm install -D fast-check`
- [ ] Update `curriculum.json` schema audit test first? No — first write failing property tests in `packages/domain/properties.test.ts` (and update `mastery.test.ts`, `theme.test.ts`, `curriculum.test.ts`) exercising H-01..H-15 + historical regressions U-003..U-027.
- [ ] Run `npm test` and observe expected FAILs confirming all hidden bugs exist in current implementation.

### Task 2: Fix Curriculum Data Bugs (`G4-13` Unsolvable Maze & 14 `bug-hunt` Configs)
- [ ] Fix `G4-13` `max_blocks` from `6` to `8` in `curriculum.json` so BFS minimum steps (`7`) fits cleanly.
- [ ] Populate meaningful, grade-appropriate `bug-hunt` configs (`codeLines`, `prompt`, `language`) across all 14 `bug-hunt` nodes in `curriculum.json`.

### Task 3: Extract & Fix All Pure Domain & Game Engine Modules
- [ ] Fix `packages/domain/mastery.ts` (`processAttempt` H-01, `calculateMasteryPercentage` H-02).
- [ ] Fix `packages/domain/storage.ts` (`createDefaultProgress`, versioned `exportProgressCode`/`importProgressCode` validation H-08).
- [ ] Fix `packages/domain/account.ts` (isolated deep-cloned progress on create H-07).
- [ ] Fix `packages/domain/theme.ts` (`toggleTheme` from `'system'` H-11).
- [ ] Fix `packages/domain/i18n.ts` (`4 Hộp Leitner`, `8 Dạng bài tập`, compact dictionary without dropping test keys H-15).
- [ ] Create `packages/domain/preferences.ts` (real persisted `reducedMotion`, `largeFont`, `soundMuted`, DOM synchronization H-12).
- [ ] Create `packages/domain/streak.ts` (`computeUpdatedStreak` calendar streak logic H-09).
- [ ] Create `packages/domain/curriculumFilter.ts` (pure level/grade/book/search/topic-partition functions).
- [ ] Create `packages/domain/gameEngine.ts` (pure lesson scoring H-03, BranchStory H-04, Maze expand/simulate H-05, SortDrag H-13, LogicPuzzle H-06, BossQuiz H-06, Fisher-Yates H-14, Canvas zero-distance H-13).
- [ ] Run `npm test` and verify ALL property tests PASS (100% Green).

### Task 4: Build Enterprise Design System Tokens, Shared UI Kit & Compact Icons/Canvas
- [ ] Enable `darkMode: 'class'` in `tailwind.config.js` and refine `index.html` title/fonts.
- [ ] Rewrite `src/index.css` with W3C semantic CSS variables (Light & Dark), GPU-safe micro-interaction animations, `--font-scale`, and `[data-reduced-motion="true"]`.
- [ ] Fix `packages/game-core/audio.ts` to integrate persisted mute state via `preferences.ts`.
- [ ] Refactor `src/ThemeContext.tsx` and `src/components/AmbientPixelCanvas.tsx` (fix NaN zero-distance bug, honor `reducedMotion`).
- [ ] Create compact shared UI primitives `src/components/ui.tsx` (`Button`, `Card`, `ModalShell`, `AlertBanner`, `Badge`) replacing brittle duplicated wrappers; remove dead `TeacherDashboardModal.tsx` and `ProgressSyncModal.tsx` after ensuring all features remain accessible from Settings & Header.
- [ ] Compact `PixelIcons.tsx`, `PixelLogo.tsx`, and `PixelMascot.tsx` (support mascot aliases `'tinbot'`, `'cat'`, `'fox'`, `'owl'` fixing H-15 while halving SVG boilerplate).

### Task 5: Enterprise UI Redesign & 50% Codebase Optimization of All Views & Games
- [ ] Refactor `src/components/Header.tsx` (glassmorphic sticky enterprise navbar).
- [ ] Refactor `src/components/TextbookSelector.tsx` (clean token-driven accessible selector).
- [ ] Refactor `src/components/WorldMap.tsx` (Enterprise Bento Telemetry strip with grade mastery %, Next Lesson quick CTA, Ctrl+K `/` search, crisp VietJack/VnDoc TOC & Bento Cards).
- [ ] Refactor `src/components/AboutPage.tsx` (clean Enterprise Showcase, accurate 4 Leitner boxes & fixed mascot IDs).
- [ ] Refactor all Modals (`LessonModal.tsx`, `SettingsModal.tsx`, `AuthModal.tsx`, `UserProfileModal.tsx`, `LeitnerReviewModal.tsx`) using `ModalShell`, unified Light & Dark Mode tokens, working accessibility toggles, and real scoring/config binding.
- [ ] Refactor all 8 interactive exercises in `src/games/` (`SortDragGame`, `BlockMazeGame`, `LogicPuzzleGame`, `TypeRunGame`, `MatchMemoryGame`, `BranchStoryGame`, `BugHuntGame`, `BossQuizGame`) to unified Light/Dark Enterprise styling and fix every game bug.
- [ ] Update `src/App.tsx` (atomic profile/progress sync H-07, daily streak updates H-09, modal keyboard shortcuts & bundle chunking).

### Task 6: Verification, Measure >= 50% Code Reduction, Visual Browser Inspection & Git Commit
- [ ] Run `npm test` (confirm all unit + property tests pass cleanly).
- [ ] Run `npm run build` (`tsc && vite build`, verify 0 errors and optimized chunk sizes).
- [ ] Measure final production LOC (`src/` + `packages/`) and confirm >= 50% reduction vs baseline (`9,880 lines`).
- [ ] Launch preview server and use the `browser` subagent to inspect Light Mode, Dark Mode, LessonModal 5 stages, Interactive Games, Settings accessibility toggles, Search & TOC view, and Auth/Profile flows visually!
- [ ] Update `PLAN.md` (`U-028`), clean temporary files if any, and commit cleanly to Git.
