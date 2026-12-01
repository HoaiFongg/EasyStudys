import React, { useState } from 'react';
import { evaluateLogicPuzzle } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { Button, AlertBanner } from '../components/ui';
import { sound } from '../../packages/game-core/audio';
import { CheckCircle2, Zap } from 'lucide-react';

interface LogicPuzzleProps {
  config: { weights?: number[]; target_values?: number[]; puzzle_type?: string };
  onComplete: (score: number) => void;
}

export const LogicPuzzleGame: React.FC<LogicPuzzleProps> = ({ config, onComplete }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const isGate = config.puzzle_type === 'gate_circuit';
  const weights = config.weights?.length ? config.weights : [8, 4, 2, 1];
  const targets = config.target_values?.length ? config.target_values : [5, 9, 13];

  const [targetIdx, setTargetIdx] = useState(0);
  const [bits, setBits] = useState<number[]>(() => Array(weights.length).fill(0));
  const [solvedCount, setSolvedCount] = useState(0);
  const [msg, setMsg] = useState<{ type: 'success' | 'warning'; msg: string } | null>(null);

  const [gateA, setGateA] = useState(1);
  const [gateB, setGateB] = useState(0);
  const [gate, setGate] = useState<'AND' | 'OR' | 'NOT'>('AND');

  const currentSum = evaluateLogicPuzzle(bits, weights);
  const targetVal = targets[targetIdx] ?? targets[0];

  const checkBinary = () => {
    if (currentSum === targetVal) {
      sound.playCorrect();
      const nextSolved = solvedCount + 1;
      setSolvedCount(nextSolved);
      if (targetIdx + 1 < targets.length) {
        setTargetIdx((i) => i + 1);
        setBits(Array(weights.length).fill(0));
        setMsg({ type: 'success', msg: isEn ? `Correct! Solved ${nextSolved}/${targets.length} values.` : `Chính xác! Đã giải ${nextSolved}/${targets.length} mã.` });
      } else {
        sound.playVictory();
        setMsg({ type: 'success', msg: isEn ? 'Excellent! All binary puzzles solved.' : 'Xuất sắc! Đã giải toàn bộ mã nhị phân.' });
        onComplete(1.0);
      }
    } else {
      sound.playMistake();
      setMsg({ type: 'warning', msg: isEn ? `Current sum is ${currentSum}, target is ${targetVal}.` : `Tổng hiện tại là ${currentSum}, cần đạt ${targetVal}.` });
    }
  };

  if (isGate) {
    const out = gate === 'AND' ? (gateA && gateB ? 1 : 0) : gate === 'OR' ? (gateA || gateB ? 1 : 0) : gateA ? 0 : 1;
    return (
      <div className="flex flex-col items-center gap-5 py-2">
        <div className="text-xs font-semibold text-[var(--text-muted)]">{isEn ? 'DIGITAL LOGIC GATE SIMULATOR' : 'MÔ PHỎNG CỔNG LOGIC SỐ'}</div>
        <div className="et-well rounded-xl p-5 flex items-center gap-4 flex-wrap justify-center">
          <div className="flex flex-col gap-2">
            <Button variant={gateA ? 'primary' : 'ghost'} size="sm" onClick={() => setGateA(gateA ? 0 : 1)}>{isEn ? 'Input A' : 'Đầu vào A'}: {gateA}</Button>
            {gate !== 'NOT' && (
              <Button variant={gateB ? 'primary' : 'ghost'} size="sm" onClick={() => setGateB(gateB ? 0 : 1)}>{isEn ? 'Input B' : 'Đầu vào B'}: {gateB}</Button>
            )}
          </div>
          <span className="font-mono text-emerald-500">→</span>
          <div className="flex flex-col items-center gap-2">
            <span className="px-4 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold">{isEn ? 'Gate' : 'Cổng'} {gate}</span>
            <div className="flex gap-1">
              {(['AND', 'OR', 'NOT'] as const).map((g) => (
                <button key={g} onClick={() => setGate(g)} className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer ${gate === g ? 'bg-[var(--accent)] text-white border-[var(--accent-border)]' : 'et-well'}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <span className="font-mono text-emerald-500">→</span>
          <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${out ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-md' : 'et-well text-[var(--text-muted)]'}`}>
            <Zap size={20} />
          </div>
        </div>
        <Button variant="primary" size="md" onClick={() => { sound.playVictory(); onComplete(1.0); }}>
          <CheckCircle2 size={15} /> {isEn ? 'Complete Lab Simulation' : 'Hoàn thành bài thí nghiệm'}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <div className="text-center">
        <span className="text-xs text-[var(--text-muted)]">{isEn ? 'TARGET DECIMAL VALUE FOR BINARY:' : 'MÃ SỐ CẦN BIỂU DIỄN NHỊ PHÂN:'}</span>
        <div className="font-mono text-4xl font-bold text-amber-500 mt-1">{targetVal}</div>
        <div className="text-xs text-emerald-500 mt-1">{isEn ? 'Progress' : 'Tiến độ'}: {solvedCount}/{targets.length}</div>
      </div>

      <div className="grid gap-3 w-full max-w-md" style={{ gridTemplateColumns: `repeat(${weights.length}, minmax(0, 1fr))` }}>
        {weights.map((w, idx) => {
          const isOn = bits[idx] === 1;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                sound.playJump();
                setBits((prev) => prev.map((v, i) => (i === idx ? (v ? 0 : 1) : v)));
              }}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                isOn ? 'border-emerald-500 bg-[var(--accent-soft)]' : 'et-well hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="font-mono text-xs text-[var(--text-muted)]">+{w}</span>
              <span className={`w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-sm ${isOn ? 'bg-emerald-600 text-white' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'}`}>
                {bits[idx] || 0}
              </span>
              <span className="text-[10px] font-medium">{isOn ? (isEn ? 'ON (1)' : 'BẬT (1)') : (isEn ? 'OFF (0)' : 'TẮT (0)')}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">{isEn ? 'Current sum:' : 'Tổng hiện tại:'} <strong className="font-mono text-sky-500">{currentSum}</strong></span>
        <Button variant="primary" size="md" onClick={checkBinary}><CheckCircle2 size={15} /> {t('game_check')}</Button>
      </div>
      {msg && <AlertBanner type={msg.type} message={msg.msg} className="w-full max-w-md" />}
    </div>
  );
};
