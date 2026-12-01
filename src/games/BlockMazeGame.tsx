import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18nContext';
import { Button } from '../components/ui';
import { sound } from '../../packages/game-core/audio';
import { Play, RotateCcw, ArrowUp, RotateCcw as TurnLeft, RotateCw as TurnRight, Repeat } from 'lucide-react';
import { expandMazeCommands, MazeCommand, MazeDirection, MazePos } from '../../packages/domain/gameEngine';

interface BlockMazeProps {
  config: {
    grid_size?: number;
    start?: MazePos;
    target?: { x: number; y: number };
    walls?: Array<{ x: number; y: number }>;
    max_blocks?: number;
    allowed_blocks?: MazeCommand[];
  };
  onComplete: (score: number) => void;
}

const DIRS: readonly MazeDirection[] = ['N', 'E', 'S', 'W'];
const ARROWS: Record<MazeDirection, string> = { N: '↑', E: '→', S: '↓', W: '←' };

export const BlockMazeGame: React.FC<BlockMazeProps> = ({ config, onComplete }) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const N = config.grid_size || 4;
  const start = config.start || { x: 0, y: 0, dir: 'E' };
  const target = config.target || { x: 2, y: 2 };
  const walls = config.walls || [{ x: 1, y: 0 }, { x: 1, y: 1 }];
  const maxBlocks = config.max_blocks || 8;
  const allowed = new Set<MazeCommand>(config.allowed_blocks || ['forward', 'turn_left', 'turn_right', 'repeat_2']);

  const [cmds, setCmds] = useState<MazeCommand[]>([]);
  const [pos, setPos] = useState<MazePos>(start);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const timerRef = React.useRef(0);

  useEffect(() => () => { timerRef.current++; }, []);

  const runCode = async () => {
    if (!cmds.length || running) return;
    const id = ++timerRef.current;
    setRunning(true);
    setMsg(isEn ? 'Running algorithm...' : 'Đang chạy thuật toán...');
    const cur = { ...start };
    setPos(cur);

    for (const s of expandMazeCommands(cmds)) {
      await new Promise((r) => setTimeout(r, 340));
      if (timerRef.current !== id) return;
      sound.playJump();
      if (s === 'turn_left') cur.dir = DIRS[(DIRS.indexOf(cur.dir) + 3) % 4];
      else if (s === 'turn_right') cur.dir = DIRS[(DIRS.indexOf(cur.dir) + 1) % 4];
      else {
        const nx = cur.x + (cur.dir === 'E' ? 1 : cur.dir === 'W' ? -1 : 0);
        const ny = cur.y + (cur.dir === 'S' ? 1 : cur.dir === 'N' ? -1 : 0);
        if (nx < 0 || nx >= N || ny < 0 || ny >= N || walls.some((w) => w.x === nx && w.y === ny)) {
          sound.playMistake();
          setMsg(isEn ? 'Robot hit an obstacle!' : 'Robot va phải chướng ngại vật!');
          setRunning(false);
          return;
        }
        cur.x = nx; cur.y = ny;
      }
      setPos({ ...cur });
    }
    if (timerRef.current !== id) return;
    const ok = cur.x === target.x && cur.y === target.y;
    if (ok) { sound.playVictory(); setMsg(isEn ? 'Success! Robot reached the target.' : 'Hoàn thành! Robot đã đến đích.'); onComplete(1); }
    else { sound.playMistake(); setMsg(isEn ? 'Robot did not reach the target yet.' : 'Robot chưa tới đích.'); onComplete(0.4); }
    setRunning(false);
  };

  const reset = () => { timerRef.current++; setRunning(false); setPos(start); setCmds([]); setMsg(null); };

  const palette: Array<[MazeCommand, string, React.ElementType, 'blue' | 'ghost' | 'accent']> = [
    ['forward', isEn ? 'Move Forward' : 'Đi tới', ArrowUp, 'blue'],
    ['turn_left', isEn ? 'Turn Left' : 'Quay trái', TurnLeft, 'ghost'],
    ['turn_right', isEn ? 'Turn Right' : 'Quay phải', TurnRight, 'ghost'],
    ...(allowed.has('repeat_2') ? [['repeat_2', isEn ? 'Repeat 2x' : 'Lặp 2x', Repeat, 'accent'] as [MazeCommand, string, React.ElementType, 'accent']] : []),
  ];

  return (
    <div className="flex flex-col md:flex-row gap-5">
      <div className="flex-1 flex flex-col items-center justify-center et-well rounded-xl p-4 gap-2.5">
        <div className="grid gap-1.5 p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`, width: 248, height: 248 }}>
          {Array.from({ length: N * N }).map((_, idx) => {
            const x = idx % N; const y = Math.floor(idx / N);
            const isR = pos.x === x && pos.y === y;
            const isT = target.x === x && target.y === y;
            const isW = walls.some((w) => w.x === x && w.y === y);
            return (
              <div key={idx} className={`rounded-md border flex items-center justify-center text-sm font-bold ${isW ? 'bg-slate-500/25 border-slate-500/30' : isT ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-500' : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)]'}`}>
                {isW && '■'}{isT && !isR && '★'}{isR && <span className="text-emerald-500 font-mono">{ARROWS[pos.dir]}</span>}
              </div>
            );
          })}
        </div>
        {msg && <span className="text-xs font-medium text-amber-500">{msg}</span>}
      </div>

      <div className="flex-1 flex flex-col justify-between gap-3">
        <div className="grid grid-cols-2 gap-2">
          {palette.map(([cmd, lbl, Icon, v]) => (
            <Button key={cmd} variant={v} size="sm" onClick={() => !running && cmds.length < maxBlocks && setCmds((p) => [...p, cmd])} disabled={running || cmds.length >= maxBlocks}>
              <Icon size={13} /> {lbl}
            </Button>
          ))}
        </div>
        <div className="et-well rounded-xl p-3 min-h-[110px]">
          <div className="flex justify-between text-[11px] text-[var(--text-muted)] mb-2"><span>{isEn ? 'Program' : 'Chương trình'}</span><span className="font-mono">{cmds.length}/{maxBlocks}</span></div>
          <div className="flex flex-wrap gap-1.5">
            {cmds.map((c, i) => (
              <button key={i} disabled={running} onClick={() => setCmds((p) => p.filter((_, idx) => idx !== i))} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1 rounded text-xs cursor-pointer">
                {i + 1}. {c === 'forward' ? (isEn ? 'Fwd' : 'Tới') : c === 'turn_left' ? (isEn ? 'Left' : 'Trái') : c === 'turn_right' ? (isEn ? 'Right' : 'Phải') : '2x'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={reset}><RotateCcw size={13} /> {t('game_reset')}</Button>
          <Button variant="primary" size="sm" onClick={runCode} disabled={running || !cmds.length}><Play size={13} /> {isEn ? 'Run' : 'Chạy'}</Button>
        </div>
      </div>
    </div>
  );
};
