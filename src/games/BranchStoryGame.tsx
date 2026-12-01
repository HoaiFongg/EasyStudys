import React, { useState } from 'react';
import { scoreBranchStory } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { ShieldCheck, ArrowRight } from 'lucide-react';

interface Choice { text: string; is_correct: boolean; feedback: string; }
interface Scenario { id: string; prompt: string; choices: Choice[]; }

const DEFAULT_SCENARIOS: Scenario[] = [
  {
    id: 'sc1',
    prompt: 'Một tài khoản lạ nhắn tin đề nghị tặng quà nếu em cung cấp số điện thoại của người thân.',
    choices: [
      { text: 'Cung cấp thông tin ngay để nhận quà', is_correct: false, feedback: 'Nguy hiểm! Không chia sẻ thông tin cá nhân cho người lạ.' },
      { text: 'Từ chối và báo ngay cho bố mẹ hoặc thầy cô', is_correct: true, feedback: 'Rất sáng suốt! Luôn bảo vệ thông tin cá nhân trên mạng.' },
    ],
  },
];

const DEFAULT_SCENARIOS_EN: Scenario[] = [
  {
    id: 'sc1',
    prompt: 'A stranger messages you offering a gift if you share your family members’ phone numbers.',
    choices: [
      { text: 'Share the details right away to claim the gift', is_correct: false, feedback: 'Risky! Never share personal details with strangers.' },
      { text: 'Refuse and tell your parents or teacher immediately', is_correct: true, feedback: 'Smart choice! Always protect personal data online.' },
    ],
  },
];

export const BranchStoryGame: React.FC<{ config: { scenarios?: Scenario[] }; onComplete: (score: number) => void }> = ({
  config,
  onComplete,
}) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const scenarios = config.scenarios?.length ? config.scenarios : isEn ? DEFAULT_SCENARIOS_EN : DEFAULT_SCENARIOS;
  const [idx, setIdx] = useState(0);
  const [outcomes, setOutcomes] = useState<Record<number, Choice>>({});

  const cur = scenarios[idx];
  const selected = outcomes[idx];

  const handleChoose = (choice: Choice) => {
    if (selected) return;
    setOutcomes((prev) => ({ ...prev, [idx]: choice }));
    if (choice.is_correct) sound.playCorrect();
    else sound.playMistake();
  };

  const handleNext = () => {
    if (idx + 1 < scenarios.length) {
      setIdx((i) => i + 1);
    } else {
      sound.playVictory();
      const results = scenarios.map((_, i) => Boolean(outcomes[i]?.is_correct));
      onComplete(scoreBranchStory(results));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
        <ShieldCheck size={16} /> {isEn ? 'Scenario' : 'Tình huống'} {idx + 1}/{scenarios.length}
      </div>

      <div className="et-well rounded-xl p-4 text-sm font-medium leading-relaxed"><MathText text={cur?.prompt} /></div>

      <div className="space-y-2.5">
        {cur?.choices.map((c, cIdx) => {
          const isChosen = selected === c;
          return (
            <button
              key={cIdx}
              disabled={Boolean(selected)}
              onClick={() => handleChoose(c)}
              className={`w-full p-3.5 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                isChosen
                  ? c.is_correct
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                    : 'border-rose-500 bg-rose-500/10 text-rose-500'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              {String.fromCharCode(65 + cIdx)}. <MathText text={c.text} />
            </button>
          );
        })}
      </div>

      {selected && (
        <>
          <AlertBanner type={selected.is_correct ? 'success' : 'warning'} message={selected.feedback} />
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={handleNext}>
              <span>{idx + 1 < scenarios.length ? (isEn ? 'Next scenario' : 'Tình huống tiếp theo') : t('game_complete')}</span>
              <ArrowRight size={14} />
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
