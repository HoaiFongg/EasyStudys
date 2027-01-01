import React, { useEffect, useState } from 'react';
import { CurriculumNode } from '../../packages/domain/types';
import { getTemplateLabel } from '../../packages/domain/curriculumFilter';
import { computeLessonScore } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { AlertBanner } from './ui';
import { MathText } from './MathText';
import { VisualExampleCard } from './VisualExampleCard';
import { sound } from '../../packages/game-core/audio';
import { ArrowLeft, CheckSquare, Square } from 'lucide-react';
import { SortDragGame } from '../games/SortDragGame';
import { BlockMazeGame } from '../games/BlockMazeGame';
import { LogicPuzzleGame } from '../games/LogicPuzzleGame';
import { TypeRunGame } from '../games/TypeRunGame';
import { MatchMemoryGame } from '../games/MatchMemoryGame';
import { BranchStoryGame } from '../games/BranchStoryGame';
import { BugHuntGame } from '../games/BugHuntGame';
import { BossQuizGame } from '../games/BossQuizGame';
import { MathSolveGame } from '../games/MathSolveGame';
import { MathOrderGame } from '../games/MathOrderGame';

type Step = 'hook' | 'theory' | 'game' | 'practice' | 'recap';

const STEP_ORDER: Step[] = ['hook', 'theory', 'game', 'practice', 'recap'];

function formatLessonHeading(node: CurriculumNode, isEn: boolean): string {
  const match = /-(\d+)$/.exec(node.id);
  const num = match ? Number.parseInt(match[1], 10) : null;
  if (num !== null && Number.isFinite(num)) {
    return `${isEn ? 'Lesson' : 'Bài'} ${num}: ${node.title}`;
  }
  return node.title;
}

