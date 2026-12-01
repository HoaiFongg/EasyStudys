import React, { useState } from 'react';
import { isMathAnswerMatch, scoreMathSolve } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { Calculator, CheckCircle2, Lightbulb, RotateCcw } from 'lucide-react';

interface SolveStep {
  id: string;
  prompt: string;
  answer: string;
  hint?: string;
  unit?: string;
}

interface MathSolveProps {
  config?: {
    title?: string;
    problem?: string;
    steps?: SolveStep[];
  };
  onComplete: (score: number) => void;
}

const DEFAULT_SOLVE: { title: string; problem: string; steps: SolveStep[] } = {
  title: 'Giải phương trình bậc nhất',
  problem: 'Tìm giá trị của $x$ biết: $2x + 4 = 12$.',
  steps: [
    { id: 's1', prompt: 'Bước 1: Chuyển vế ta được $2x = ?$', answer: '8', hint: 'Lấy $12 - 4$' },
    { id: 's2', prompt: 'Bước 2: Chia cả hai vế cho $2$, suy ra $x = ?$', answer: '4', hint: 'Lấy $8 : 2$' },
  ],
};

const DEFAULT_SOLVE_EN: { title: string; problem: string; steps: SolveStep[] } = {
  title: 'Solve Linear Equation',
  problem: 'Find the value of $x$ given $2x + 4 = 12$.',
  steps: [
    { id: 's1', prompt: 'Step 1: Subtract $4$ from both sides to get $2x = ?$', answer: '8', hint: 'Compute $12 - 4$' },
    { id: 's2', prompt: 'Step 2: Divide both sides by $2$ to get $x = ?$', answer: '4', hint: 'Compute $8 / 2$' },
  ],
};

const QUICK_KEYS = ['-', '/', '.', '0', '1', '2', '5', 'x='];

export const MathSolveGame: React.FC<MathSolveProps> = ({ config, onComplete }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const fallback = isEn ? DEFAULT_SOLVE_EN : DEFAULT_SOLVE;
  const title = config?.title || fallback.title;
  const problem = config?.problem || fallback.problem;
  const steps: SolveStep[] = config?.steps?.length ? config.steps : fallback.steps;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string>(steps[0]?.id || '');
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const allFilled = steps.every((s) => (answers[s.id] || '').trim().length > 0);
  const finalScore = scoreMathSolve(steps, answers);

  const handleCheck = () => {
    setSubmitted(true);
    if (finalScore >= 0.8) sound.playVictory();
    else sound.playMistake();
    onComplete(finalScore);
  };

  const handleReset = () => {
    sound.playClick();
    setAnswers({});
    setSubmitted(false);
    setShownHints({});
    setActiveId(steps[0]?.id || '');
  };

  const appendQuickKey = (sym: string) => {
    if (submitted || !activeId) return;
    sound.playClick();
    setAnswers((prev) => ({ ...prev, [activeId]: `${prev[activeId] || ''}${sym}` }));
  };

  return (
    <div className="space-y-4">
      <div className="et-well rounded-xl p-4 border border-[var(--accent-border)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
            <Calculator size={15} /> {title}
          </span>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw size={13} /> {t('game_reset')}
          </Button>
        </div>
        <div className="text-sm sm:text-base font-medium leading-relaxed text-[var(--text-primary)]">
          <MathText text={problem} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-[var(--text-muted)] mr-1">{isEn ? 'Quick insert:' : 'Chèn nhanh:'}</span>
        {QUICK_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            disabled={submitted}
            onClick={() => appendQuickKey(k)}
            className="px-2.5 py-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] font-mono text-xs cursor-pointer"
          >
            {k}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {steps.map((st, idx) => {
          const val = answers[st.id] || '';
          const ok = submitted && isMathAnswerMatch(val, st.answer);
          const bad = submitted && !ok;
          return (
            <div
              key={st.id}
              className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                ok
                  ? 'border-emerald-500/60 bg-emerald-500/[0.06]'
                  : bad
                  ? 'border-rose-500/60 bg-rose-500/[0.06]'
                  : 'et-well'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs sm:text-sm font-medium">
                  <span className="font-mono font-bold text-[var(--accent)] mr-1.5">{t('game_step')} {idx + 1}.</span>
                  <MathText text={st.prompt} />
                </div>
                {st.hint && !submitted && (
                  <button
                    type="button"
                    onClick={() => setShownHints((p) => ({ ...p, [st.id]: !p[st.id] }))}
                    className="inline-flex items-center gap-1 text-[11px] text-amber-500 hover:underline shrink-0 cursor-pointer"
                  >
                    <Lightbulb size={12} /> {t('game_hint')}
                  </button>
                )}
              </div>

              {shownHints[st.id] && st.hint && (
                <AlertBanner type="info" message={st.hint} />
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={val}
                  disabled={submitted}
                  onFocus={() => setActiveId(st.id)}
                  onChange={(e) => setAnswers((p) => ({ ...p, [st.id]: e.target.value }))}
                  placeholder={isEn ? 'Enter answer (e.g. 5, 3/4, or 0.5)...' : 'Nhập đáp số (ví dụ: 5 hoặc 3/4 hoặc 0,5)...'}
                  className="et-input flex-1 px-3 py-2 text-xs sm:text-sm font-mono"
                />
                {st.unit && <span className="text-xs text-[var(--text-muted)] shrink-0">{st.unit}</span>}
              </div>

              {submitted && (
                <div className={`text-xs font-medium ${ok ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {ok ? (isEn ? '✓ Correct!' : '✓ Chính xác!') : `${isEn ? '✗ Correct answer:' : '✗ Đáp số đúng là:'} ${st.answer}`}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {submitted && (
        <AlertBanner
          type={finalScore >= 0.8 ? 'success' : 'warning'}
          message={
            isEn
              ? `Result: Completed ${Math.round(finalScore * 100)}% of solution steps.`
              : `Kết quả: Hoàn thành ${Math.round(finalScore * 100)}% các bước giải.`
          }
        />
      )}

      {!submitted && (
        <div className="flex justify-end">
          <Button variant="primary" size="md" onClick={handleCheck} disabled={!allFilled}>
            <CheckCircle2 size={14} /> {isEn ? 'Check Solution' : 'Kiểm tra bài giải'}
          </Button>
        </div>
      )}
    </div>
  );
};
