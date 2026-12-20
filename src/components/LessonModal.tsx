import React, { useState } from 'react';
import { CurriculumNode } from '../../packages/domain/types';
import { getTemplateLabel } from '../../packages/domain/curriculumFilter';
import { computeLessonScore } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from './ui';
import { MathText } from './MathText';
import { VisualExampleCard } from './VisualExampleCard';
import { sound } from '../../packages/game-core/audio';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckSquare,
  Clock,
  Eye,
  HelpCircle,
  Laptop,
  PenTool,
  Send,
  Sparkles,
  Square,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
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

export const LessonModal: React.FC<{
  node: CurriculumNode;
  onClose: () => void;
  onFinishLesson: (score: number) => void;
}> = ({ node, onClose, onFinishLesson }) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';

  const STEPS: Array<{ id: Step; index: number; label: string; shortLabel: string; Icon: React.ElementType }> = [
    { id: 'hook', index: 1, label: isEn ? 'Warm-up' : 'Khởi động', shortLabel: t('lesson_step_hook_short'), Icon: Target },
    { id: 'theory', index: 2, label: isEn ? 'Theory' : 'Lí thuyết', shortLabel: t('lesson_step_theory_short'), Icon: BookOpen },
    { id: 'game', index: 3, label: isEn ? 'Interactive' : 'Tương tác', shortLabel: t('lesson_step_game_short'), Icon: Send },
    { id: 'practice', index: 4, label: isEn ? 'Practice' : 'Luyện tập', shortLabel: t('lesson_step_practice_short'), Icon: PenTool },
    { id: 'recap', index: 5, label: isEn ? 'Remember' : 'Ghi nhớ', shortLabel: t('lesson_step_recap_short'), Icon: Star },
  ];

  const [step, setStep] = useState<Step>('hook');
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
  const progressPct = Math.round(((stepIdx + 1) / STEPS.length) * 100);
  const finalScore = computeLessonScore(gameScore, quizScore, quizSubmitted, lesson.quiz.length > 0);
  const isPassing = finalScore >= 0.8;
  const labSteps = lesson.practice?.mission?.steps || [];
  const labPct = labSteps.length ? Math.round((Object.values(labDone).filter(Boolean).length / labSteps.length) * 100) : 100;
  const estimatedXp = Math.round(finalScore * 100);

  const checkQuiz = () => {
    const correct = lesson.quiz.filter((q, idx) => quizAnswers[idx] === q.answer).length;
    const score = lesson.quiz.length > 0 ? correct / lesson.quiz.length : 1;
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score === 1) sound.playCorrect();
    else sound.playMistake();
  };

  const finish = () => {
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

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] flex flex-col overflow-y-auto">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>{isEn ? 'Exit' : 'Thoát'}</span>
          </button>

          <div className="text-xs text-[var(--text-secondary)] truncate text-center">
            <span>{node.standard_domain}</span>
            <span className="mx-1.5">&gt;</span>
            <span className="font-semibold text-[var(--text-primary)]">{node.id}</span>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[var(--text-secondary)] shrink-0">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} /> {node.estimated_minutes} {isEn ? 'min' : 'phút'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap size={13} /> {estimatedXp} XP
            </span>
          </div>
        </div>
        <div className="h-[2px] w-full bg-[var(--border-subtle)]">
          <div
            className="h-full bg-[#114B36] dark:bg-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* 5-Step Horizontal Stepper */}
      <div className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] py-5 px-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-1">
          {STEPS.map((s, i) => {
            const Icon = s.Icon;
            const active = step === s.id;
            const passed = stepIdx > i;
            const locked = s.id === 'recap' && !quizPassed;
            return (
              <React.Fragment key={s.id}>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    if (locked) return;
                    sound.playClick();
                    setStep(s.id);
                  }}
                  className={`flex flex-col items-center gap-1.5 group shrink-0 ${locked ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors border ${
                      active
                        ? 'bg-[#114B36] border-[#114B36] text-white'
                        : passed
                          ? 'bg-emerald-500/10 border-[#114B36]/30 text-[#114B36] dark:text-emerald-400'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {passed ? <Check size={16} /> : <Icon size={16} />}
                  </div>
                  <div className="text-center leading-tight">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      {isEn ? `STEP ${s.index}` : `PHẦN ${s.index}`}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        active ? 'text-[#114B36] dark:text-emerald-400' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {s.label}
                    </div>
                  </div>
                </button>
                {i < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-[1px] mb-7 ${
                      stepIdx > i ? 'bg-[#114B36]/50' : 'bg-[var(--border-subtle)]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 py-8 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          {/* STAGE 1: HOOK */}
          {step === 'hook' && (
            <div className="et-surface rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {t('grade_prefix').toUpperCase()} {node.grade} · {isEn ? 'STEP 1 OF 5' : 'PHẦN 1 / 5'}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  <MathText text={node.title} />
                </h1>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">{t('lesson_goals_title')}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {node.learning_goals.map((g, i) => (
                    <div key={i} className="et-well rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
                      <Check size={14} className="text-[#114B36] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <MathText text={g} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#114B36]/[0.06] dark:bg-emerald-500/10 p-5 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#114B36] dark:text-emerald-400">
                  {t('lesson_hook_title')}
                </div>
                <div className="text-sm sm:text-base font-semibold leading-relaxed text-[var(--text-primary)]">
                  <MathText text={lesson.hook} />
                </div>
                <div className="text-xs text-[var(--text-muted)] pt-1">{t('lesson_hook_wait_hint')}</div>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4 flex items-center justify-between">
                <span className="text-xs text-[var(--text-muted)]">{isEn ? 'Step 1/5' : 'Phần 1/5'}</span>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setStep('theory');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#114B36] hover:bg-[#0D3B2A] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{isEn ? "I'm ready" : 'Đã sẵn sàng'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 2: THEORY */}
          {step === 'theory' && (
            <div className="space-y-4">
              <div className="et-surface rounded-2xl p-6 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  {isEn ? 'STEP 2 OF 5 · THEORY' : 'PHẦN 2 / 5 · LÍ THUYẾT'}
                </div>
                <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{t('lesson_theory_overview')}</h2>
                <div className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  <MathText text={lesson.theory?.overview || lesson.concept.summary} />
                </div>
              </div>

              {lesson.theory?.sections?.map((sec, idx) => (
                <div key={idx} className="et-surface rounded-2xl p-6 space-y-3">
                  <h3 className="text-base font-bold text-[#114B36] dark:text-emerald-400">
                    <MathText text={sec.title} />
                  </h3>
                  <div className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                    <MathText text={sec.content} />
                  </div>
                  {sec.visual && <VisualExampleCard visual={sec.visual} />}
                  {sec.example && <AlertBanner type="success" message={`${t('lesson_example_prefix')} ${sec.example}`} />}
                  {sec.tip && <AlertBanner type="warning" message={`${t('lesson_tip_prefix')} ${sec.tip}`} />}
                </div>
              ))}

              {lesson.theory?.worked_examples && lesson.theory.worked_examples.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)] px-1">
                    <Sparkles size={15} className="text-amber-500" /> {t('lesson_worked_examples')} ({lesson.theory.worked_examples.length} {t('lesson_examples_unit')})
                  </div>
                  {lesson.theory.worked_examples.map((ex, eIdx) => {
                    const revealed = Boolean(openSolutions[eIdx]);
                    return (
                      <div key={eIdx} className="et-surface rounded-2xl p-5 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-semibold text-[#114B36] dark:text-emerald-400 uppercase tracking-wide">
                              <MathText text={ex.title} />
                            </div>
                            <div className="text-sm font-semibold mt-1"><MathText text={ex.problem} /></div>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => setOpenSolutions((p) => ({ ...p, [eIdx]: !p[eIdx] }))}>
                            <Eye size={13} /> {revealed ? t('lesson_hide_solution') : t('lesson_show_solution')}
                          </Button>
                        </div>
                        {ex.visual && <VisualExampleCard visual={ex.visual} />}
                        {revealed && (
                          <div className="et-well rounded-xl p-4 space-y-2">
                            {ex.steps.map((st, sIdx) => (
                              <div key={sIdx} className="flex items-start gap-2.5 text-xs sm:text-sm">
                                <span className="w-5 h-5 rounded-full bg-[#114B36]/10 text-[#114B36] dark:text-emerald-400 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                                  {sIdx + 1}
                                </span>
                                <div className="leading-relaxed"><MathText text={st} /></div>
                              </div>
                            ))}
                            <div className="pt-2 border-t border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                              {t('lesson_answer_prefix')} <MathText text={ex.answer} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {lesson.theory?.memorize && <AlertBanner type="info" message={`${t('lesson_memorize_prefix')} ${lesson.theory.memorize}`} />}

              <div className="et-surface rounded-2xl p-4 flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={() => setStep('hook')}>
                  <ArrowLeft size={14} /> {STEPS[0].label}
                </Button>
                <Button variant="primary" size="sm" onClick={() => setStep('game')}>
                  {STEPS[2].label} <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          )}

          {/* STAGE 3: INTERACTIVE GAME */}
          {step === 'game' && (
            <div className="space-y-4">
              <div className="et-surface rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">{t('lesson_exercise_label')} {getTemplateLabel(node.template, language)}</div>
                  <div className="text-xs text-[var(--text-muted)]">{t('lesson_auto_grade_hint')}</div>
                </div>
                <span className="px-3 py-1 rounded-lg et-well text-xs font-mono font-bold text-[#114B36] dark:text-emerald-400">
                  {Math.round(gameScore * 100)}%
                </span>
              </div>
              <div className="et-surface rounded-2xl p-5">{renderExercise()}</div>
              <div className="et-surface rounded-2xl p-4 flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={() => setStep('theory')}>
                  <ArrowLeft size={14} /> {STEPS[1].label}
                </Button>
                <Button variant="primary" size="sm" onClick={() => setStep('practice')}>
                  {STEPS[3].label} <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          )}

          {/* STAGE 4: PRACTICE & QUIZ */}
          {step === 'practice' && (
            <div className="space-y-5">
              {lesson.practice?.mission && (
                <div className="et-surface rounded-2xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <Laptop size={16} className="text-[#114B36] dark:text-emerald-400" /> <MathText text={lesson.practice.mission.title} />
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5"><MathText text={lesson.practice.mission.goal} /></p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg et-well text-xs font-mono font-bold text-[#114B36] dark:text-emerald-400">
                      {labPct}%
                    </span>
                  </div>
                  <div className="space-y-2">
                    {labSteps.map((st, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setLabDone((p) => ({ ...p, [idx]: !p[idx] }));
                        }}
                        className={`w-full flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs cursor-pointer ${
                          labDone[idx] ? 'border-emerald-500/40 bg-emerald-500/[0.08]' : 'et-well'
                        }`}
                      >
                        {labDone[idx] ? (
                          <CheckSquare size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square size={15} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
                        )}
                        <span className={labDone[idx] ? 'line-through opacity-75' : ''}>
                          <MathText text={st} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="et-surface rounded-2xl p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-bold flex items-center gap-2">
                    <PenTool size={15} className="text-[#114B36] dark:text-emerald-400" /> {t('lesson_scratch_title')}
                  </h3>
                  {scratchText && (
                    <button type="button" onClick={() => setScratchText('')} className="text-[11px] text-[var(--text-muted)] hover:underline cursor-pointer">
                      {t('lesson_scratch_clear')}
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={scratchText}
                  onChange={(e) => setScratchText(e.target.value)}
                  placeholder={t('lesson_scratch_placeholder')}
                  className="et-input w-full p-3 text-xs sm:text-sm font-mono resize-y"
                />
              </div>

              <div className="et-surface rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <HelpCircle size={16} className="text-[#114B36] dark:text-emerald-400" /> {t('lesson_quiz_title')} ({lesson.quiz.length} {t('lesson_quiz_unit')})
                  </h3>
                  {quizSubmitted && (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
                      {Math.round(quizScore * 100)}%
                    </span>
                  )}
                </div>

                {lesson.quiz.map((q, qIdx) => {
                  const isQuestionCorrect = quizSubmitted && quizAnswers[qIdx] === q.answer;
                  const canEditQuestion = !quizSubmitted || !isQuestionCorrect;
                  return (
                    <div key={qIdx} className="et-well rounded-xl p-4 space-y-3">
                      <div className="text-xs sm:text-sm font-semibold leading-relaxed whitespace-pre-line">
                        <span className="font-mono text-[#114B36] dark:text-emerald-400 mr-1.5">
                          {t('lesson_question_prefix')} {qIdx + 1}.
                        </span>
                        <MathText text={q.question} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const sel = quizAnswers[qIdx] === oIdx;
                          const cls = quizSubmitted
                            ? isQuestionCorrect && sel
                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-semibold'
                              : !isQuestionCorrect && sel
                                ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400 font-semibold'
                                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                            : sel
                              ? 'bg-[#114B36]/10 border-[#114B36] dark:border-emerald-400 font-semibold'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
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
                              className={`p-3 rounded-xl border text-left text-xs flex items-start gap-2.5 transition-colors ${canEditQuestion ? 'cursor-pointer' : 'cursor-default'} ${cls}`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md font-mono font-bold text-[11px] flex items-center justify-center shrink-0 ${
                                  sel
                                    ? 'bg-[#114B36] text-white'
                                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {optionLetters[oIdx] || oIdx + 1}
                              </span>
                              <span className="leading-relaxed">
                                <MathText text={opt} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && (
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

                {(!quizSubmitted || !quizPassed) && (
                  <div className="flex justify-end">
                    <Button variant="primary" size="sm" onClick={checkQuiz} disabled={Object.keys(quizAnswers).length < lesson.quiz.length}>
                      {quizSubmitted ? (isEn ? 'Check Again' : 'Kiểm tra lại') : t('lesson_quiz_check')}
                    </Button>
                  </div>
                )}
              </div>

              <div className="et-surface rounded-2xl p-4 flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={() => setStep('game')}>
                  <ArrowLeft size={14} /> {STEPS[2].label}
                </Button>
                <Button variant="primary" size="sm" disabled={!quizPassed} onClick={() => setStep('recap')}>
                  {STEPS[4].label} <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          )}

          {/* STAGE 5: RECAP */}
          {step === 'recap' && (
            <div className="et-surface rounded-2xl p-6 sm:p-8 space-y-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#114B36]/10 border border-[#114B36]/25 flex items-center justify-center mx-auto text-[#114B36] dark:text-emerald-400">
                <Trophy size={28} />
              </div>
              <div>
                <h3 className="text-xl font-extrabold">{t('lesson_recap_title')}</h3>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
                  {isPassing ? t('lesson_recap_pass') : t('lesson_recap_fail')}
                </p>
              </div>
              <div className="et-well rounded-xl p-4 text-left text-xs sm:text-sm leading-relaxed">
                <MathText text={lesson.recap} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { lbl: t('lesson_stat_exercise'), val: `${Math.round(gameScore * 100)}%` },
                  { lbl: t('lesson_stat_quiz'), val: quizSubmitted ? `${Math.round(quizScore * 100)}%` : t('lesson_quiz_unsubmitted') },
                  { lbl: t('lesson_stat_total'), val: `${Math.round(finalScore * 100)}%` },
                ].map((st) => (
                  <div key={st.lbl} className="et-well rounded-xl p-3">
                    <div className="text-[11px] text-[var(--text-muted)]">{st.lbl}</div>
                    <div className="font-mono text-base font-bold mt-0.5 text-[#114B36] dark:text-emerald-400">{st.val}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                <Button variant="ghost" size="sm" onClick={() => setStep('practice')}>
                  <ArrowLeft size={14} /> {STEPS[3].label}
                </Button>
                <Button variant={isPassing ? 'primary' : 'accent'} size="md" onClick={finish}>
                  {isPassing ? t('lesson_cta_pass') : t('lesson_cta_save')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Deep Forest Green Footer */}
      <footer className="bg-[#114B36] text-white/90 py-3.5 px-4 sm:px-8 text-xs">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>EasyStudys © {new Date().getFullYear()} — Nền tảng học trực tuyến.</span>
          <span>
            Tạo bởi <strong className="text-white">hoaifong</strong> ·{' '}
            <a href="mailto:hoaifongg@gmail.com" className="underline">
              hoaifongg@gmail.com
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
};
