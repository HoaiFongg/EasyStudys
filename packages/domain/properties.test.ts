import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import curriculumData from '../../src/data/informatics.curriculum.json';
import mathCurriculumData from '../../src/data/math.curriculum.json';
import { LeitnerManager } from './mastery';
import { LocalStorageAdapter, createDefaultProgress } from './storage';
import { AccountManager, AVATAR_OPTIONS, resolveMascotId } from './account';
import { ThemeManager, ThemeMode } from './theme';
import { TRANSLATIONS, t, TranslationKey } from './i18n';
import { PreferencesManager } from './preferences';
import { computeUpdatedStreak } from './streak';
import {
  filterAndGroupNodes,
  getFirstLessonOfGrade,
  getGradesForLevel,
  getNodeLockState,
  getSchoolLevelForGrade,
  countByTextbook,
  isNodeLocked,
} from './curriculumFilter';
import {
  computeLessonScore,
  scoreBranchStory,
  scoreSortDrag,
  expandMazeCommands,
  simulateMaze,
  evaluateLogicPuzzle,
  evaluateBossHit,
  shuffleFisherYates,
  computeRepelOffset,
  normalizeMathAnswer,
  scoreMathSolve,
  scoreMathOrder,
} from './gameEngine';
import {
  SUBJECT_CATALOG,
  getSubjectMeta,
  clampGradeForSubject,
  inferSubjectFromNodeId,
  getSubjectMasteryStats,
  defaultGradeForLevel,
  loadLocalizedSubjectCurriculum,
} from './subjects';
import { CurriculumNode, Grade, NodeMasteryRecord, SubjectId } from './types';

