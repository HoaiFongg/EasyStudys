import React, { useState, useMemo, useEffect } from 'react';
import { useI18n } from '../i18nContext';
import { AlertBanner, Button } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { Bug, CheckCircle2 } from 'lucide-react';

interface CodeLine { lineNum: number; code: string; isBug: boolean; correction: string; }
interface BugHuntProps {
  config?: { prompt?: string; codeLines?: CodeLine[] };
  onComplete: (score: number) => void;
}

const DEFAULT_CODE: CodeLine[] = [
  { lineNum: 1, code: 'tong = 0', isBug: false, correction: '' },
  { lineNum: 2, code: 'for i in range(1, 6):', isBug: false, correction: '' },
  { lineNum: 3, code: '    tong = tong - i  # Cần cộng dồn vào tong', isBug: true, correction: '    tong = tong + i' },
  { lineNum: 4, code: 'print("Tổng:", tong)', isBug: false, correction: '' },
];

export const BugHuntGame: React.FC<BugHuntProps> = ({ config, onComplete }) => {
  const { language } = useI18n();
  const isEn = language === 'en';
  const initialLines = useMemo(() => (config?.codeLines?.length ? config.codeLines : DEFAULT_CODE), [config]);
  const [lines, setLines] = useState<CodeLine[]>(initialLines);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [fixed, setFixed] = useState(false);
  const [mistakeMsg, setMistakeMsg] = useState<string | null>(null);

  useEffect(() => {
    setLines(initialLines);
  }, [initialLines]);

  const handleFix = () => {
    const target = lines.find((l) => l.lineNum === selectedLine);
    if (!target) return;
    if (target.isBug) {
      sound.playVictory();
      setFixed(true);
      setMistakeMsg(null);
      setLines((prev) => prev.map((l) => (l.lineNum === target.lineNum ? { ...l, code: l.correction, isBug: false } : l)));
      onComplete(1.0);
    } else {
      sound.playMistake();
      setMistakeMsg(
        isEn
          ? `Line ${target.lineNum} works properly. Inspect another line!`
          : `Dòng ${target.lineNum} đang hoạt động đúng. Hãy kiểm tra lại dòng khác nhé!`
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-rose-500">
        <Bug size={16} />{' '}
        <MathText
          text={
            config?.prompt ||
            (isEn
              ? 'Find and fix the line of code causing a logic bug below:'
              : 'Truy tìm và sửa dòng lệnh gây lỗi logic trong đoạn mã sau:')
          }
        />
      </div>

      <div className="rounded-xl bg-slate-950 text-slate-100 border border-slate-800 p-4 font-mono text-xs sm:text-sm space-y-1">
        {lines.map((l) => (
          <button
            key={l.lineNum}
            type="button"
            disabled={fixed}
            onClick={() => { sound.playClick(); setSelectedLine(l.lineNum); setMistakeMsg(null); }}
            className={`w-full text-left flex items-center gap-3 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
              selectedLine === l.lineNum ? 'bg-amber-500/20 border-l-4 border-amber-400' : 'hover:bg-slate-900'
            }`}
          >
            <span className="text-slate-500 w-5 select-none">{l.lineNum}</span>
            <span className={l.isBug ? 'text-rose-300' : 'text-emerald-300'}><MathText text={l.code} /></span>
          </button>
        ))}
      </div>

      {mistakeMsg && <AlertBanner type="warning" message={mistakeMsg} />}

      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-muted)]">
          {selectedLine
            ? isEn
              ? `Selected line ${selectedLine}`
              : `Đang chọn dòng ${selectedLine}`
            : isEn
            ? 'Click the buggy line of code'
            : 'Nhấp vào dòng lệnh có lỗi'}
        </span>
        {!fixed ? (
          <Button variant="danger" size="sm" onClick={handleFix} disabled={!selectedLine}>
            <Bug size={14} /> {isEn ? 'Fix this line' : 'Sửa lỗi dòng này'}
          </Button>
        ) : (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
            <CheckCircle2 size={16} /> {isEn ? 'Bug fixed accurately!' : 'Đã khắc phục lỗi chính xác!'}
          </span>
        )}
      </div>
    </div>
  );
};
