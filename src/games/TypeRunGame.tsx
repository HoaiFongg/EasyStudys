import React, { useState } from 'react';
import { useI18n } from '../i18nContext';
import { Button } from '../components/ui';
import { sound } from '../../packages/game-core/audio';
import { RotateCcw, Keyboard } from 'lucide-react';

interface TypeRunProps {
  config?: { words?: string[] };
  onComplete: (score: number) => void;
}

const DEFAULT_WORDS = ['chuot', 'ban phim', 'man hinh', 'thuat toan', 'phan cung', 'phan mem', 'an toan mang'];

export const TypeRunGame: React.FC<TypeRunProps> = ({ config, onComplete }) => {
  const { language } = useI18n();
  const isEn = language === 'en';
  const words = config?.words?.length ? config.words : DEFAULT_WORDS;
  const [wordIndex, setWordIndex] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [finished, setFinished] = useState(false);

  const currentWord = words[wordIndex] || words[words.length - 1];
  const progressPct = Math.round((wordIndex / words.length) * 100);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputVal(val);
    if (val.trim().toLowerCase() === currentWord.toLowerCase()) {
      sound.playCorrect();
      setInputVal('');
      const next = wordIndex + 1;
      setWordIndex(next);
      if (next >= words.length) {
        sound.playVictory();
        setFinished(true);
        onComplete(1.0);
      }
    } else {
      sound.playClick();
    }
  };

  return (
    <div className="space-y-5 py-2">
      <div className="et-well rounded-xl p-4 space-y-2">
        <div className="flex justify-between text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5 font-medium"><Keyboard size={14} /> {isEn ? 'Typing progress' : 'Tiến độ luyện gõ'}</span>
          <span className="font-mono font-semibold text-emerald-500">{wordIndex}/{words.length} {isEn ? 'words' : 'từ'}</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {!finished ? (
        <div className="flex flex-col items-center gap-3">
          <span className="text-xs text-[var(--text-muted)]">{isEn ? 'TYPE THE EXACT PHRASE:' : 'GÕ CHÍNH XÁC CỤM TỪ SAU:'}</span>
          <div className="font-mono text-2xl font-bold tracking-wider et-well px-6 py-3 rounded-xl text-emerald-500">
            {currentWord}
          </div>
          <input
            type="text"
            autoFocus
            value={inputVal}
            onChange={handleChange}
            placeholder={isEn ? 'Type here...' : 'Nhập từ tại đây...'}
            className="et-input w-full max-w-sm px-4 py-2.5 text-center font-mono font-semibold"
          />
        </div>
      ) : (
        <div className="text-center space-y-3 py-3">
          <div className="text-lg font-bold text-emerald-500">{isEn ? 'Typing exercise completed!' : 'Hoàn thành bài luyện gõ phím!'}</div>
          <Button variant="ghost" size="sm" onClick={() => { setWordIndex(0); setInputVal(''); setFinished(false); }}>
            <RotateCcw size={14} /> {isEn ? 'Practice again' : 'Thực hành lại'}
          </Button>
        </div>
      )}
    </div>
  );
};
