import React, { useState, useRef, useEffect } from 'react';
import { Grade, CurriculumNode } from '../../packages/domain/types';
import { countByTextbook, TextbookFilterId } from '../../packages/domain/curriculumFilter';
import { useI18n } from '../i18nContext';
import { sound } from '../../packages/game-core/audio';
import { BookOpen, ChevronDown, Check, RotateCcw } from 'lucide-react';

export type { TextbookFilterId };

interface TextbookSelectorProps {
  selectedBook: TextbookFilterId;
  onSelectBook: (id: TextbookFilterId) => void;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
}

export const TextbookSelector: React.FC<TextbookSelectorProps> = ({
  selectedBook,
  onSelectBook,
  selectedGrade,
  nodes,
}) => {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const counts = countByTextbook(nodes, selectedGrade);

  const options = [
    { id: 'all' as const, fullName: t('textbook_list_all'), publisher: t('textbook_list_all_desc'), count: counts.all, dot: 'bg-emerald-500' },
    { id: 'kntt' as const, fullName: t('textbook_list_kntt'), publisher: t('textbook_list_kntt_desc'), count: counts.kntt, dot: 'bg-emerald-500' },
    { id: 'canhdieu' as const, fullName: t('textbook_list_canhdieu'), publisher: t('textbook_list_canhdieu_desc'), count: counts.canhdieu, dot: 'bg-amber-500' },
    { id: 'ctst' as const, fullName: t('textbook_list_ctst'), publisher: t('textbook_list_ctst_desc'), count: counts.ctst, dot: 'bg-sky-500' },
  ];

  const current = options.find((o) => o.id === selectedBook) || options[0];

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  return (
    <div className="et-surface rounded-xl w-full p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 flex items-center justify-center rounded-lg et-well text-emerald-500 shrink-0">
          <BookOpen size={17} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">{t('textbook_list_heading')}</span>
            <span className="text-[10px] px-2 py-0.5 font-mono rounded-md et-well text-[var(--text-secondary)]">
              {t('grade_prefix')} {selectedGrade}
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            {t('textbook_list_select_hint')} ({current.count} {t('textbook_list_matched')})
          </p>
        </div>
      </div>

      <div className="relative flex items-center gap-2" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setIsOpen((p) => !p);
          }}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          className="flex items-center justify-between gap-3 px-3.5 py-2 min-w-[260px] sm:min-w-[320px] text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 truncate">
            <span className={`w-2 h-2 rounded-full shrink-0 ${current.dot}`} />
            <span className="truncate">{current.fullName}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-muted)] font-mono tabular-nums">
              {current.count} {t('lessons_suffix')}
            </span>
            <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {selectedBook !== 'all' && (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSelectBook('all');
            }}
            title="Xem tất cả bộ SGK"
            className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] cursor-pointer"
          >
            <RotateCcw size={14} />
          </button>
        )}

        {isOpen && (
          <div
            role="listbox"
            className="absolute right-0 top-full mt-2 w-full sm:w-[380px] max-w-[95vw] et-surface rounded-xl z-40 p-2 space-y-1 anim-modal-in"
            style={{ boxShadow: 'var(--shadow-modal)' }}
          >
            {options.map((opt) => {
              const selected = selectedBook === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    sound.playClick();
                    onSelectBook(opt.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    selected ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium' : 'hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate mr-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${selected ? opt.dot : 'bg-[var(--border-strong)]'}`} />
                    <div className="truncate">
                      <div className="text-xs truncate">{opt.fullName}</div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate">{opt.publisher}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-[var(--bg-surface)] text-[var(--text-muted)]">
                      {opt.count}
                    </span>
                    {selected && <Check size={13} className="text-emerald-500" />}
                  </div>
                </button>
              );
            })}
            <div className="pt-1.5 border-t border-[var(--border-subtle)] text-[10px] text-center text-[var(--text-muted)]">
              Hỗ trợ học sinh tự học và ôn tập kiến thức Tin học
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
