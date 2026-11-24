import React, { useState, useRef, useEffect } from 'react';
import { Grade, CurriculumNode } from '../../packages/domain/types';
import { useI18n } from '../i18nContext';
import { sound } from '../../packages/game-core/audio';
import { BookOpen, ChevronDown, Check, RotateCcw } from 'lucide-react';

export type TextbookFilterId = 'all' | 'kntt' | 'canhdieu' | 'ctst';

export interface TextbookOption {
  id: TextbookFilterId;
  name: string;
  fullName: string;
  publisher: string;
  count: number;
}

interface TextbookSelectorProps {
  selectedBook: TextbookFilterId;
  onSelectBook: (id: TextbookFilterId) => void;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  isLight: boolean;
}

export const TextbookSelector: React.FC<TextbookSelectorProps> = ({
  selectedBook,
  onSelectBook,
  selectedGrade,
  nodes,
  isLight,
}) => {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const nodesInGrade = nodes.filter((n) => n.grade === selectedGrade);
  const totalCount = nodesInGrade.length;
  const knttCount = nodesInGrade.filter((n) => !!n.textbook_mapping?.kntt).length;
  const canhdieuCount = nodesInGrade.filter((n) => !!n.textbook_mapping?.canhdieu).length;
  const ctstCount = nodesInGrade.filter((n) => !!n.textbook_mapping?.ctst).length;

  const options: TextbookOption[] = [
    {
      id: 'all',
      name: t('filter_all'),
      fullName: t('textbook_list_all'),
      publisher: t('textbook_list_all_desc'),
      count: totalCount,
    },
    {
      id: 'kntt',
      name: t('filter_kntt'),
      fullName: t('textbook_list_kntt'),
      publisher: t('textbook_list_kntt_desc'),
      count: knttCount,
    },
    {
      id: 'canhdieu',
      name: t('filter_canhdieu'),
      fullName: t('textbook_list_canhdieu'),
      publisher: t('textbook_list_canhdieu_desc'),
      count: canhdieuCount,
    },
    {
      id: 'ctst',
      name: t('filter_ctst'),
      fullName: t('textbook_list_ctst'),
      publisher: t('textbook_list_ctst_desc'),
      count: ctstCount,
    },
  ];

  const currentOption = options.find((o) => o.id === selectedBook) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    sound.playClick();
    setIsOpen((prev) => !prev);
  };

  const handleSelect = (id: TextbookFilterId) => {
    sound.playClick();
    onSelectBook(id);
    setIsOpen(false);
  };

  return (
    <div
      className={`border rounded w-full p-3.5 transition-colors ${
        isLight
          ? 'bg-white border-[#e2e8f0]'
          : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Tiêu đề & Thông điệp sư phạm */}
        <div className="flex items-center gap-2.5">
          <div
            className={`w-7 h-7 flex items-center justify-center border rounded ${
              isLight
                ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]'
                : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
            }`}
          >
            <BookOpen size={14} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold ${
                isLight ? 'text-[#171717]' : 'text-[#ededed]'
              }`}>
                {t('textbook_list_heading')}
              </span>
              <span className={`text-[10px] px-1.5 py-0.2 font-mono rounded border ${
                isLight
                  ? 'bg-[#f4f4f5] text-[#525252] border-[#e2e8f0]'
                  : 'bg-[#141415] text-[#a1a1a6] border-[rgba(255,255,255,0.08)]'
              }`}>
                Lớp {selectedGrade}
              </span>
            </div>
            <p className={`text-[11px] leading-tight mt-0.5 ${
              isLight ? 'text-[#737373]' : 'text-[#85858b]'
            }`}>
              {t('textbook_list_select_hint')} ({currentOption.count} {t('textbook_list_matched')})
            </p>
          </div>
        </div>

        {/* Hộp chọn Danh sách (Dropdown List Selector) */}
        <div className="relative flex items-center gap-2" ref={dropdownRef}>
          {/* Nút bấm mở danh sách (Trigger) */}
          <button
            type="button"
            onClick={handleToggle}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className={`flex items-center justify-between gap-3 px-3 py-1.5 min-w-[260px] sm:min-w-[320px] text-xs font-medium rounded transition-colors border cursor-pointer select-none ${
              isOpen
                ? isLight
                  ? 'bg-[#f4f4f5] text-[#171717] border-[#94a3b8]'
                  : 'bg-[#232325] text-[#ededed] border-[#ededed]'
                : isLight
                ? 'bg-white text-[#171717] border-[#e2e8f0] hover:bg-[#f4f4f5]'
                : 'bg-[#141415] text-[#ededed] border-[rgba(255,255,255,0.08)] hover:bg-[#232325]'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <span className="w-2 h-2 rounded-full bg-[#d97706] shrink-0" />
              <span className="truncate">{currentOption.fullName}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded font-mono tabular-nums ${
                  isLight
                    ? 'bg-[#f4f4f5] text-[#737373]'
                    : 'bg-[#19191b] text-[#85858b]'
                }`}
              >
                {currentOption.count} bài
              </span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-150 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {/* Nút reset nhanh nếu đang chọn 1 bộ sách riêng lẻ */}
          {selectedBook !== 'all' && (
            <button
              type="button"
              onClick={() => handleSelect('all')}
              title="Xem tất cả bộ SGK"
              className={`p-1.5 border rounded cursor-pointer transition-colors ${
                isLight
                  ? 'bg-white border-[#e2e8f0] text-[#525252] hover:bg-[#f4f4f5]'
                  : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6] hover:bg-[#232325]'
              }`}
            >
              <RotateCcw size={13} />
            </button>
          )}

          {/* Menu Danh Sách Thả Xuống (Dropdown List) */}
          {isOpen && (
            <div
              role="listbox"
              className={`absolute right-0 top-full mt-1.5 w-full sm:w-[380px] max-w-[95vw] border rounded z-40 p-2 shadow-md ${
                isLight
                  ? 'bg-white border-[#e2e8f0]'
                  : 'bg-[#19191b] border-[rgba(255,255,255,0.12)]'
              }`}
            >
              <div
                className={`px-2 py-1 mb-1 text-[11px] font-medium border-b ${
                  isLight
                    ? 'text-[#737373] border-[#e2e8f0]'
                    : 'text-[#85858b] border-[rgba(255,255,255,0.08)]'
                }`}
              >
                Danh sách bộ sách giáo khoa
              </div>

              <div className="space-y-1">
                {options.map((opt) => {
                  const isSelected = selectedBook === opt.id;
                  return (
                    <div
                      key={opt.id}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(opt.id)}
                      className={`flex items-center justify-between p-2 rounded transition-colors cursor-pointer select-none ${
                        isSelected
                          ? isLight
                            ? 'bg-[#f4f4f5] text-[#171717] font-medium'
                            : 'bg-[#232325] text-[#ededed] font-medium'
                          : isLight
                          ? 'text-[#525252] hover:bg-[#f4f4f5]'
                          : 'text-[#a1a1a6] hover:bg-[#232325]'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate mr-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isSelected
                              ? 'bg-[#d97706]'
                              : isLight ? 'bg-[#cbd5e1]' : 'bg-[#3f3f46]'
                          }`}
                        />
                        <div className="truncate">
                          <div className={`text-xs truncate ${
                            isSelected
                              ? isLight ? 'text-[#171717]' : 'text-[#ededed]'
                              : isLight ? 'text-[#525252]' : 'text-[#a1a1a6]'
                          }`}>
                            {opt.fullName}
                          </div>
                          <div className={`text-[10px] truncate ${
                            isLight ? 'text-[#737373]' : 'text-[#85858b]'
                          }`}>
                            {opt.publisher}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-mono tabular-nums ${
                            isSelected
                              ? isLight
                                ? 'bg-[#171717] text-white'
                                : 'bg-[#ededed] text-[#171717]'
                              : isLight
                              ? 'bg-[#f4f4f5] text-[#737373]'
                              : 'bg-[#141415] text-[#85858b]'
                          }`}
                        >
                          {opt.count} bài
                        </span>
                        {isSelected && (
                          <Check size={13} className="text-[#d97706]" strokeWidth={2.5} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                className={`mt-2 pt-1.5 text-[10px] text-center border-t ${
                  isLight
                    ? 'text-[#737373] border-[#e2e8f0]'
                    : 'text-[#85858b] border-[rgba(255,255,255,0.08)]'
                }`}
              >
                Hỗ trợ học sinh tự học và ôn tập kiến thức Tin học
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
