import React, { useState, useMemo, useEffect } from 'react';
import { scoreMathOrder, shuffleFisherYates } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { ArrowUp, ArrowDown, CheckCircle2, RotateCcw, ListOrdered } from 'lucide-react';

interface OrderItem {
  id: string;
  label: string;
}

interface MathOrderProps {
  config?: {
    instruction?: string;
    items?: OrderItem[];
    correct_order?: string[];
  };
  onComplete: (score: number) => void;
}

const DEFAULT_ORDER = {
  instruction: 'Sắp xếp các bước tính giá trị biểu thức $2 + 3 \\times 4$ từ đầu đến cuối:',
  items: [
    { id: '1', label: 'Thực hiện phép nhân trước: $3 \\times 4 = 12$' },
    { id: '2', label: 'Thực hiện phép cộng sau: $2 + 12 = 14$' },
    { id: '3', label: 'Kết luận giá trị biểu thức bằng $14$' },
  ],
  correct_order: ['1', '2', '3'],
};

const DEFAULT_ORDER_EN = {
  instruction: 'Order the steps to evaluate the expression $2 + 3 \\times 4$ from start to finish:',
  items: [
    { id: '1', label: 'Multiply first: $3 \\times 4 = 12$' },
    { id: '2', label: 'Add next: $2 + 12 = 14$' },
    { id: '3', label: 'Conclude the expression equals $14$' },
  ],
  correct_order: ['1', '2', '3'],
};

export const MathOrderGame: React.FC<MathOrderProps> = ({ config, onComplete }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const fallback = isEn ? DEFAULT_ORDER_EN : DEFAULT_ORDER;
  const baseItems = useMemo(() => (config?.items?.length ? config.items : fallback.items), [config, fallback]);
  const expectedOrder = useMemo(
    () => (config?.correct_order?.length ? config.correct_order : baseItems.map((i) => i.id)),
    [config, baseItems]
  );

  const [ordered, setOrdered] = useState<OrderItem[]>(() => shuffleFisherYates(baseItems));
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setOrdered(shuffleFisherYates(baseItems));
  }, [baseItems]);

  const score = scoreMathOrder(
    ordered.map((o) => o.id),
    expectedOrder
  );

  const move = (idx: number, delta: -1 | 1) => {
    if (submitted) return;
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= ordered.length) return;
    sound.playClick();
    const copy = [...ordered];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setOrdered(copy);
  };

  const handleCheck = () => {
    setSubmitted(true);
    if (score >= 0.8) sound.playVictory();
    else sound.playMistake();
    onComplete(score);
  };

  const handleReset = () => {
    sound.playClick();
    setOrdered(shuffleFisherYates(baseItems));
    setSubmitted(false);
  };

  return (
    <div className="space-y-4">
      <div className="et-well rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs sm:text-sm font-medium flex items-center gap-2">
          <ListOrdered size={16} className="text-[var(--accent)] shrink-0" />
          <MathText text={config?.instruction || fallback.instruction} />
        </div>
        <Button variant="ghost" size="sm" onClick={handleReset}>
          <RotateCcw size={13} /> {t('game_shuffle')}
        </Button>
      </div>

      <div className="space-y-2">
        {ordered.map((item, idx) => {
          const isMatch = submitted && expectedOrder[idx] === item.id;
          const isWrong = submitted && !isMatch;
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-[transform,border-color,background-color] duration-200 ease-out ${
                isMatch
                  ? 'border-emerald-600 bg-emerald-500/10'
                  : isWrong
                  ? 'border-rose-500/60 bg-rose-500/10 anim-shake-once'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 h-6 rounded-full et-well flex items-center justify-center text-xs font-mono font-bold shrink-0">
                  {idx + 1}
                </span>
                <span className="text-xs sm:text-sm leading-snug">
                  <MathText text={item.label} />
                </span>
              </div>
              {!submitted && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    aria-label={isEn ? 'Move up' : 'Di chuyển lên'}
                    className="p-1.5 rounded-lg et-well hover:border-[var(--border-strong)] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === ordered.length - 1}
                    onClick={() => move(idx, 1)}
                    aria-label={isEn ? 'Move down' : 'Di chuyển xuống'}
                    className="p-1.5 rounded-lg et-well hover:border-[var(--border-strong)] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown size={13} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {submitted && (
        <AlertBanner
          type={score >= 0.8 ? 'success' : 'warning'}
          message={
            isEn
              ? `${Math.round(score * 100)}% of positions are in the right order.`
              : `Đúng ${Math.round(score * 100)}% vị trí thứ tự.`
          }
        />
      )}

      {!submitted && (
        <div className="flex justify-end">
          <Button variant="primary" size="md" onClick={handleCheck}>
            <CheckCircle2 size={14} /> {isEn ? 'Check Order' : 'Kiểm tra thứ tự'}
          </Button>
        </div>
      )}
    </div>
  );
};
