import React, { useState } from 'react';
import { CurriculumNode } from '../../packages/domain/types';
import { getTemplateLabel } from '../../packages/domain/curriculumFilter';
import { computeLessonScore } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { Button, ModalShell, AlertBanner } from './ui';
import { MathText } from './MathText';
import { VisualExampleCard } from './VisualExampleCard';
import { sound } from '../../packages/game-core/audio';
import { CheckCircle2, BookOpen, Laptop, Trophy, ArrowRight, ArrowLeft, Target, Lightbulb, Bookmark, CheckSquare, Square, HelpCircle, PenTool, Sparkles, Eye } from 'lucide-react';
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

export const LessonModal: React.FC<{ node: CurriculumNode; onClose: () => void; onFinishLesson: (score: number) => void }> = ({
  node, onClose, onFinishLesson,
}) => {
  const { t, language } = useI18n();
  const STEPS: Array<{ id: Step; index: number; label: string; shortLabel: string; Icon: React.ElementType }> = [
    { id: 'hook', index: 1, label: t('lesson_step_hook'), shortLabel: t('lesson_step_hook_short'), Icon: Target },
    { id: 'theory', index: 2, label: t('lesson_step_theory'), shortLabel: t('lesson_step_theory_short'), Icon: BookOpen },
    { id: 'game', index: 3, label: t('lesson_step_game'), shortLabel: t('lesson_step_game_short'), Icon: CheckCircle2 },
    { id: 'practice', index: 4, label: t('lesson_step_practice'), shortLabel: t('lesson_step_practice_short'), Icon: Laptop },
    { id: 'recap', index: 5, label: t('lesson_step_recap'), shortLabel: t('lesson_step_recap_short'), Icon: Trophy },
  ];
  const [step, setStep] = useState<Step>('hook');
  const [gameScore, setGameScore] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [labDone, setLabDone] = useState<Record<number, boolean>>({});
  const [hookReady, setHookReady] = useState(false);
  const [openSolutions, setOpenSolutions] = useState<Record<number, boolean>>({});
  const [scratchText, setScratchText] = useState('');

  const lesson = node.lesson_data;
  const stepIdx = STEPS.findIndex((s) => s.id === step);
  const finalScore = computeLessonScore(gameScore, quizScore, quizSubmitted, lesson.quiz.length > 0);
  const isPassing = finalScore >= 0.8;
  const labSteps = lesson.practice?.mission?.steps || [];
  const labPct = labSteps.length ? Math.round((Object.values(labDone).filter(Boolean).length / labSteps.length) * 100) : 100;

  const checkQuiz = () => {
    const correct = lesson.quiz.filter((q, idx) => quizAnswers[idx] === q.answer).length;
    const score = lesson.quiz.length > 0 ? correct / lesson.quiz.length : 1;
    setQuizScore(score);
    setQuizSubmitted(true);
    if (score >= 0.8) sound.playCorrect();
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

  return (
    <ModalShell
      title={<MathText text={node.title} />}
      subtitle={`${t('grade_prefix')} ${node.grade} · ${node.id} · ${node.standard_domain} · ~${node.estimated_minutes} ${t('lesson_minutes_short')}`}
      icon={<BookOpen size={18} />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      footer={
        <>
          <div>
            {stepIdx > 0 ? (
              <Button variant="ghost" size="sm" onClick={() => setStep(STEPS[stepIdx - 1].id)}>
                <ArrowLeft size={14} /> {STEPS[stepIdx - 1].shortLabel}
              </Button>
            ) : <span className="text-xs text-[var(--text-muted)]">{t('lesson_stage')} 1 / 5</span>}
          </div>
          <span className="hidden sm:inline text-xs text-[var(--text-muted)]">{t('lesson_stage')} {stepIdx + 1}/5: <strong>{STEPS[stepIdx].label}</strong></span>
          {stepIdx < STEPS.length - 1 ? (
            <Button variant="primary" size="sm" onClick={() => setStep(STEPS[stepIdx + 1].id)}>
              {STEPS[stepIdx + 1].shortLabel} <ArrowRight size={14} />
            </Button>
          ) : (
            <Button variant={isPassing ? 'primary' : 'accent'} size="sm" onClick={finish}>
              {isPassing ? t('lesson_finish_pass') : t('lesson_finish_save')} <Trophy size={14} />
            </Button>
          )}
        </>
      }
    >
      <div className="px-3 sm:px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-1.5 overflow-x-auto shrink-0">
        {STEPS.map((s, i) => {
          const Icon = s.Icon;
          const active = step === s.id;
          const passed = stepIdx > i;
          return (
            <button
              key={s.id}
              onClick={() => { sound.playClick(); setStep(s.id); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap cursor-pointer ${
                active ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--accent-border)] font-semibold' : passed ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${active ? 'bg-[var(--accent)] text-white' : passed ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--bg-surface)]'}`}>
                {passed ? '✓' : s.index}
              </span>
              <Icon size={13} />
              <span className="hidden md:inline">{s.label}</span>
              <span className="md:hidden">{s.shortLabel}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {step === 'hook' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="et-surface rounded-xl p-5 space-y-3">
              <div className="font-semibold text-sm flex items-center gap-2"><Target size={16} className="text-[var(--accent)]" /> {t('lesson_goals_title')}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {node.learning_goals.map((g, i) => (
                  <div key={i} className="et-well rounded-lg p-3 flex items-start gap-2 text-xs">
                    <CheckCircle2 size={14} className="text-[var(--accent)] shrink-0 mt-0.5" />
                    <MathText text={g} />
                  </div>
                ))}
              </div>
            </div>
            <div className="et-surface rounded-xl p-5 border-amber-500/30 space-y-3">
              <div className="font-semibold text-sm flex items-center gap-2 text-amber-500"><Lightbulb size={16} /> {t('lesson_hook_title')}</div>
              <div className="et-well rounded-xl p-4 text-sm font-medium leading-relaxed"><MathText text={lesson.hook} /></div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">{hookReady ? t('lesson_hook_done_hint') : t('lesson_hook_wait_hint')}</span>
                {!hookReady && <Button variant="ghost" size="sm" onClick={() => setHookReady(true)}>{t('lesson_hook_ready_btn')}</Button>}
              </div>
            </div>
            {node.textbook_mapping && (
              <div className="et-well rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold"><Bookmark size={14} className="text-[var(--accent)]" /> {t('lesson_textbook_compare')}</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {([['KNTT', 'text-emerald-500', node.textbook_mapping.kntt], [language === 'en' ? 'Kite' : 'Cánh Diều', 'text-amber-500', node.textbook_mapping.canhdieu], ['CTST', 'text-sky-500', node.textbook_mapping.ctst]] as const).map(([lbl, cls, val]) => (
                    <div key={lbl} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-2.5"><strong className={`font-mono ${cls}`}>[{lbl}]</strong> {val}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 'theory' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="et-surface rounded-xl p-5">
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-2">
                <BookOpen size={16} className="text-[var(--accent)]" /> {t('lesson_theory_overview')}
              </h3>
              <div className="text-sm leading-relaxed text-[var(--text-secondary)]">
                <MathText text={lesson.theory?.overview || lesson.concept.summary} />
              </div>
            </div>
            {lesson.theory?.sections?.map((sec, idx) => (
              <div key={idx} className="et-surface rounded-xl p-5 space-y-3">
                <h4 className="text-sm font-semibold text-[var(--accent)]">
                  <MathText text={sec.title} />
                </h4>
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
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] px-1">
                  <Sparkles size={16} className="text-amber-500" /> {t('lesson_worked_examples')} ({lesson.theory.worked_examples.length} {t('lesson_examples_unit')})
                </div>
                {lesson.theory.worked_examples.map((ex, eIdx) => {
                  const revealed = Boolean(openSolutions[eIdx]);
                  return (
                    <div key={eIdx} className="et-surface rounded-xl p-5 space-y-3 border border-[var(--accent-border)]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[var(--accent)] uppercase tracking-wide">{ex.title}</div>
                          <div className="text-sm font-medium mt-1"><MathText text={ex.problem} /></div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => setOpenSolutions((p) => ({ ...p, [eIdx]: !p[eIdx] }))}>
                          <Eye size={13} /> {revealed ? t('lesson_hide_solution') : t('lesson_show_solution')}
                        </Button>
                      </div>
                      {ex.visual && <VisualExampleCard visual={ex.visual} />}
                      {revealed && (
                        <div className="et-well rounded-xl p-4 space-y-2 anim-fade-up">
                          {ex.steps.map((st, sIdx) => (
                            <div key={sIdx} className="flex items-start gap-2.5 text-xs sm:text-sm">
                              <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                                {sIdx + 1}
                              </span>
                              <div className="leading-relaxed"><MathText text={st} /></div>
                            </div>
                          ))}
                          <div className="pt-2 border-t border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-emerald-500">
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
          </div>
        )}

        {step === 'game' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="et-well rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">{t('lesson_exercise_label')} {getTemplateLabel(node.template, language)}</div>
                <div className="text-xs text-[var(--text-muted)]">{t('lesson_auto_grade_hint')}</div>
              </div>
              <span className="px-3 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono font-semibold text-[var(--accent)]">{Math.round(gameScore * 100)}%</span>
            </div>
            <div className="et-surface rounded-2xl p-4 sm:p-5">{renderExercise()}</div>
          </div>
        )}

        {step === 'practice' && (
          <div className="max-w-4xl mx-auto space-y-5">
            {lesson.practice?.mission && (
              <div className="et-surface rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold flex items-center gap-2"><Laptop size={16} className="text-emerald-500" /> {lesson.practice.mission.title}</h3>
                    <p className="text-xs text-[var(--text-muted)]">{lesson.practice.mission.goal}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg et-well text-xs font-mono font-semibold text-emerald-500">{labPct}%</span>
                </div>
                <div className="space-y-2">
                  {labSteps.map((st, idx) => (
                    <button key={idx} onClick={() => { sound.playClick(); setLabDone((p) => ({ ...p, [idx]: !p[idx] })); }} className={`w-full flex items-start gap-2.5 p-3 rounded-xl border text-left text-xs cursor-pointer ${labDone[idx] ? 'border-emerald-500/40 bg-emerald-500/[0.08]' : 'et-well'}`}>
                      {labDone[idx] ? <CheckSquare size={15} className="text-emerald-500 shrink-0 mt-0.5" /> : <Square size={15} className="text-[var(--text-muted)] shrink-0 mt-0.5" />}
                      <span className={labDone[idx] ? 'line-through opacity-75' : ''}><MathText text={st} /></span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="et-surface rounded-xl p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-2">
                  <PenTool size={15} className="text-[var(--accent)]" /> {t('lesson_scratch_title')}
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
            <div className="et-surface rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2"><HelpCircle size={16} className="text-sky-500" /> {t('lesson_quiz_title')} ({lesson.quiz.length} {t('lesson_quiz_unit')})</h3>
                {quizSubmitted && <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-mono font-semibold">{Math.round(quizScore * 100)}%</span>}
              </div>
              {lesson.quiz.map((q, qIdx) => (
                <div key={qIdx} className="et-well rounded-xl p-4 space-y-3">
                  <div className="text-xs sm:text-sm font-semibold"><span className="font-mono text-[var(--accent)] mr-1.5">{t('lesson_question_prefix')} {qIdx + 1}.</span><MathText text={q.question} /></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const sel = quizAnswers[qIdx] === oIdx;
                      const cor = oIdx === q.answer;
                      const cls = quizSubmitted
                        ? cor ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500 font-semibold' : sel ? 'bg-rose-500/15 border-rose-500 text-rose-500' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] opacity-55'
                        : sel ? 'bg-[var(--accent-soft)] border-[var(--accent)] font-semibold' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
                      return (
                        <button key={oIdx} disabled={quizSubmitted} onClick={() => { sound.playClick(); setQuizAnswers((p) => ({ ...p, [qIdx]: oIdx })); }} className={`p-3 rounded-lg border text-left text-xs cursor-pointer ${cls}`}><MathText text={opt} /></button>
                      );
                    })}
                  </div>
                  {quizSubmitted && <AlertBanner type={quizAnswers[qIdx] === q.answer ? 'success' : 'info'} message={q.explanation} />}
                </div>
              ))}
              {!quizSubmitted && (
                <div className="flex justify-end">
                  <Button variant="primary" size="sm" onClick={checkQuiz} disabled={Object.keys(quizAnswers).length < lesson.quiz.length}>{t('lesson_quiz_check')}</Button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'recap' && (
          <div className="max-w-2xl mx-auto py-4 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-500"><Trophy size={28} /></div>
            <div>
              <h3 className="text-lg font-bold">{t('lesson_recap_title')}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">{isPassing ? t('lesson_recap_pass') : t('lesson_recap_fail')}</p>
            </div>
            <div className="et-surface rounded-xl p-4 text-left text-xs sm:text-sm"><MathText text={lesson.recap} /></div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { lbl: t('lesson_stat_exercise'), val: `${Math.round(gameScore * 100)}%`, cls: 'text-emerald-500' },
                { lbl: t('lesson_stat_quiz'), val: quizSubmitted ? `${Math.round(quizScore * 100)}%` : t('lesson_quiz_unsubmitted'), cls: 'text-sky-500' },
                { lbl: t('lesson_stat_total'), val: `${Math.round(finalScore * 100)}%`, cls: isPassing ? 'text-emerald-500' : 'text-amber-500' },
              ].map((st) => (
                <div key={st.lbl} className="et-well rounded-xl p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">{st.lbl}</div>
                  <div className={`font-mono text-base font-bold mt-0.5 ${st.cls}`}>{st.val}</div>
                </div>
              ))}
            </div>
            <Button variant={isPassing ? 'primary' : 'accent'} size="lg" onClick={finish}>
              {isPassing ? t('lesson_cta_pass') : t('lesson_cta_save')}
            </Button>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
