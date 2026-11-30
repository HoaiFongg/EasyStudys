import React, { useState } from 'react';
import { CurriculumNode } from '../../packages/domain/types';
import { getTemplateLabel } from '../../packages/domain/curriculumFilter';
import { computeLessonScore } from '../../packages/domain/gameEngine';
import { Button, ModalShell, AlertBanner } from './ui';
import { sound } from '../../packages/game-core/audio';
import { CheckCircle2, BookOpen, Laptop, Trophy, ArrowRight, ArrowLeft, Target, Lightbulb, Bookmark, CheckSquare, Square, HelpCircle } from 'lucide-react';
import { SortDragGame } from '../games/SortDragGame';
import { BlockMazeGame } from '../games/BlockMazeGame';
import { LogicPuzzleGame } from '../games/LogicPuzzleGame';
import { TypeRunGame } from '../games/TypeRunGame';
import { MatchMemoryGame } from '../games/MatchMemoryGame';
import { BranchStoryGame } from '../games/BranchStoryGame';
import { BugHuntGame } from '../games/BugHuntGame';
import { BossQuizGame } from '../games/BossQuizGame';

type Step = 'hook' | 'theory' | 'game' | 'practice' | 'recap';

const STEPS: Array<{ id: Step; index: number; label: string; shortLabel: string; Icon: React.ElementType }> = [
  { id: 'hook', index: 1, label: 'Khởi động & Mục tiêu', shortLabel: '1. Khởi động', Icon: Target },
  { id: 'theory', index: 2, label: 'Khám phá Kiến thức', shortLabel: '2. Lí thuyết', Icon: BookOpen },
  { id: 'game', index: 3, label: 'Bài tập Tương tác', shortLabel: '3. Bài tập', Icon: CheckCircle2 },
  { id: 'practice', index: 4, label: 'Thực hành & Kiểm tra', shortLabel: '4. Thực hành', Icon: Laptop },
  { id: 'recap', index: 5, label: 'Ghi nhớ & Tích lũy', shortLabel: '5. Ghi nhớ', Icon: Trophy },
];