describe('Property Tests: Hidden Bugs (H-01..H-15) & Past Regressions (U-003..U-027)', () => {
  beforeEach(() => {
    AccountManager.clearAll();
  });

  // H-01: Failed attempts MUST NEVER auto-complete a new node or award phantom stars
  it('[H-01] LeitnerManager.processAttempt preserves invariants on arbitrary scores', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 12 }),
        fc.double({ min: -5, max: 5, noNaN: true }),
        fc.integer({ min: 1_000_000, max: 9_000_000_000 }),
        (nodeId, rawScore, now) => {
          const initial = LeitnerManager.createInitialRecord(nodeId);
          const next = LeitnerManager.processAttempt(initial, rawScore, now);

          expect(next.box).toBeGreaterThanOrEqual(1);
          expect(next.box).toBeLessThanOrEqual(4);
          expect(next.bestScore).toBeGreaterThanOrEqual(0);
          expect(next.bestScore).toBeLessThanOrEqual(1);

          if (rawScore < 0.8) {
            expect(next.isCompleted).toBe(false);
            expect(next.stars).toBe(0);
            expect(next.box).toBe(1);
            expect(next.consecutiveSuccess).toBe(0);
          } else {
            expect(next.isCompleted).toBe(true);
            expect(next.stars).toBeGreaterThanOrEqual(1);
            expect(next.stars).toBeLessThanOrEqual(3);
            expect(next.box).toBe(2);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // H-02: Mastery percentage MUST be 0% if no nodes completed, bounded in [0, 100], and scoped to target IDs
  it('[H-02] calculateMasteryPercentage ignores uncompleted & cross-grade records', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 2, maxLength: 8 }), { minLength: 1, maxLength: 10 }),
        fc.integer({ min: -5, max: 20 }),
        (ids, totalNodes) => {
          const uniqueIds = [...new Set(ids)];
          const uncompleted: Record<string, NodeMasteryRecord> = {};
          uniqueIds.forEach((id) => {
            uncompleted[id] = LeitnerManager.createInitialRecord(id);
          });

          // Property 1: 0 completed records => always 0%
          expect(LeitnerManager.calculateMasteryPercentage(uncompleted, totalNodes)).toBe(0);

          // Property 2: Scoped filtering isolates other grades
          const foreignCompleted: Record<string, NodeMasteryRecord> = {
            'FOREIGN-99': {
              ...LeitnerManager.createInitialRecord('FOREIGN-99'),
              box: 4,
              isCompleted: true,
            },
          };
          expect(
            LeitnerManager.calculateMasteryPercentage(foreignCompleted, uniqueIds.length, uniqueIds)
          ).toBe(0);

          // Property 3: Output is always finite integer in [0, 100]
          const res = LeitnerManager.calculateMasteryPercentage(foreignCompleted, totalNodes);
          expect(Number.isInteger(res)).toBe(true);
          expect(res).toBeGreaterThanOrEqual(0);
          expect(res).toBeLessThanOrEqual(100);
        }
      ),
      { numRuns: 100 }
    );
  });

  // H-03: Lesson score aggregation MUST NOT grant free 0.8 when exercises are skipped or failed
  it('[H-03] computeLessonScore bounds in [0, 1] without fake 0.8 floor', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1, max: 2, noNaN: true }),
        fc.double({ min: -1, max: 2, noNaN: true }),
        fc.boolean(),
        fc.boolean(),
        (gameScore, quizScore, quizSubmitted, hasQuiz) => {
          const score = computeLessonScore(gameScore, quizScore, quizSubmitted, hasQuiz);
          expect(Number.isFinite(score)).toBe(true);
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(1);

          if (gameScore <= 0 && (!quizSubmitted || quizScore <= 0)) {
            expect(score).toBe(0);
          }
          if (gameScore <= 0 && !quizSubmitted) {
            expect(score).toBeLessThan(0.8);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // H-04: BranchStory score MUST NEVER exceed 1.0 (fixes double-counting final step)
  it('[H-04] scoreBranchStory stays strictly within [0, 1] for any scenario outcomes', () => {
    fc.assert(
      fc.property(fc.array(fc.boolean(), { minLength: 0, maxLength: 15 }), (outcomes) => {
        const s = scoreBranchStory(outcomes);
        expect(Number.isFinite(s)).toBe(true);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(1);
        if (outcomes.length > 0 && outcomes.every(Boolean)) {
          expect(s).toBe(1);
        }
      }),
      { numRuns: 100 }
    );
  });

  // H-05: Maze command expansion & simulation stay within grid bounds & never drop consecutive repeat_2 silently
  it('[H-05] expandMazeCommands & simulateMaze keep robot inside bounds & off walls', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('forward', 'turn_left', 'turn_right', 'repeat_2') as fc.Arbitrary<'forward' | 'turn_left' | 'turn_right' | 'repeat_2'>, {
          minLength: 0,
          maxLength: 10,
        }),
        (cmds) => {
          const expanded = expandMazeCommands(cmds);
          expect(expanded.every((c) => c === 'forward' || c === 'turn_left' || c === 'turn_right')).toBe(true);

          const res = simulateMaze(
            {
              gridSize: 4,
              start: { x: 0, y: 0, dir: 'E' },
              target: { x: 3, y: 3 },
              walls: [{ x: 1, y: 0 }, { x: 2, y: 2 }],
            },
            cmds
          );
          for (const st of res.trace) {
            expect(st.x).toBeGreaterThanOrEqual(0);
            expect(st.x).toBeLessThan(4);
            expect(st.y).toBeGreaterThanOrEqual(0);
            expect(st.y).toBeLessThan(4);
            expect(st.x === 1 && st.y === 0).toBe(false);
            expect(st.x === 2 && st.y === 2).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // H-06 & H-13: SortDrag, LogicPuzzle, BossQuiz, Shuffle, Canvas zero-distance mathematical safety
  it('[H-06/H-13/H-14] Game math & canvas offset stay finite and preserve algebraic invariants', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ id: fc.string({ minLength: 1, maxLength: 5 }), group: fc.constantFrom('a', 'b') }), {
          minLength: 0,
          maxLength: 8,
        }),
        (items) => {
          const s = scoreSortDrag(items, {});
          expect(Number.isFinite(s)).toBe(true);
          expect(s).toBeGreaterThanOrEqual(0);
          expect(s).toBeLessThanOrEqual(1);
        }
      ),
      { numRuns: 50 }
    );

    fc.assert(
      fc.property(fc.integer({ min: 0, max: 15 }), (val) => {
        const weights = [8, 4, 2, 1];
        const bits = weights.map((w) => ((val & w) > 0 ? 1 : 0));
        expect(evaluateLogicPuzzle(bits, weights)).toBe(val);
      })
    );

    fc.assert(
      fc.property(
        fc.integer({ min: 10, max: 500 }),
        fc.integer({ min: 1, max: 20 }),
        fc.integer({ min: 0, max: 20 }),
        (maxHp, qCount, correctCount) => {
          const cappedCorrect = Math.min(qCount, correctCount);
          const res = evaluateBossHit(maxHp, qCount, cappedCorrect);
          expect(res.bossHp).toBeGreaterThanOrEqual(0);
          expect(res.bossHp).toBeLessThanOrEqual(maxHp);
          expect(res.score).toBeGreaterThanOrEqual(0);
          expect(res.score).toBeLessThanOrEqual(1);
        }
      ),
      { numRuns: 100 }
    );

    fc.assert(
      fc.property(fc.array(fc.integer(), { minLength: 0, maxLength: 20 }), (arr) => {
        const shuffled = shuffleFisherYates(arr);
        expect(shuffled.length).toBe(arr.length);
        expect([...shuffled].sort((a, b) => a - b)).toEqual([...arr].sort((a, b) => a - b));
      }),
      { numRuns: 100 }
    );

    fc.assert(
      fc.property(
        fc.double({ min: -2000, max: 2000, noNaN: true }),
        fc.double({ min: -2000, max: 2000, noNaN: true }),
        (x, y) => {
          const same = computeRepelOffset(x, y, x, y);
          expect(Number.isFinite(same.rx)).toBe(true);
          expect(Number.isFinite(same.ry)).toBe(true);
          expect(Number.isFinite(same.extraAlpha)).toBe(true);
        }
      ),
      { numRuns: 50 }
    );
  });

  // H-07 & H-08: Isolated storage/account cloning & adversarial backup code fuzzing
  it('[H-07/H-08/U-008] Storage round-trip preserves fields & rejects/sanitizes malformed payloads without mutation leaks', () => {
    const p1 = createDefaultProgress(3);
    const p2 = createDefaultProgress(3);
    p1.mastery['G3-01'] = LeitnerManager.createInitialRecord('G3-01');
    p1.unlockedBadges.push('extra');
    expect(p2.mastery['G3-01']).toBeUndefined();
    expect(p2.unlockedBadges).toEqual(['welcome_badge']);

    fc.assert(
      fc.property(
        fc.constantFrom(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) as fc.Arbitrary<Grade>,
        fc.constantFrom<SubjectId>('informatics', 'math'),
        fc.integer({ min: 0, max: 100000 }),
        fc.integer({ min: 1, max: 365 }),
        (grade, subject, xp, streakDays) => {
          const state = createDefaultProgress(grade, subject);
          state.xp = xp;
          state.streakDays = streakDays;
          const code = LocalStorageAdapter.exportProgressCode(state);
          const imported = LocalStorageAdapter.importProgressCode(code, createDefaultProgress(3));
          expect(imported).not.toBeNull();
          expect(imported?.selectedGrade).toBe(grade);
          expect(imported?.selectedSubject).toBe(subject);
          expect(imported?.xp).toBe(xp);
          expect(imported?.streakDays).toBe(streakDays);
        }
      ),
      { numRuns: 50 }
    );

    // Adversarial fuzzing payload: invalid grade 999 or 0, negative XP, array mastery
    const hostileCode = btoa(JSON.stringify({ g: 0, xp: -500, s: -2, m: ['bad'], b: 'not-array' }));
    const sanitized = LocalStorageAdapter.importProgressCode(hostileCode, createDefaultProgress(5));
    if (sanitized !== null) {
      expect(sanitized.selectedGrade).toBeGreaterThanOrEqual(1);
      expect(sanitized.selectedGrade).toBeLessThanOrEqual(12);
      expect(sanitized.selectedSubject).toBe('informatics');
      expect(sanitized.xp).toBeGreaterThanOrEqual(0);
      expect(sanitized.streakDays).toBeGreaterThanOrEqual(1);
      expect(Array.isArray(sanitized.mastery)).toBe(false);
    }
  });

  // H-09: Streak computation invariant
  it('[H-09] computeUpdatedStreak increments on +1 day, keeps on same day, resets on gap >= 2', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100 }), (streak) => {
        expect(computeUpdatedStreak(streak, '2026-11-29', '2026-11-29')).toBe(streak);
        expect(computeUpdatedStreak(streak, '2026-11-29', '2026-11-30')).toBe(streak + 1);
        expect(computeUpdatedStreak(streak, '2026-11-27', '2026-11-30')).toBe(1);
        expect(computeUpdatedStreak(streak, 'invalid', '2026-11-30')).toBe(1);
      }),
      { numRuns: 50 }
    );
  });

  // H-11 & U-014/U-015: Theme toggle always flips effective theme on FIRST call even from 'system'
  it('[H-11/U-014] ThemeManager.toggleTheme flips effectiveTheme immediately from any state', () => {
    const modes: ThemeMode[] = ['dark', 'light', 'system'];
    for (const m of modes) {
      const before = ThemeManager.getEffectiveTheme(m);
      const next = ThemeManager.toggleTheme(m);
      const after = ThemeManager.getEffectiveTheme(next);
      expect(after).not.toBe(before);
    }
  });

  // H-12: Accessibility, sound & textbook preferences persist cleanly (defaulting textbook to 'kntt')
  it('[H-12] PreferencesManager persists reducedMotion, largeFont, soundMuted & selectedTextbook cleanly', () => {
    expect(PreferencesManager.getPreferences().selectedTextbook).toBe('kntt');

    fc.assert(
      fc.property(
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.constantFrom<'all' | 'kntt' | 'canhdieu' | 'ctst'>('all', 'kntt', 'canhdieu', 'ctst'),
        (rm, lf, sm, book) => {
          PreferencesManager.setReducedMotion(rm);
          PreferencesManager.setLargeFont(lf);
          PreferencesManager.setSoundMuted(sm);
          PreferencesManager.setSelectedTextbook(book);
          expect(PreferencesManager.getPreferences()).toEqual({
            reducedMotion: rm,
            largeFont: lf,
            soundMuted: sm,
            selectedTextbook: book,
          });
        }
      )
    );

    // Corrupted/invalid textbook value falls back safely to default 'kntt'
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('easytin_preferences_v1', JSON.stringify({ selectedTextbook: 'invalid_book' }));
      expect(PreferencesManager.getPreferences().selectedTextbook).toBe('kntt');
    }
  });

  // U-005, U-009, U-022, U-026, H-15: i18n parity, pedagogical compliance, mascot resolution, 4 Leitner boxes
  it('[U-005/U-009/U-022/U-026/H-15] Translations have strict parity, zero forbidden terms & accurate 4 Leitner boxes', () => {
    const viKeys = Object.keys(TRANSLATIONS.vi) as TranslationKey[];
    const enKeys = Object.keys(TRANSLATIONS.en) as TranslationKey[];
    expect(new Set(enKeys)).toEqual(new Set(viKeys));

    for (const key of viKeys) {
      const viVal = t(key, 'vi');
      const enVal = t(key, 'en');
      expect(viVal.length).toBeGreaterThan(0);
      expect(enVal.length).toBeGreaterThan(0);
      expect(/thông\s*tư|32\/2018/i.test(viVal)).toBe(false);
      expect(/5\s*(hộp|box).*leitner|leitner.*5\s*hộp/i.test(viVal)).toBe(false);
      expect(/5-box\s*leitner/i.test(enVal)).toBe(false);
    }

    const mascotIds = [...AVATAR_OPTIONS.map((a) => a.id), 'tinbot', 'cat', 'owl', 'fox'];
    for (const id of mascotIds) {
      const resolved = resolveMascotId(id);
      expect(AVATAR_OPTIONS.some((a) => a.id === resolved)).toBe(true);
    }
  });

  // U-007, U-012, U-019, U-021, U-027: Curriculum filter + search + topic grouping is an exact partition
  it('[U-007/U-021/U-027] filterAndGroupNodes forms an exact lossless partition of filtered nodes', () => {
    const nodes = curriculumData.nodes as CurriculumNode[];
    fc.assert(
      fc.property(
        fc.constantFrom(3, 4, 5, 6, 7, 8, 9, 10, 11, 12) as fc.Arbitrary<Grade>,
        fc.constantFrom('all', 'kntt', 'canhdieu', 'ctst') as fc.Arbitrary<'all' | 'kntt' | 'canhdieu' | 'ctst'>,
        fc.constantFrom('', 'máy tính', 'thuật toán', 'python', 'G7', 'Mạng', 'zzzz_nonexistent'),
        (grade, book, query) => {
          const { filteredNodes, groupedNodes } = filterAndGroupNodes(nodes, grade, book, query);
          const flattened = groupedNodes.flatMap((g) => g.items);

          expect(flattened.length).toBe(filteredNodes.length);
          expect(new Set(flattened.map((n) => n.id)).size).toBe(filteredNodes.length);

          for (const n of filteredNodes) {
            expect(n.grade).toBe(grade);
            if (book !== 'all') {
              expect(Boolean(n.textbook_mapping?.[book])).toBe(true);
            }
          }

          const counts = countByTextbook(nodes, grade);
          expect(counts.all).toBe(nodes.filter((n) => n.grade === grade).length);
          expect(counts.kntt).toBeLessThanOrEqual(counts.all);

          const lvl = getSchoolLevelForGrade(grade);
          expect(['elementary', 'middle', 'high']).toContain(lvl);
        }
      ),
      { numRuns: 50 }
    );
  });

  // Multi-Subject Registry & Grade 1-12 Support
  it('[Multi-Subject] clampGradeForSubject & getGradesForLevel respect subject bounds', () => {
    expect(SUBJECT_CATALOG.map((s) => s.id)).toEqual(['informatics', 'math', 'intl-informatics']);

    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 12 }) as fc.Arbitrary<Grade>,
        fc.constantFrom<SubjectId>('informatics', 'math', 'intl-informatics'),
        (grade, subject) => {
          const meta = getSubjectMeta(subject);
          const clamped = clampGradeForSubject(grade, subject);
          expect(meta.availableGrades).toContain(clamped);
          if (meta.availableGrades.includes(grade)) {
            expect(clamped).toBe(grade);
          }

          const elemGrades = getGradesForLevel('elementary', meta.availableGrades);
          if (subject === 'math') {
            expect(elemGrades).toEqual([1, 2, 3, 4, 5]);
          } else {
            expect(elemGrades).toEqual([3, 4, 5]);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Math Scoring Engines: normalization & bounded finite scoring [0, 1]
  it('[MathEngine] normalizeMathAnswer, scoreMathSolve & scoreMathOrder enforce [0, 1] invariants', () => {
    expect(normalizeMathAnswer(' 0,5 ')).toBe('0.5');
    expect(normalizeMathAnswer(' 2 X + 1 ')).toBe('2x+1');
    expect(normalizeMathAnswer('3/4')).toBe('3/4');
    expect(normalizeMathAnswer('12.50')).toBe('12.50');

    expect(scoreMathSolve([], {})).toBe(0);
    expect(scoreMathOrder([], [])).toBe(0);

    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 6 }),
            answer: fc.constantFrom('5', '0.5', '1/2', 'x=3', '12', '-4'),
          }),
          { minLength: 1, maxLength: 6 }
        ),
        (rawSteps) => {
          const seen = new Set<string>();
          const steps = rawSteps.filter((s) => {
            if (seen.has(s.id)) return false;
            seen.add(s.id);
            return true;
          });
          if (steps.length === 0) return;

          const exactAnswers: Record<string, string> = {};
          const commaAnswers: Record<string, string> = {};
          steps.forEach((s) => {
            exactAnswers[s.id] = s.answer;
            commaAnswers[s.id] = ` ${s.answer.replace('.', ',').toUpperCase()} `;
          });

          expect(scoreMathSolve(steps, exactAnswers)).toBe(1);
          expect(scoreMathSolve(steps, commaAnswers)).toBe(1);
          expect(scoreMathSolve(steps, {})).toBe(0);
        }
      ),
      { numRuns: 100 }
    );

    fc.assert(
      fc.property(fc.uniqueArray(fc.string({ minLength: 1, maxLength: 5 }), { minLength: 1, maxLength: 8 }), (expected) => {
        expect(scoreMathOrder(expected, expected)).toBe(1);
        const reversed = [...expected].reverse();
        const revScore = scoreMathOrder(reversed, expected);
        expect(Number.isFinite(revScore)).toBe(true);
        expect(revScore).toBeGreaterThanOrEqual(0);
        expect(revScore).toBeLessThanOrEqual(1);
      }),
      { numRuns: 100 }
    );
  });

  // Home Hub Subject Mastery Stats & Quick Level Jump Invariants
  it('[HomeHub] inferSubjectFromNodeId, getSubjectMasteryStats & defaultGradeForLevel enforce bounds', () => {
    expect(inferSubjectFromNodeId('M1-01')).toBe('math');
    expect(inferSubjectFromNodeId('M12-12')).toBe('math');
    expect(inferSubjectFromNodeId('G3-01')).toBe('informatics');
    expect(inferSubjectFromNodeId('G12-15')).toBe('informatics');
    expect(getSubjectMeta('informatics').totalLessons).toBe(137);
    expect(getSubjectMeta('math').totalLessons).toBe(144);

    expect(defaultGradeForLevel('elementary', 'math')).toBe(1);
    expect(defaultGradeForLevel('elementary', 'informatics')).toBe(3);
    expect(defaultGradeForLevel('middle', 'math')).toBe(6);
    expect(defaultGradeForLevel('high', 'informatics')).toBe(10);

    fc.assert(
      fc.property(
        fc.dictionary(
          fc.constantFrom('M1-01', 'M5-08', 'M12-12', 'G3-01', 'G7-04', 'G12-15', 'UNKNOWN-9'),
          fc.record({
            nodeId: fc.constantFrom('M1-01', 'G3-01'),
            box: fc.integer({ min: -5, max: 10 }) as fc.Arbitrary<1 | 2 | 3 | 4>,
            consecutiveSuccess: fc.integer({ min: 0, max: 10 }),
            stars: fc.integer({ min: -2, max: 9 }),
            bestScore: fc.double({ min: 0, max: 1, noNaN: true }),
            lastReviewedAt: fc.integer({ min: 0, max: 1_000_000 }),
            nextDueAt: fc.integer({ min: 0, max: 1_000_000 }),
            attemptsCount: fc.integer({ min: 0, max: 10 }),
            isCompleted: fc.boolean(),
          })
        ) as fc.Arbitrary<Record<string, NodeMasteryRecord>>,
        fc.constantFrom<SubjectId>('informatics', 'math'),
        (mastery, subjectId) => {
          const stats = getSubjectMasteryStats(mastery, subjectId);
          const expectedTotal = getSubjectMeta(subjectId).totalLessons;
          expect(stats.total).toBe(expectedTotal);
          expect(stats.completed).toBeGreaterThanOrEqual(0);
          expect(stats.completed).toBeLessThanOrEqual(stats.total);
          expect(stats.masteryPct).toBeGreaterThanOrEqual(0);
          expect(stats.masteryPct).toBeLessThanOrEqual(100);
          expect(stats.totalStars).toBeGreaterThanOrEqual(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Grade-entry unlock policy: First lesson of every grade is always unlocked (all levels open),
  // while subsequent lessons in a grade require completing Lesson 1 + same-grade prerequisites.
  it('[GradeUnlock] getNodeLockState enforces Lesson 1 gate while allowing all grades/levels', () => {
    const infoNodes = curriculumData.nodes as CurriculumNode[];
    const mathNodes = mathCurriculumData.nodes as CurriculumNode[];

    for (const nodes of [infoNodes, mathNodes]) {
      const grades = [...new Set(nodes.map((n) => n.grade as Grade))];
      for (const grade of grades) {
        const gradeNodes = nodes.filter((n) => n.grade === grade);
        const first = getFirstLessonOfGrade(gradeNodes, grade);
        expect(first).toBeDefined();

        // Empty mastery: first lesson MUST be unlocked (even with cross-grade prerequisites),
        // and all later lessons in that grade MUST be locked with reason 'first-lesson'.
        expect(isNodeLocked(first!, gradeNodes, {})).toBe(false);
        for (const node of gradeNodes.slice(1)) {
          const state = getNodeLockState(node, gradeNodes, {});
          expect(state.locked).toBe(true);
          expect(state.reason).toBe('first-lesson');
        }

        // After completing ONLY the first lesson, no cross-grade prereq blocks reachability:
        // every subsequent lesson with only first-lesson or empty same-grade prereqs unlocks immediately.
        const afterFirstMastery: Record<string, NodeMasteryRecord> = {
          [first!.id]: {
            ...LeitnerManager.createInitialRecord(first!.id),
            isCompleted: true,
          },
        };
        const unlockedAfterFirst = gradeNodes
          .slice(1)
          .filter((n) => !isNodeLocked(n, gradeNodes, afterFirstMastery));
        expect(unlockedAfterFirst.length).toBeGreaterThan(0);

        // Full reachability simulation from Lesson 1 alone (ignoring lower grades)
        const simMastery: Record<string, NodeMasteryRecord> = {};
        let progress = true;
        while (progress) {
          progress = false;
          for (const node of gradeNodes) {
            if (simMastery[node.id]?.isCompleted) continue;
            if (!isNodeLocked(node, gradeNodes, simMastery)) {
              simMastery[node.id] = {
                ...LeitnerManager.createInitialRecord(node.id),
                isCompleted: true,
              };
              progress = true;
            }
          }
        }
        expect(Object.keys(simMastery).length).toBe(gradeNodes.length);
      }
    }

    // Property test: arbitrary subset mastery never unlocks non-first lessons if Lesson 1 is incomplete,
    // and first lesson remains unlocked under shuffled grade orderings and cross-grade prerequisites.
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 12 }),
        fc.array(fc.integer({ min: 1, max: 6 }), { minLength: 2, maxLength: 6 }),
        fc.boolean(),
        (gradeVal, rawNums, firstCompleted) => {
          const grade = gradeVal as Grade;
          const nums = [...new Set(rawNums)].sort((a, b) => a - b);
          if (nums.length < 2) return;

          const syntheticNodes: CurriculumNode[] = nums.map((num, idx) => ({
            id: `M${grade}-${String(num).padStart(2, '0')}`,
            world_id: 'w1',
            grade,
            title: `Lesson ${num}`,
            standard_domain: 'Math',
            template: 'boss-quiz',
            // Inject a cross-grade prerequisite on Lesson 1 to ensure it never locks grade entry
            prerequisites: idx === 0 ? [`M${Math.max(1, grade - 1)}-99`] : idx === nums.length - 1 ? [`M${grade}-${String(nums[0]).padStart(2, '0')}`] : [],
            estimated_minutes: 5,
            learning_goals: [],
            lesson_data: {
              hook: '',
              concept: { summary: '', key_points: [] },
              game_config: {},
              quiz: [],
              recap: '',
            },
          }));

          const mastery: Record<string, NodeMasteryRecord> = {};
          if (firstCompleted) {
            mastery[syntheticNodes[0].id] = {
              ...LeitnerManager.createInitialRecord(syntheticNodes[0].id),
              isCompleted: true,
            };
          }

          // Shuffled input order still identifies lowest numeric lesson ID as the grade gate
          const reversed = [...syntheticNodes].reverse();
          expect(isNodeLocked(syntheticNodes[0], reversed, mastery)).toBe(false);

          for (const later of syntheticNodes.slice(1)) {
            const state = getNodeLockState(later, reversed, mastery);
            if (!firstCompleted) {
              expect(state.locked).toBe(true);
              expect(state.reason).toBe('first-lesson');
            } else {
              expect(state.locked).toBe(false);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Bilingual curriculum translation integrity: English mode covers worlds, titles, theory,
  // worked examples, quizzes, and game prompts while preserving IDs and gradable answers.
  it('[i18nCurriculum] loadLocalizedSubjectCurriculum translates Informatics, Math & IC3 EN completely', async () => {
    for (const subject of ['informatics', 'math', 'intl-informatics'] as SubjectId[]) {
      const viCurr = await loadLocalizedSubjectCurriculum(subject, 'vi');
      const enCurr = await loadLocalizedSubjectCurriculum(subject, 'en');

      expect(enCurr.worlds.length).toBe(viCurr.worlds.length);
      expect(enCurr.nodes.length).toBe(viCurr.nodes.length);

      const viRegex = /[\u0102-\u0111\u01A0-\u01B0\u1EA0-\u1EF9]/;

      for (let i = 0; i < enCurr.worlds.length; i++) {
        expect(enCurr.worlds[i].name).not.toBe(viCurr.worlds[i].name);
        expect(enCurr.worlds[i].description).not.toBe(viCurr.worlds[i].description);
      }

      for (let i = 0; i < enCurr.nodes.length; i++) {
        const viNode = viCurr.nodes[i];
        const enNode = enCurr.nodes[i];
        expect(enNode.id).toBe(viNode.id);
        expect(enNode.grade).toBe(viNode.grade);
        expect(enNode.template).toBe(viNode.template);
        expect(enNode.prerequisites).toEqual(viNode.prerequisites);

        if (viRegex.test(viNode.title)) expect(enNode.title).not.toBe(viNode.title);
        if (viRegex.test(viNode.standard_domain)) expect(enNode.standard_domain).not.toBe(viNode.standard_domain);
        if (viRegex.test(viNode.lesson_data.hook)) expect(enNode.lesson_data.hook).not.toBe(viNode.lesson_data.hook);
        if (viRegex.test(viNode.lesson_data.recap)) expect(enNode.lesson_data.recap).not.toBe(viNode.lesson_data.recap);
        if (viRegex.test(viNode.lesson_data.concept.summary)) {
          expect(enNode.lesson_data.concept.summary).not.toBe(viNode.lesson_data.concept.summary);
        }

        const viOverview = viNode.lesson_data.theory?.overview || '';
        const enOverview = enNode.lesson_data.theory?.overview || '';
        if (viRegex.test(viOverview)) expect(enOverview).not.toBe(viOverview);

        const viSections = viNode.lesson_data.theory?.sections || [];
        const enSections = enNode.lesson_data.theory?.sections || [];
        expect(enSections.length).toBe(viSections.length);
        for (let s = 0; s < viSections.length; s++) {
          if (viRegex.test(viSections[s].title)) expect(enSections[s].title).not.toBe(viSections[s].title);
          if (viRegex.test(viSections[s].content)) expect(enSections[s].content).not.toBe(viSections[s].content);
        }

        const viExamples = viNode.lesson_data.theory?.worked_examples || [];
        const enExamples = enNode.lesson_data.theory?.worked_examples || [];
        expect(enExamples.length).toBe(viExamples.length);
        for (let ex = 0; ex < viExamples.length; ex++) {
          if (viRegex.test(viExamples[ex].title)) expect(enExamples[ex].title).not.toBe(viExamples[ex].title);
          if (viRegex.test(viExamples[ex].problem)) expect(enExamples[ex].problem).not.toBe(viExamples[ex].problem);
          const ansOutsideMath = viExamples[ex].answer.replace(/\$[^$]*\$/g, '');
          if (viRegex.test(ansOutsideMath)) expect(enExamples[ex].answer).not.toBe(viExamples[ex].answer);
        }

        // Gradable numeric/algebraic answers inside game_config.steps MUST remain identical
        const viSteps = (viNode.lesson_data.game_config?.steps as Array<{ answer?: string }> | undefined) || [];
        const enSteps = (enNode.lesson_data.game_config?.steps as Array<{ answer?: string }> | undefined) || [];
        expect(enSteps.map((s) => s.answer)).toEqual(viSteps.map((s) => s.answer));
      }
    }
  });
});