export const LessonModal: React.FC<{
  node: CurriculumNode;
  asPage?: boolean;
  onClose: () => void;
  onFinishLesson: (score: number) => void;
}> = ({ node, asPage = false, onClose, onFinishLesson }) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';

  const STEPS: Array<{ id: Step; index: number; label: string }> = [
    { id: 'hook', index: 1, label: isEn ? 'Warm-up' : 'Khởi động' },
    { id: 'theory', index: 2, label: isEn ? 'Theory' : 'Lí thuyết' },
    { id: 'game', index: 3, label: isEn ? 'Interactive' : 'Tương tác' },
    { id: 'practice', index: 4, label: isEn ? 'Practice' : 'Luyện tập' },
    { id: 'recap', index: 5, label: isEn ? 'Remember' : 'Ghi nhớ' },
  ];

  const [step, setStep] = useState<Step>('hook');
  const [completedSteps, setCompletedSteps] = useState<Partial<Record<Step, boolean>>>({});
  const [visitedSteps, setVisitedSteps] = useState<Partial<Record<Step, boolean>>>({ hook: true });
  const [unlockedMaxIdx, setUnlockedMaxIdx] = useState(0);
  const [hookAnswer, setHookAnswer] = useState('');
  const [submittedHookAnswer, setSubmittedHookAnswer] = useState<string | null>(null);
  const [gameScore, setGameScore] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [labDone, setLabDone] = useState<Record<number, boolean>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<number, boolean>>({});
  const [scratchText, setScratchText] = useState('');

  const lesson = node.lesson_data;
  const quizPassed = lesson.quiz.length === 0 || (quizSubmitted && quizScore === 1);
  const stepIdx = STEPS.findIndex((s) => s.id === step);
  const completedCount = STEP_ORDER.filter((s) => completedSteps[s]).length;
  const progressPct = Math.round((completedCount / STEPS.length) * 100);
  const remainingMinutes = Math.max(
    1,
    Math.round(node.estimated_minutes * ((STEPS.length - completedCount) / STEPS.length))
  );
  const finalScore = computeLessonScore(gameScore, quizScore, quizSubmitted, lesson.quiz.length > 0);
  const isPassing = finalScore >= 0.8;

  // Smoothly count up recap score from 0 -> finalScore in ~600ms
  const [displayScorePct, setDisplayScorePct] = useState(0);
  useEffect(() => {
    if (step !== 'recap') return;
    const target = Math.round(finalScore * 100);
    const reduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        document.documentElement.dataset.reducedMotion === 'true');
    if (reduced || target === 0) {
      setDisplayScorePct(target);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const duration = 600;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScorePct(Math.round(eased * target));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [step, finalScore]);
  const labSteps = lesson.practice?.mission?.steps || [];
  const labPct = labSteps.length
    ? Math.round((Object.values(labDone).filter(Boolean).length / labSteps.length) * 100)
    : 100;

  const isStepUnlocked = (idx: number, id: Step) => {
    if (id === 'recap' && !quizPassed) return false;
    return idx <= unlockedMaxIdx;
  };

  const goToStep = (next: Step) => {
    sound.playClick();
    setVisitedSteps((prev) => ({ ...prev, [next]: true }));
    setStep(next);
    if (asPage && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const completeAndAdvance = (current: Step, next: Step, markDone = true) => {
    sound.playClick();
    if (markDone) {
      setCompletedSteps((prev) => ({ ...prev, [current]: true }));
    }
    setVisitedSteps((prev) => ({ ...prev, [current]: true, [next]: true }));
    const nextIdx = STEP_ORDER.indexOf(next);
    setUnlockedMaxIdx((prev) => Math.max(prev, nextIdx));
    setStep(next);
    if (asPage && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleSubmitHook = () => {
    const trimmed = hookAnswer.trim();
    if (!trimmed) return;
    setSubmittedHookAnswer(trimmed);
    completeAndAdvance('hook', 'theory', true);
  };

  const handleSkipHook = () => {
    // Skipped hook is visited, NOT truly completed
    completeAndAdvance('hook', 'theory', false);
  };

  const checkQuiz = () => {
    const correct = lesson.quiz.filter((q, idx) => quizAnswers[idx] === q.answer).length;
    const score = lesson.quiz.length > 0 ? correct / lesson.quiz.length : 1;
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score === 1) {
      sound.playCorrect();
      setCompletedSteps((prev) => ({ ...prev, practice: true }));
      setUnlockedMaxIdx((prev) => Math.max(prev, 4));
    } else {
      sound.playMistake();
    }
  };

  const finish = () => {
    setCompletedSteps((prev) => ({ ...prev, recap: true }));
    if (isPassing) sound.playVictory();
    else sound.playMistake();
    onFinishLesson(finalScore);
  };

  const renderExercise = () => {
    const cfg = lesson.game_config as Record<string, any>;
    switch (node.template) {
      case 'sort-drag': return <SortDragGame config={cfg} onComplete={setGameScore} />;
      case 'block-maze': return <BlockMazeGame config={cfg} onComplete={setGameScore} />;
      case 'logic-puzzle': return <LogicPuzzleGame config={cfg} onComplete={setGameScore} />;
      case 'type-run': return <TypeRunGame config={cfg} onComplete={setGameScore} />;
      case 'match-memory': return <MatchMemoryGame config={cfg} onComplete={setGameScore} />;
      case 'branch-story': return <BranchStoryGame config={cfg} onComplete={setGameScore} />;
      case 'bug-hunt': return <BugHuntGame config={cfg} onComplete={setGameScore} />;
      case 'boss-quiz': return <BossQuizGame config={cfg} quizList={lesson.quiz} onComplete={setGameScore} />;
      case 'math-solve': return <MathSolveGame config={cfg} onComplete={setGameScore} />;
      case 'math-order': return <MathOrderGame config={cfg} onComplete={setGameScore} />;
    }
  };

  const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const headerTitle = formatLessonHeading(node, isEn);
  const canSubmitHook = hookAnswer.trim().length > 0;

  return (
    <div
      className={
        asPage
          ? 'min-h-screen w-full bg-[var(--bg-surface)] text-[var(--text-primary)] flex flex-col'
          : 'fixed inset-0 z-50 bg-[var(--bg-surface)] text-[var(--text-primary)] flex flex-col overflow-hidden'
      }
    >
      {/* Minimal Top Bar + Smooth Progress Line */}
      <header
        className={
          asPage
            ? 'sticky top-0 z-30 shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]'
            : 'shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]'
        }
      >
        <div className="h-14 px-5 sm:px-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="group relative inline-flex items-center gap-2 -ml-2 pl-2 pr-3.5 py-1.5 rounded-full border border-[#114b36]/20 dark:border-emerald-400/25 bg-[#f4f7f5] dark:bg-emerald-500/10 text-sm font-semibold text-[#114b36] dark:text-emerald-300 overflow-hidden whitespace-nowrap shrink-0 cursor-pointer transition-[border-color,box-shadow,transform,color] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#114b36] dark:hover:border-emerald-400 hover:text-white dark:hover:text-[#07241a] hover:shadow-[0_8px_22px_-8px_rgba(17,75,54,0.55)] dark:hover:shadow-[0_8px_22px_-8px_rgba(52,211,153,0.45)] active:scale-[0.96] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114b36]/40 dark:focus-visible:ring-emerald-400/50"
          >
            {/* Sliding emerald fill from right to left (matches "back" direction) */}
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[#114b36] dark:bg-emerald-400 origin-right scale-x-0 will-change-transform transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 motion-reduce:transition-none"
            />
            {/* Circular arrow badge */}
            <span className="relative z-10 inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#114b36]/10 dark:bg-emerald-400/15 will-change-transform transition-all duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-white/20 dark:group-hover:bg-[#07241a]/15 group-hover:-translate-x-0.5 motion-reduce:transition-none">
              <ArrowLeft
                size={14}
                className="will-change-transform transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-0.5 motion-reduce:transition-none"
              />
            </span>
            <span className="relative z-10 tracking-tight will-change-transform transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-0.5 motion-reduce:transition-none">
              {isEn ? 'Back to lessons' : 'Về danh sách bài'}
            </span>
          </button>

          <div className="text-xs sm:text-sm text-[var(--text-secondary)] whitespace-nowrap shrink-0 tabular-nums">
            {isEn ? `About ${remainingMinutes} min left` : `Còn khoảng ${remainingMinutes} phút`}
          </div>
        </div>
        <div
          className="h-[3px] w-full bg-[var(--border-subtle)] overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={isEn ? 'Lesson progress' : 'Tiến độ bài học'}
        >
          <div
            className="h-full bg-[#114b36] dark:bg-emerald-400 transition-[width] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Split Body */}
      <div
        className={
          asPage
            ? 'flex-1 flex flex-col md:flex-row'
            : 'flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden'
        }
      >
        {/* Left Sidebar Navigation: full-height background + sticky 5-step menu */}
        <aside
          className={
            asPage
              ? 'sticky top-[59px] z-20 md:static md:top-auto shrink-0 md:w-[252px] md:self-stretch border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[#f4f7f5] dark:bg-[var(--bg-subtle)] px-3 py-3 md:px-4 md:py-0 overflow-x-auto md:overflow-visible'
              : 'shrink-0 md:w-[252px] border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[#f4f7f5] dark:bg-[var(--bg-subtle)] px-3 py-3 md:px-4 md:py-8 overflow-x-auto md:overflow-y-auto'
          }
        >
          <div className={asPage ? 'md:sticky md:top-[59px] md:py-8' : ''}>
          <nav
            className="relative flex md:flex-col gap-1.5 min-w-max md:min-w-0"
            aria-label={isEn ? 'Lesson steps' : 'Các bước bài học'}
          >
            {/* Sliding active background indicator on desktop */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute left-0 right-0 top-0 h-[44px] rounded-lg bg-[#114b36] transition-transform duration-[220ms] ease-out motion-reduce:transition-none pointer-events-none"
              style={{ transform: `translateY(${stepIdx * 50}px)` }}
            />

            {STEPS.map((s, i) => {
              const active = step === s.id;
              const done = Boolean(completedSteps[s.id]);
              const visitedOnly = Boolean(visitedSteps[s.id]) && !done && !active;
              const unlocked = isStepUnlocked(i, s.id);

              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    goToStep(s.id);
                  }}
                  className={`relative z-10 h-[44px] flex items-center justify-between gap-2 px-4 rounded-lg text-sm text-left whitespace-nowrap transition-colors duration-200 ease-out motion-reduce:transition-none ${
                    active
                      ? 'bg-[#114b36] md:bg-transparent text-white font-bold cursor-pointer'
                      : !unlocked
                        ? 'text-[var(--text-muted)] opacity-55 cursor-not-allowed'
                        : 'text-[var(--text-primary)] hover:bg-[#114b36]/[0.06] dark:hover:bg-white/[0.06] font-medium cursor-pointer'
                  }`}
                >
                  <span>
                    {s.index}. {s.label}
                  </span>
                  {done && !active && (
                    <svg
                      viewBox="0 0 16 16"
                      className="w-3.5 h-3.5 shrink-0 text-[#114b36] dark:text-emerald-400 anim-check-draw"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-label={isEn ? 'Completed' : 'Đã xong'}
                    >
                      <polyline points="3 8.5 6.5 12 13 4.5" />
                    </svg>
                  )}
                  {visitedOnly && (
                    <span
                      className="w-2 h-2 rounded-full bg-[#114b36]/35 dark:bg-emerald-400/45 shrink-0"
                      aria-label={isEn ? 'Visited, not completed' : 'Đã xem, chưa hoàn thành'}
                    />
                  )}
                </button>
              );
            })}
          </nav>
          </div>
        </aside>

        {/* Right Full-Width Content Panel: pinned title + natural page scroll when asPage */}
        <main
          className={
            asPage
              ? 'flex-1 flex flex-col min-w-0 bg-[var(--bg-surface)]'
              : 'flex-1 flex flex-col min-h-0 bg-[var(--bg-surface)]'
          }
        >
          {/* Pinned prominent lesson title (animates once on lesson open; never moves on step change) */}
          <div className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-6 sm:px-10 lg:px-14 pt-7 pb-5">
            <h1 className="anim-lesson-title text-[28px] md:text-[40px] font-extrabold tracking-tight leading-[1.15] text-[#114b36] dark:text-emerald-400">
              <MathText text={headerTitle} />
            </h1>
            <div
              aria-hidden="true"
              className="anim-lesson-title-rule mt-3 h-[3px] w-16 rounded-full bg-[#114b36] dark:bg-emerald-400"
            />
          </div>

          {/* Step content */}
          <div
            className={
              asPage
                ? 'flex-1 px-6 sm:px-10 lg:px-14 py-7 sm:py-9'
                : 'flex-1 overflow-y-auto px-6 sm:px-10 lg:px-14 py-7 sm:py-9'
            }
          >
            <div key={step} className="w-full anim-lesson-step">
              {/* STEP 1: KHỞI ĐỘNG */}
              {step === 'hook' && (
                <div className="space-y-6">
                  <h2 className="text-xl md:text-[24px] font-bold leading-[1.35] text-[var(--text-primary)]">
                    <MathText text={lesson.hook} />
                  </h2>

                  <div className="pl-0 sm:pl-4 space-y-6">
                    <p className="text-[15px] sm:text-base leading-relaxed text-[var(--text-secondary)]">
                      {isEn
                        ? 'Take a moment to think and write what you think—it does not have to be right yet.'
                        : 'Hãy suy nghĩ một chút rồi viết điều em nghĩ, chưa cần đúng.'}
                    </p>

                    {submittedHookAnswer && (
                      <div className="border-l-2 border-[#114b36] dark:border-emerald-400 pl-4 py-1 text-sm sm:text-[15px] text-[var(--text-secondary)]">
                        {isEn ? 'Your submitted answer: ' : 'Câu trả lời đã gửi của em: '}
                        <span className="text-[var(--text-primary)]">{submittedHookAnswer}</span>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <label
                        htmlFor="lesson-hook-answer"
                        className="block text-sm font-medium text-[var(--text-primary)]"
                      >
                        {isEn ? 'Your answer' : 'Câu trả lời của em'}
                      </label>
                      <textarea
                        id="lesson-hook-answer"
                        rows={5}
                        value={hookAnswer}
                        onChange={(e) => setHookAnswer(e.target.value)}
                        placeholder={isEn ? 'I think...' : 'Em nghĩ là...'}
                        className="w-full rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#114b36] dark:focus:border-emerald-400 resize-y transition-colors duration-200 ease-out"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <button
                        type="button"
                        disabled={!canSubmitHook}
                        onClick={handleSubmitHook}
                        className={`min-h-[46px] px-7 rounded-lg text-white text-sm sm:text-[15px] font-bold transition-[opacity,background-color] duration-200 ease-out ${
                          canSubmitHook
                            ? 'bg-[#114b36] hover:bg-[#0D3B2A] opacity-100 cursor-pointer'
                            : 'bg-[#114b36] opacity-40 cursor-not-allowed'
                        }`}
                      >
                        {isEn ? 'Submit' : 'Gửi'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSkipHook}
                        className="text-sm font-medium text-[#114b36] dark:text-emerald-400 underline underline-offset-4 decoration-[#114b36]/50 dark:decoration-emerald-400/50 hover:decoration-[#114b36] dark:hover:decoration-emerald-400 cursor-pointer transition-colors duration-200 ease-out"
                      >
                        {isEn ? 'Skip this question' : 'Bỏ qua câu này'}
                      </button>
                    </div>
                  </div>

                  {node.learning_goals.length > 0 && (
                    <div className="pt-8 mt-8 border-t border-[var(--border-subtle)] space-y-3">
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {isEn ? 'After this lesson, you will' : 'Học xong bài này, em sẽ'}
                      </h3>
                      <ul className="list-disc pl-8 sm:pl-10 space-y-1.5 text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                        {node.learning_goals.map((g, i) => (
                          <li key={i}>
                            <MathText text={g} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: LÍ THUYẾT */}
              {step === 'theory' && (
                <div className="space-y-8">
                  {submittedHookAnswer && (
                    <div className="border-l-2 border-[#114b36] dark:border-emerald-400 pl-4 py-1 text-sm sm:text-[15px] text-[var(--text-secondary)]">
                      {isEn ? 'Your warm-up answer: ' : 'Câu trả lời khởi động của em: '}
                      <span className="text-[var(--text-primary)]">{submittedHookAnswer}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h2 className="text-xl md:text-[24px] font-bold leading-snug text-[var(--text-primary)]">
                      {t('lesson_theory_overview')}
                    </h2>
                    <div className="pl-0 sm:pl-4 text-[15px] sm:text-base leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                      <MathText text={lesson.theory?.overview || lesson.concept.summary} />
                    </div>
                  </div>

                  {lesson.theory?.sections?.map((sec, idx) => (
                    <section key={idx} className="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                      <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                        <MathText text={sec.title} />
                      </h3>
                      <div className="pl-0 sm:pl-5 space-y-3">
                        <div className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                          <MathText text={sec.content} />
                        </div>
                        {sec.visual && (
                          <div className="pt-1">
                            <VisualExampleCard visual={sec.visual} />
                          </div>
                        )}
                        {sec.example && (
                          <AlertBanner type="success" message={`${t('lesson_example_prefix')} ${sec.example}`} />
                        )}
                        {sec.tip && (
                          <AlertBanner type="warning" message={`${t('lesson_tip_prefix')} ${sec.tip}`} />
                        )}
                      </div>
                    </section>
                  ))}

                  {lesson.theory?.worked_examples && lesson.theory.worked_examples.length > 0 && (
                    <section className="pt-6 border-t border-[var(--border-subtle)] space-y-5">
                      <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                        {t('lesson_worked_examples')}
                      </h3>
                      <div className="pl-0 sm:pl-5 space-y-5">
                        {lesson.theory.worked_examples.map((ex, eIdx) => {
                          const revealed = Boolean(openSolutions[eIdx]);
                          return (
                            <div
                              key={eIdx}
                              className="space-y-3 pb-5 border-b border-[var(--border-subtle)] last:border-b-0 last:pb-0"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="text-sm text-[var(--text-secondary)]">
                                    <MathText text={ex.title} />
                                  </div>
                                  <div className="text-[15px] font-medium text-[var(--text-primary)] leading-relaxed">
                                    <MathText text={ex.problem} />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    setOpenSolutions((p) => ({ ...p, [eIdx]: !p[eIdx] }));
                                  }}
                                  className="text-sm font-medium text-[#114b36] dark:text-emerald-400 underline underline-offset-4 shrink-0 text-left cursor-pointer"
                                >
                                  {revealed ? t('lesson_hide_solution') : t('lesson_show_solution')}
                                </button>
                              </div>
                              {ex.visual && <VisualExampleCard visual={ex.visual} />}
                              {revealed && (
                                <div className="anim-lesson-step pl-4 border-l-2 border-[var(--border-strong)] space-y-2 py-1">
                                  {ex.steps.map((st, sIdx) => (
                                    <div
                                      key={sIdx}
                                      className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] anim-lesson-step"
                                      style={{ animationDelay: `${sIdx * 90}ms` }}
                                    >
                                      <span className="mr-1.5 text-[var(--text-primary)]">{sIdx + 1}.</span>
                                      <MathText text={st} />
                                    </div>
                                  ))}
                                  <div className="pt-1 text-sm sm:text-[15px] text-[var(--text-primary)]">
                                    {t('lesson_answer_prefix')} <MathText text={ex.answer} />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {lesson.theory?.memorize && (
                    <section className="pt-6 border-t border-[var(--border-subtle)] space-y-2.5">
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {isEn ? 'Key takeaway' : 'Cần nhớ'}
                      </h3>
                      <div className="ml-0 sm:ml-5 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] bg-[#f4f7f5] dark:bg-[var(--bg-subtle)] rounded-lg px-4 py-3.5">
                        <MathText text={lesson.theory.memorize} />
                      </div>
                    </section>
                  )}

                  <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() => completeAndAdvance('theory', 'game')}
                      className="min-h-[46px] px-7 rounded-lg bg-[#114b36] hover:bg-[#0D3B2A] text-white text-sm sm:text-[15px] font-bold transition-colors duration-200 ease-out cursor-pointer"
                    >
                      {isEn ? 'Continue to interactive' : 'Sang phần tương tác'}
                    </button>
                    <button
                      type="button"
                      onClick={() => goToStep('hook')}
                      className="text-sm font-medium text-[#114b36] dark:text-emerald-400 underline underline-offset-4 cursor-pointer"
                    >
                      {isEn ? 'Back to warm-up' : 'Quay lại khởi động'}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: TƯƠNG TÁC */}
              {step === 'game' && (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-xl md:text-[24px] font-bold leading-snug text-[var(--text-primary)]">
                        {getTemplateLabel(node.template, language)}
                      </h2>
                      <p className="pl-0 sm:pl-4 text-sm sm:text-[15px] text-[var(--text-secondary)]">
                        {t('lesson_auto_grade_hint')}
                      </p>
                    </div>
                    <span className="text-sm font-medium tabular-nums text-[var(--text-secondary)] shrink-0 pt-1">
                      {Math.round(gameScore * 100)}%
                    </span>
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] pl-0 sm:pl-4">
                    {renderExercise()}
                  </div>

                  <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() => completeAndAdvance('game', 'practice', gameScore > 0)}
                      className="min-h-[46px] px-7 rounded-lg bg-[#114b36] hover:bg-[#0D3B2A] text-white text-sm sm:text-[15px] font-bold transition-colors duration-200 ease-out cursor-pointer"
                    >
                      {isEn ? 'Continue to practice' : 'Sang phần luyện tập'}
                    </button>
                    <button
                      type="button"
                      onClick={() => goToStep('theory')}
                      className="text-sm font-medium text-[#114b36] dark:text-emerald-400 underline underline-offset-4 cursor-pointer"
                    >
                      {isEn ? 'Back to theory' : 'Quay lại lí thuyết'}
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: LUYỆN TẬP */}
              {step === 'practice' && (
                <div className="space-y-8">
                  {lesson.practice?.mission && (
                    <section className="space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <h2 className="text-xl md:text-[24px] font-bold leading-snug text-[var(--text-primary)]">
                            <MathText text={lesson.practice.mission.title} />
                          </h2>
                          <p className="pl-0 sm:pl-4 text-sm sm:text-[15px] text-[var(--text-secondary)]">
                            <MathText text={lesson.practice.mission.goal} />
                          </p>
                        </div>
                        <span className="text-sm tabular-nums text-[var(--text-secondary)] shrink-0 pt-1">
                          {labPct}%
                        </span>
                      </div>

                      <div className="pl-0 sm:pl-4">
                        <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                          {labSteps.map((st, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setLabDone((p) => ({ ...p, [idx]: !p[idx] }));
                              }}
                              className="w-full py-3.5 flex items-start gap-3 text-left text-sm sm:text-[15px] cursor-pointer hover:bg-[#f4f7f5]/60 dark:hover:bg-white/[0.03] px-1 transition-colors duration-200 ease-out"
                            >
                              {labDone[idx] ? (
                                <CheckSquare size={18} className="text-[#114b36] dark:text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <Square size={18} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
                              )}
                              <span className={labDone[idx] ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
                                <MathText text={st} />
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}

                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="lesson-scratchpad"
                        className="text-sm font-medium text-[var(--text-primary)]"
                      >
                        {t('lesson_scratch_title')}
                      </label>
                      {scratchText && (
                        <button
                          type="button"
                          onClick={() => setScratchText('')}
                          className="text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 cursor-pointer"
                        >
                          {t('lesson_scratch_clear')}
                        </button>
                      )}
                    </div>
                    <div className="pl-0 sm:pl-4">
                      <textarea
                        id="lesson-scratchpad"
                        rows={3}
                        value={scratchText}
                        onChange={(e) => setScratchText(e.target.value)}
                        placeholder={t('lesson_scratch_placeholder')}
                        className="w-full rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#114b36] dark:focus:border-emerald-400 resize-y transition-colors duration-200 ease-out"
                      />
                    </div>
                  </section>

                  <section className="pt-6 border-t border-[var(--border-subtle)] space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-[var(--text-primary)]">
                        {t('lesson_quiz_title')} ({lesson.quiz.length} {t('lesson_quiz_unit')})
                      </h3>
                      {quizSubmitted && (
                        <span className="text-sm tabular-nums text-[var(--text-secondary)]">
                          {Math.round(quizScore * 100)}%
                        </span>
                      )}
                    </div>

                    <div className="pl-0 sm:pl-4 space-y-6">
                      {lesson.quiz.map((q, qIdx) => {
                        const isQuestionCorrect = quizSubmitted && quizAnswers[qIdx] === q.answer;
                        const canEditQuestion = !quizSubmitted || !isQuestionCorrect;
                        return (
                          <div
                            key={qIdx}
                            className="space-y-3 pb-6 border-b border-[var(--border-subtle)] last:border-b-0 last:pb-0"
                          >
                            <div className="text-[15px] sm:text-base leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                              <span className="font-semibold mr-1.5">
                                {t('lesson_question_prefix')} {qIdx + 1}.
                              </span>
                              <MathText text={q.question} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {q.options.map((opt, oIdx) => {
                                const sel = quizAnswers[qIdx] === oIdx;
                                const cls = quizSubmitted
                                  ? isQuestionCorrect && sel
                                    ? 'border-emerald-600 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                                    : !isQuestionCorrect && sel
                                      ? 'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                      : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                                  : sel
                                    ? 'border-[#114b36] bg-[#114b36]/[0.05] dark:border-emerald-400'
                                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    disabled={!canEditQuestion}
                                    onClick={() => {
                                      if (!canEditQuestion) return;
                                      sound.playClick();
                                      setQuizAnswers((p) => ({ ...p, [qIdx]: oIdx }));
                                      if (quizSubmitted) setQuizSubmitted(false);
                                    }}
                                    className={`min-h-[46px] px-3.5 py-2.5 rounded-lg border-[1.5px] text-left text-sm flex items-start gap-2.5 transition-[color,background-color,border-color] duration-[180ms] ease-out ${canEditQuestion ? 'cursor-pointer' : 'cursor-default'} ${quizSubmitted && !isQuestionCorrect && sel ? 'anim-shake-once' : ''} ${cls}`}
                                  >
                                    <span
                                      className={`w-6 h-6 rounded-md text-xs font-medium flex items-center justify-center shrink-0 ${
                                        sel
                                          ? 'border border-[#114b36] text-[#114b36] dark:border-emerald-400 dark:text-emerald-400'
                                          : 'bg-[#f4f7f5] dark:bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                                      }`}
                                    >
                                      {optionLetters[oIdx] || oIdx + 1}
                                    </span>
                                    <span className="leading-relaxed pt-0.5">
                                      <MathText text={opt} />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            {quizSubmitted && (
                              <div className="anim-reveal-down">
                                <AlertBanner
                                  type={isQuestionCorrect ? 'success' : 'error'}
                                  message={
                                    isQuestionCorrect
                                      ? q.explanation
                                      : isEn
                                        ? 'Incorrect answer. Please choose another option and check again.'
                                        : 'Đáp án chưa đúng. Em hãy chọn lại đáp án khác rồi kiểm tra lại nhé.'
                                  }
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {quizSubmitted && !quizPassed && (
                        <AlertBanner
                          type="warning"
                          message={
                            isEn
                              ? 'Please fix all incorrect answers before continuing to the next step.'
                              : 'Em cần sửa lại các đáp án sai và kiểm tra đạt 100% thì mới được qua phần tiếp theo.'
                          }
                        />
                      )}

                      <div className="pt-2 flex flex-wrap items-center gap-6">
                        {(!quizSubmitted || !quizPassed) ? (
                          <button
                            type="button"
                            onClick={checkQuiz}
                            disabled={Object.keys(quizAnswers).length < lesson.quiz.length}
                            className={`min-h-[46px] px-7 rounded-lg bg-[#114b36] text-white text-sm sm:text-[15px] font-bold transition-[opacity,background-color] duration-200 ease-out ${
                              Object.keys(quizAnswers).length < lesson.quiz.length
                                ? 'opacity-40 cursor-not-allowed'
                                : 'hover:bg-[#0D3B2A] opacity-100 cursor-pointer'
                            }`}
                          >
                            {quizSubmitted ? (isEn ? 'Check again' : 'Kiểm tra lại') : t('lesson_quiz_check')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => completeAndAdvance('practice', 'recap')}
                            className="min-h-[46px] px-7 rounded-lg bg-[#114b36] hover:bg-[#0D3B2A] text-white text-sm sm:text-[15px] font-bold transition-colors duration-200 ease-out cursor-pointer"
                          >
                            {isEn ? 'Continue to summary' : 'Sang phần ghi nhớ'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => goToStep('game')}
                          className="text-sm font-medium text-[#114b36] dark:text-emerald-400 underline underline-offset-4 cursor-pointer"
                        >
                          {isEn ? 'Back to interactive' : 'Quay lại tương tác'}
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* STEP 5: GHI NHỚ */}
              {step === 'recap' && (
                <div className="space-y-8">
                  <div className="space-y-2">
                    <h2 className="text-xl md:text-[24px] font-bold leading-snug text-[var(--text-primary)]">
                      {t('lesson_recap_title')}
                    </h2>
                    <p className="pl-0 sm:pl-4 text-[15px] sm:text-base text-[var(--text-secondary)]">
                      {isPassing ? t('lesson_recap_pass') : t('lesson_recap_fail')}
                    </p>
                  </div>

                  <div className="ml-0 sm:ml-4 bg-[#f4f7f5] dark:bg-[var(--bg-subtle)] rounded-lg px-5 py-4 text-[15px] leading-relaxed text-[var(--text-primary)]">
                    <MathText text={lesson.recap} />
                  </div>

                  {lesson.theory?.memorize && (
                    <div className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {isEn ? 'Key takeaway' : 'Cần nhớ'}
                      </h3>
                      <div className="pl-0 sm:pl-4 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)]">
                        <MathText text={lesson.theory.memorize} />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-6 py-5 border-t border-b border-[var(--border-subtle)] pl-0 sm:pl-4">
                    {[
                      { lbl: t('lesson_stat_exercise'), val: `${Math.round(gameScore * 100)}%` },
                      { lbl: t('lesson_stat_quiz'), val: quizSubmitted ? `${Math.round(quizScore * 100)}%` : t('lesson_quiz_unsubmitted') },
                      { lbl: t('lesson_stat_total'), val: `${displayScorePct}%` },
                    ].map((st) => (
                      <div key={st.lbl}>
                        <div className="text-xs sm:text-sm text-[var(--text-secondary)]">{st.lbl}</div>
                        <div className="text-xl sm:text-2xl font-bold tabular-nums text-[var(--text-primary)] mt-1">
                          {st.val}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={finish}
                      className="min-h-[46px] px-7 rounded-lg bg-[#114b36] hover:bg-[#0D3B2A] text-white text-sm sm:text-[15px] font-bold transition-colors duration-200 ease-out cursor-pointer"
                    >
                      {isPassing ? t('lesson_cta_pass') : t('lesson_cta_save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => goToStep('practice')}
                      className="text-sm font-medium text-[#114b36] dark:text-emerald-400 underline underline-offset-4 cursor-pointer"
                    >
                      {isEn ? 'Back to practice' : 'Quay lại luyện tập'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
