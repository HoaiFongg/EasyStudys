import React, { useState } from 'react';
import { QuizQuestion } from '../../packages/domain/types';
import { evaluateBossHit } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { Trophy, ArrowRight, RotateCcw } from 'lucide-react';

interface BossQuizProps {
  config: { boss_name?: string; boss_max_hp?: number; damage_per_hit?: number };
  quizList?: QuizQuestion[];
  onComplete: (score: number) => void;
}

const FALLBACK_QUIZ: QuizQuestion[] = [
  {
    question: 'Giao thức nào truyền tải siêu văn bản an toàn có mã hóa?',
    options: ['HTTP', 'HTTPS', 'FTP', 'SMTP'],
    answer: 1,
    explanation: 'HTTPS dùng SSL/TLS để mã hóa dữ liệu truyền tải.',
  },
];

const FALLBACK_QUIZ_EN: QuizQuestion[] = [
  {
    question: 'Which protocol transfers hypertext securely with encryption?',
    options: ['HTTP', 'HTTPS', 'FTP', 'SMTP'],
    answer: 1,
    explanation: 'HTTPS uses SSL/TLS to encrypt transmitted data.',
  },
];

export const BossQuizGame: React.FC<BossQuizProps> = ({ config, quizList, onComplete }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const questions = quizList?.length ? quizList : isEn ? FALLBACK_QUIZ_EN : FALLBACK_QUIZ;
  const bossName = config.boss_name || (isEn ? 'Mastery Challenge' : 'Thử thách Tổng hợp');
  const maxHp = config.boss_max_hp || 100;

  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const curQ = questions[qIndex];
  const { bossHp, percentageDefeated, score } = evaluateBossHit(maxHp, questions.length, correctCount, config.damage_per_hit);

  const handleSelect = (optIdx: number) => {
    if (selectedOpt !== null || gameOver) return;
    setSelectedOpt(optIdx);
    const hit = optIdx === curQ.answer;
    if (hit) {
      sound.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      sound.playMistake();
    }
  };

  const handleNext = () => {
    sound.playClick();
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setGameOver(true);
      sound.playVictory();
      onComplete(score);
    }
  };

  const handleRestart = () => {
    setQIndex(0);
    setCorrectCount(0);
    setSelectedOpt(null);
    setGameOver(false);
  };

  return (
    <div className="space-y-4">
      <div className="et-well rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-amber-500">{bossName}</div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {isEn ? 'Answer each question to conquer this milestone' : 'Hoàn thành từng câu hỏi để chinh phục cột mốc'}
          </div>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex justify-between text-[11px] font-mono mb-1">
            <span>{isEn ? 'Conquest progress' : 'Tiến độ chinh phục'}</span>
            <span className="text-emerald-500 font-semibold">{percentageDefeated}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${percentageDefeated}%` }} />
          </div>
        </div>
      </div>

      {!gameOver && curQ ? (
        <div className="space-y-3">
          <div className="et-well rounded-xl p-4 text-sm font-semibold">
            <span className="font-mono text-emerald-500 mr-2">{t('lesson_question_prefix')} {qIndex + 1}/{questions.length}.</span>
            <MathText text={curQ.question} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {curQ.options.map((opt, idx) => {
              const answered = selectedOpt !== null;
              const isCorrect = idx === curQ.answer;
              const isSelected = selectedOpt === idx;
              return (
                <button
                  key={idx}
                  disabled={answered}
                  onClick={() => handleSelect(idx)}
                  className={`p-3 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                    answered
                      ? isCorrect
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-semibold'
                        : isSelected
                        ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                        : 'et-well opacity-55'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <MathText text={opt} />
                </button>
              );
            })}
          </div>
          {selectedOpt !== null && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <AlertBanner
                type={selectedOpt === curQ.answer ? 'success' : 'info'}
                message={curQ.explanation}
                className="flex-1"
              />
              <Button variant="primary" size="sm" onClick={handleNext} className="shrink-0">
                <span>{t('game_next')}</span> <ArrowRight size={14} />
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-6 space-y-3">
          <Trophy size={40} className="mx-auto text-amber-500" />
          <div className="text-base font-bold">
            {isEn
              ? `Challenge result: ${correctCount}/${questions.length} correct (${Math.round(score * 100)}%)`
              : `Kết quả thử thách: ${correctCount}/${questions.length} câu đúng (${Math.round(score * 100)}%)`}
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            {isEn ? `Remaining challenge HP: ${bossHp}/${maxHp}` : `Còn lại HP thử thách: ${bossHp}/${maxHp}`}
          </div>
          <Button variant="ghost" size="sm" onClick={handleRestart}><RotateCcw size={13} /> {t('game_retry')}</Button>
        </div>
      )}
    </div>
  );
};