export const LessonModal: React.FC<{ node: CurriculumNode; onClose: () => void; onFinishLesson: (score: number) => void }> = ({
  node, onClose, onFinishLesson,
}) => {
  const [step, setStep] = useState<Step>('hook');
  const [gameScore, setGameScore] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [labDone, setLabDone] = useState<Record<number, boolean>>({});
  const [hookReady, setHookReady] = useState(false);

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
    }
  };

  return (
    <ModalShell
      title={node.title}
      subtitle={`Lớp ${node.grade} · ${node.id} · ${node.standard_domain} · ~${node.estimated_minutes} phút`}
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
            ) : <span className="text-xs text-[var(--text-muted)]">Chặng 1 / 5</span>}
          </div>
          <span className="hidden sm:inline text-xs text-[var(--text-muted)]">Chặng {stepIdx + 1}/5: <strong>{STEPS[stepIdx].label}</strong></span>
          {stepIdx < STEPS.length - 1 ? (
            <Button variant="primary" size="sm" onClick={() => setStep(STEPS[stepIdx + 1].id)}>
              {STEPS[stepIdx + 1].shortLabel} <ArrowRight size={14} />
            </Button>
          ) : (
            <Button variant={isPassing ? 'primary' : 'accent'} size="sm" onClick={finish}>
              {isPassing ? 'Hoàn thành bài học' : 'Lưu kết quả'} <Trophy size={14} />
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
                active ? 'bg-[var(--bg-surface)] text-emerald-500 border border-emerald-500/40 font-semibold' : passed ? 'text-emerald-500' : 'text-[var(--text-muted)]'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${active ? 'bg-emerald-600 text-white' : passed ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[var(--bg-surface)]'}`}>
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
              <div className="font-semibold text-sm flex items-center gap-2"><Target size={16} className="text-emerald-500" /> Mục tiêu bài học</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {node.learning_goals.map((g, i) => (
                  <div key={i} className="et-well rounded-lg p-3 flex items-start gap-2 text-xs"><CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />{g}</div>
                ))}
              </div>
            </div>
            <div className="et-surface rounded-xl p-5 border-amber-500/30 space-y-3">
              <div className="font-semibold text-sm flex items-center gap-2 text-amber-500"><Lightbulb size={16} /> Tình huống khởi động</div>
              <div className="et-well rounded-xl p-4 text-sm font-medium">{lesson.hook}</div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">{hookReady ? 'Hãy sang phần Lí thuyết để kiểm chứng.' : 'Hãy suy nghĩ câu trả lời trước khi tiếp tục.'}</span>
                {!hookReady && <Button variant="ghost" size="sm" onClick={() => setHookReady(true)}>Đã sẵn sàng</Button>}
              </div>
            </div>
            {node.textbook_mapping && (
              <div className="et-well rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold"><Bookmark size={14} className="text-emerald-500" /> Đối chiếu 3 bộ SGK:</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {([['KNTT', 'text-emerald-500', node.textbook_mapping.kntt], ['Cánh Diều', 'text-amber-500', node.textbook_mapping.canhdieu], ['CTST', 'text-sky-500', node.textbook_mapping.ctst]] as const).map(([lbl, cls, val]) => (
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
              <h3 className="text-sm font-semibold flex items-center gap-2 mb-2"><BookOpen size={16} className="text-emerald-500" /> Tổng quan kiến thức</h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{lesson.theory?.overview || lesson.concept.summary}</p>
            </div>
            {lesson.theory?.sections?.map((sec, idx) => (
              <div key={idx} className="et-surface rounded-xl p-5 space-y-3">
                <h4 className="text-sm font-semibold text-emerald-500">{sec.title}</h4>
                <div className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">{sec.content}</div>
                {sec.example && <AlertBanner type="success" message={`Ví dụ: ${sec.example}`} />}
                {sec.tip && <AlertBanner type="warning" message={`Lưu ý: ${sec.tip}`} />}
              </div>
            ))}
            {lesson.theory?.memorize && <AlertBanner type="info" message={`Ghi nhớ trọng tâm: ${lesson.theory.memorize}`} />}
          </div>
        )}

        {step === 'game' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="et-well rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Bài tập: {getTemplateLabel(node.template)}</div>
                <div className="text-xs text-[var(--text-muted)]">Hệ thống tự động chấm điểm khi hoàn thành</div>
              </div>
              <span className="px-3 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono font-semibold text-emerald-500">{Math.round(gameScore * 100)}%</span>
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
                      <span className={labDone[idx] ? 'line-through opacity-75' : ''}>{st}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="et-surface rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2"><HelpCircle size={16} className="text-sky-500" /> Trắc nghiệm ({lesson.quiz.length} câu)</h3>
                {quizSubmitted && <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 text-xs font-mono font-semibold">{Math.round(quizScore * 100)}%</span>}
              </div>
              {lesson.quiz.map((q, qIdx) => (
                <div key={qIdx} className="et-well rounded-xl p-4 space-y-3">
                  <div className="text-xs sm:text-sm font-semibold"><span className="font-mono text-emerald-500 mr-1.5">Câu {qIdx + 1}.</span>{q.question}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const sel = quizAnswers[qIdx] === oIdx;
                      const cor = oIdx === q.answer;
                      const cls = quizSubmitted
                        ? cor ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500 font-semibold' : sel ? 'bg-rose-500/15 border-rose-500 text-rose-500' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] opacity-55'
                        : sel ? 'bg-[var(--accent-soft)] border-emerald-500 font-semibold' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]';
                      return (
                        <button key={oIdx} disabled={quizSubmitted} onClick={() => { sound.playClick(); setQuizAnswers((p) => ({ ...p, [qIdx]: oIdx })); }} className={`p-3 rounded-lg border text-left text-xs cursor-pointer ${cls}`}>{opt}</button>
                      );
                    })}
                  </div>
                  {quizSubmitted && <AlertBanner type={quizAnswers[qIdx] === q.answer ? 'success' : 'info'} message={q.explanation} />}
                </div>
              ))}
              {!quizSubmitted && (
                <div className="flex justify-end">
                  <Button variant="primary" size="sm" onClick={checkQuiz} disabled={Object.keys(quizAnswers).length < lesson.quiz.length}>Kiểm tra đáp án</Button>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'recap' && (
          <div className="max-w-2xl mx-auto py-4 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-500"><Trophy size={28} /></div>
            <div>
              <h3 className="text-lg font-bold">Tổng kết kết quả bài học</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">{isPassing ? 'Đạt chuẩn kiến thức (>= 80%).' : 'Điểm chưa đạt 80%. Hãy hoàn thành bài tập & trắc nghiệm ở chặng 3–4.'}</p>
            </div>
            <div className="et-surface rounded-xl p-4 text-left text-xs sm:text-sm">{lesson.recap}</div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { lbl: 'Bài tập', val: `${Math.round(gameScore * 100)}%`, cls: 'text-emerald-500' },
                { lbl: 'Trắc nghiệm', val: quizSubmitted ? `${Math.round(quizScore * 100)}%` : 'Chưa nộp', cls: 'text-sky-500' },
                { lbl: 'Tổng điểm', val: `${Math.round(finalScore * 100)}%`, cls: isPassing ? 'text-emerald-500' : 'text-amber-500' },
              ].map((st) => (
                <div key={st.lbl} className="et-well rounded-xl p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">{st.lbl}</div>
                  <div className={`font-mono text-base font-bold mt-0.5 ${st.cls}`}>{st.val}</div>
                </div>
              ))}
            </div>
            <Button variant={isPassing ? 'primary' : 'accent'} size="lg" onClick={finish}>
              {isPassing ? 'Lưu thành tích & Nhận XP' : 'Ghi nhận tiến độ hiện tại'}
            </Button>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
