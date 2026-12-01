import React, { useState } from 'react';
import { scoreSortDrag } from '../../packages/domain/gameEngine';
import { useI18n } from '../i18nContext';
import { Button, AlertBanner } from '../components/ui';
import { MathText } from '../components/MathText';
import { sound } from '../../packages/game-core/audio';
import { CheckCircle2, RotateCcw, Lightbulb } from 'lucide-react';

interface Group { id: string; name: string; }
interface Item { id: string; name: string; group: string; icon?: string; }

const DEFAULT_GROUPS: Group[] = [{ id: 'in', name: 'Thiết bị Vào' }, { id: 'out', name: 'Thiết bị Ra' }];
const DEFAULT_ITEMS: Item[] = [
  { id: 'mouse', name: 'Chuột', group: 'in', icon: '🖱️' },
  { id: 'keyboard', name: 'Bàn phím', group: 'in', icon: '⌨️' },
  { id: 'monitor', name: 'Màn hình', group: 'out', icon: '🖥️' },
  { id: 'speaker', name: 'Loa', group: 'out', icon: '🔊' },
];

export const SortDragGame: React.FC<{ config: { groups?: Group[]; items?: Item[] }; onComplete: (score: number) => void }> = ({
  config, onComplete,
}) => {
  const { language, t } = useI18n();
  const isEn = language === 'en';
  const groups = config.groups?.length ? config.groups : (isEn ? [{ id: 'in', name: 'Input Devices' }, { id: 'out', name: 'Output Devices' }] : DEFAULT_GROUPS);
  const items = config.items?.length ? config.items : DEFAULT_ITEMS;

  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id || null);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [hints, setHints] = useState(3);
  const [submitted, setSubmitted] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);

  const placeIn = (groupId: string) => {
    if (!selectedId || submitted) return;
    sound.playJump();
    const next = { ...placements, [selectedId]: groupId };
    setPlacements(next);
    const rem = items.find((i) => !next[i.id]);
    if (rem) setSelectedId(rem.id);
  };

  const useHint = () => {
    if (hints <= 0 || submitted) return;
    const cand = items.find((i) => i.id === selectedId && placements[i.id] !== i.group) || items.find((i) => placements[i.id] !== i.group);
    if (!cand) return;
    const next = { ...placements, [cand.id]: cand.group };
    setPlacements(next);
    setHints((h) => h - 1);
    setSelectedId(items.find((i) => !next[i.id])?.id || cand.id);
  };

  const submit = () => {
    const score = scoreSortDrag(items, placements);
    const correct = items.filter((i) => placements[i.id] === i.group).length;
    setSubmitted(true);
    if (score >= 0.8) { sound.playCorrect(); setMsg({ type: 'success', text: isEn ? `Accurate: ${correct}/${items.length} items!` : `Chính xác ${correct}/${items.length} mục!` }); }
    else { sound.playMistake(); setMsg({ type: 'warning', text: isEn ? `${correct}/${items.length} correct. Click Reset to improve.` : `Đúng ${correct}/${items.length}. Bấm Làm lại để cải thiện nhé.` }); }
    onComplete(score);
  };

  const reset = () => { setPlacements({}); setSelectedId(items[0]?.id || null); setSubmitted(false); setMsg(null); };

  return (
    <div className="space-y-4">
      <div className="et-well rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-secondary)]">{isEn ? 'Select an item below, then click its target group.' : 'Chọn thẻ bên dưới rồi nhấp vào nhóm đích tương ứng.'}</span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={useHint} disabled={hints <= 0 || submitted}><Lightbulb size={13} className="text-amber-500" /> {t('game_hint')} ({hints})</Button>
          <Button variant="ghost" size="sm" onClick={reset}><RotateCcw size={13} /> {t('game_reset')}</Button>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${groups.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-3`}>
        {groups.map((g) => {
          const list = items.filter((it) => placements[it.id] === g.id);
          return (
            <div key={g.id} onClick={() => placeIn(g.id)} className="et-well rounded-xl border-dashed border-2 border-[var(--border-strong)] hover:border-[var(--accent)] p-4 min-h-[120px] cursor-pointer">
              <div className="flex justify-between text-xs font-semibold border-b border-[var(--border-subtle)] pb-2 mb-2.5">
                <span className="text-[var(--accent)]"><MathText text={g.name} /></span>
                <span className="font-mono text-[var(--text-muted)]">{list.length}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {list.map((it) => (
                  <span key={it.id} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1 text-xs inline-flex items-center gap-1">
                    {it.icon || '•'} <MathText text={it.name} /> {submitted && (it.group === g.id ? '✓' : '✕')}
                  </span>
                ))}
                {!list.length && <span className="text-xs text-[var(--text-muted)] italic py-3 w-full text-center">{isEn ? 'Click here to place' : 'Nhấp vào đây để xếp'}</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            disabled={submitted}
            onClick={() => { sound.playClick(); setSelectedId(it.id); }}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${
              selectedId === it.id ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : placements[it.id] ? 'et-well opacity-55' : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
            }`}
          >
            <span>{it.icon || '📦'}</span>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate"><MathText text={it.name} /></div>
              <div className="text-[10px] text-[var(--text-muted)]">{placements[it.id] ? (isEn ? 'Placed' : 'Đã xếp') : (isEn ? 'Unplaced' : 'Chưa xếp')}</div>
            </div>
          </button>
        ))}
      </div>

      {msg && <AlertBanner type={msg.type} message={msg.text} />}
      <div className="flex justify-end">
        <Button variant="primary" size="md" onClick={submit} disabled={!items.every((i) => placements[i.id]) || submitted}>
          <CheckCircle2 size={14} /> {t('game_check')}
        </Button>
      </div>
    </div>
  );
};
