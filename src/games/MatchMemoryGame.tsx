import React, { useState, useRef, useEffect, useMemo } from 'react';
import { shuffleFisherYates } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { Button } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { RotateCcw } from 'lucide-react';

interface FlatCard { id: string; pairId: string; label: string; }
interface MatchMemoryProps {
  config?: { cards?: Array<{ id: string; name: string; match: string }> };
  onComplete: (score: number) => void;
}

const DEFAULT_PAIRS = [
  { id: 'mouse', name: 'Chuột máy tính', match: 'Thiết bị Vào' },
  { id: 'monitor', name: 'Màn hình', match: 'Thiết bị Ra' },
  { id: 'ram', name: 'RAM', match: 'Bộ nhớ tạm thời' },
  { id: 'hdd', name: 'Ổ đĩa cứng', match: 'Lưu trữ lâu dài' },
];

export const MatchMemoryGame: React.FC<MatchMemoryProps> = ({ config, onComplete }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const baseCards: FlatCard[] = useMemo(() => {
    const pairs = config?.cards?.length ? config.cards : DEFAULT_PAIRS;
    return pairs.flatMap((p) => [
      { id: `${p.id}_a`, pairId: p.id, label: p.name },
      { id: `${p.id}_b`, pairId: p.id, label: p.match },
    ]);
  }, [config]);

  const [cards, setCards] = useState<FlatCard[]>(() => shuffleFisherYates(baseCards));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const handleReset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    sound.playClick();
    setCards(shuffleFisherYates(baseCards));
    setFlipped([]);
    setMatched([]);
  };

  const handleCardClick = (card: FlatCard) => {
    if (flipped.length >= 2 || flipped.includes(card.id) || matched.includes(card.id)) return;
    sound.playClick();
    const nextFlipped = [...flipped, card.id];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [c1, c2] = nextFlipped.map((id) => cards.find((c) => c.id === id));
      if (c1 && c2 && c1.pairId === c2.pairId) {
        sound.playCorrect();
        const nextMatched = [...matched, c1.id, c2.id];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === cards.length) {
          sound.playVictory();
          onComplete(1.0);
        }
      } else {
        timerRef.current = window.setTimeout(() => {
          sound.playMistake();
          setFlipped([]);
          timerRef.current = null;
        }, 700);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
        <span className="text-xs text-[var(--text-secondary)]">{isEn ? 'Flip 2 cards with matching concepts to pair them:' : 'Lật 2 thẻ có khái niệm tương ứng để ghép cặp:'}</span>
        <Button variant="ghost" size="sm" onClick={handleReset}><RotateCcw size={13} /> {t('game_shuffle')}</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map((c) => {
          const isMatched = matched.includes(c.id);
          const isOpen = isMatched || flipped.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCardClick(c)}
              className={`min-h-[88px] rounded-xl border p-2.5 flex items-center justify-center text-center transition-all cursor-pointer ${isMatched
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500 font-semibold'
                : isOpen
                  ? 'border-amber-500 bg-amber-500/10 font-semibold'
                  : 'et-well hover:border-[var(--border-strong)]'
                }`}
            >
              {isOpen ? <span className="text-xs leading-snug"><MathText text={c.label} /></span> : <span className="font-mono text-lg text-[var(--text-muted)]">?</span>}
            </button>
          );
        })}
      </div>

      {matched.length === cards.length && cards.length > 0 && (
        <div className="text-center text-sm font-semibold text-emerald-500">
          {isEn ? 'Great job! You matched every concept pair.' : 'Chúc mừng! Em đã ghép đúng toàn bộ cặp thẻ thuật ngữ.'}
        </div>
      )}
    </div>
  );
};
