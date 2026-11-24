import React, { useState } from 'react';
import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, GameTemplateType } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS } from '../../packages/domain/account';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { PixelCard } from './PixelCard';
import { PixelButton } from './PixelButton';
import { PixelMascot } from './PixelMascot';
import { PixelElementaryIcon, PixelMiddleSchoolIcon, PixelHighSchoolIcon, PixelStarIcon } from './PixelIcons';
import { TextbookSelector, TextbookFilterId } from './TextbookSelector';
import { sound } from '../../packages/game-core/audio';
import { Lock, BookOpen, Clock, GraduationCap } from 'lucide-react';

const getTemplateLabel = (template: GameTemplateType): string => {
  switch (template) {
    case 'sort-drag':
      return 'Kéo thả phân loại';
    case 'block-maze':
      return 'Thuật toán mê cung';
    case 'logic-puzzle':
      return 'Câu đố tư duy số';
    case 'type-run':
      return 'Luyện gõ bàn phím';
    case 'match-memory':
      return 'Ghép đôi kiến thức';
    case 'branch-story':
      return 'Xử lý tình huống';
    case 'bug-hunt':
      return 'Tìm & sửa lỗi';
    case 'boss-quiz':
      return 'Trắc nghiệm củng cố';
    default:
      return 'Bài tập tương tác';
  }
};

interface WorldMapProps {
  currentWorld: CurriculumWorld;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  mastery: Record<string, NodeMasteryRecord>;
  onSelectNode: (node: CurriculumNode) => void;
  onGradeChange?: (grade: Grade) => void;
}

export const WorldMap: React.FC<WorldMapProps> = ({
  currentWorld,
  selectedGrade,
  nodes,
  mastery,
  onSelectNode,
  onGradeChange,
}) => {
  const { t } = useI18n();
  const { effectiveTheme } = useTheme();
  const isLight = effectiveTheme === 'light';
  const [selectedBook, setSelectedBook] = useState<TextbookFilterId>('all');

  const isElementary = [3, 4, 5].includes(selectedGrade);
  const isMiddleSchool = [6, 7, 8, 9].includes(selectedGrade);
  const isHighSchool = [10, 11, 12].includes(selectedGrade);

  const [mascotBubble, setMascotBubble] = useState<string | null>(null);

  const handleMascotInteract = () => {
    sound.playJump();
    const quotes = [
      'Mỗi bài học Tin học hôm nay là một bước tiến rèn luyện tư duy số.',
      'Sẵn sàng chinh phục bài học mới nào!',
      'Học tập chăm chỉ, tư duy thuật toán sắc bén!',
      'Kỹ năng số là hành trang vững bước vào tương lai của em!',
      'Em đang làm rất tốt, cùng hoàn thành trọn vẹn 3 sao nhé!',
    ];
    const nextQuote = quotes[Math.floor(Math.random() * quotes.length)];
    setMascotBubble(nextQuote);
  };

  const activeAccount = AccountManager.getActiveAccount();
  const currentMascotId = activeAccount?.avatarId || 'tin_bot';
  const currentMascot = AVATAR_OPTIONS.find((a) => a.id === currentMascotId) || AVATAR_OPTIONS[0];

  const currentLevelLabel = isElementary
    ? t('level_elementary_full')
    : isMiddleSchool
    ? t('level_middle_full')
    : t('level_high_full');

  const currentLevelGrades: Grade[] = isElementary
    ? [3, 4, 5]
    : isMiddleSchool
    ? [6, 7, 8, 9]
    : [10, 11, 12];

  const filteredNodes = nodes
    .filter((n) => n.grade === selectedGrade)
    .filter((n) => {
      if (selectedBook === 'all') return true;
      if (selectedBook === 'kntt') return !!n.textbook_mapping?.kntt;
      if (selectedBook === 'canhdieu') return !!n.textbook_mapping?.canhdieu;
      if (selectedBook === 'ctst') return !!n.textbook_mapping?.ctst;
      return true;
    });

  return (
    <div className="flex flex-col gap-6 w-full anim-pixel-fade-up">
      {/* KHỐI ĐIỀU HƯỚNG CẤP HỌC & KHỐI LỚP PHỔ THÔNG */}
      <div className={`border rounded p-4 sm:p-5 flex flex-col gap-4 w-full transition-colors ${
        isLight
          ? 'bg-white border-[#e2e8f0]'
          : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
      }`}>
        {/* Hàng 1: Chọn Cấp học */}
        <div className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <GraduationCap className={isLight ? 'text-[#737373]' : 'text-[#85858b]'} size={16} />
              <span className={`text-xs font-semibold ${
                isLight ? 'text-[#171717]' : 'text-[#ededed]'
              }`}>
                Bậc cấp học
              </span>
            </div>
            <span className={`text-xs ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
              Đang chọn: <strong className={isLight ? 'text-[#171717]' : 'text-[#ededed]'}>{currentLevelLabel}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
            {/* Cấp Tiểu học */}
            <button
              onClick={() => {
                sound.playClick();
                if (!isElementary && onGradeChange) {
                  onGradeChange(3);
                }
              }}
              className={`p-3.5 text-left border rounded transition-colors cursor-pointer relative ${
                isElementary
                  ? isLight
                    ? 'bg-[#f4f4f5] border-[#d97706] shadow-sm'
                    : 'bg-[#232325] border-[#f59e0b]'
                  : isLight
                  ? 'bg-white border-[#e2e8f0] hover:bg-[#f4f4f5]'
                  : 'bg-[#141415] border-[rgba(255,255,255,0.08)] hover:bg-[#232325]'
              }`}
            >
              <div className="flex items-center justify-between">
                <PixelElementaryIcon size={24} />
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isElementary
                    ? isLight
                      ? 'bg-white text-[#d97706] border-[#fde68a]'
                      : 'text-[#f59e0b] bg-[#141415] border-[#f59e0b]/30'
                    : isLight
                    ? 'bg-[#f4f4f5] text-[#737373] border-[#e2e8f0]'
                    : 'text-[#85858b] bg-[#19191b] border-[rgba(255,255,255,0.08)]'
                }`}>
                  {t('grade_prefix')} 3 – 5
                </span>
              </div>
              <div className={`font-semibold text-sm mt-2 ${
                isLight ? 'text-[#171717]' : 'text-[#ededed]'
              }`}>
                {t('level_elementary_full')}
              </div>
              <div className={`text-xs mt-0.5 ${
                isLight ? 'text-[#737373]' : 'text-[#85858b]'
              }`}>
                {t('world_valley')} · 43 {t('lessons_suffix')}
              </div>
            </button>

            {/* Cấp THCS */}
            <button
              onClick={() => {
                sound.playClick();
                if (!isMiddleSchool && onGradeChange) {
                  onGradeChange(6);
                }
              }}
              className={`p-3.5 text-left border rounded transition-colors cursor-pointer relative ${
                isMiddleSchool
                  ? isLight
                    ? 'bg-[#f4f4f5] border-[#d97706] shadow-sm'
                    : 'bg-[#232325] border-[#f59e0b]'
                  : isLight
                  ? 'bg-white border-[#e2e8f0] hover:bg-[#f4f4f5]'
                  : 'bg-[#141415] border-[rgba(255,255,255,0.08)] hover:bg-[#232325]'
              }`}
            >
              <div className="flex items-center justify-between">
                <PixelMiddleSchoolIcon size={24} />
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isMiddleSchool
                    ? isLight
                      ? 'bg-white text-[#d97706] border-[#fde68a]'
                      : 'text-[#f59e0b] bg-[#141415] border-[#f59e0b]/30'
                    : isLight
                    ? 'bg-[#f4f4f5] text-[#737373] border-[#e2e8f0]'
                    : 'text-[#85858b] bg-[#19191b] border-[rgba(255,255,255,0.08)]'
                }`}>
                  {t('grade_prefix')} 6 – 9
                </span>
              </div>
              <div className={`font-semibold text-sm mt-2 ${
                isLight ? 'text-[#171717]' : 'text-[#ededed]'
              }`}>
                {t('level_middle_full')}
              </div>
              <div className={`text-xs mt-0.5 ${
                isLight ? 'text-[#737373]' : 'text-[#85858b]'
              }`}>
                {t('world_forest')} · 50 {t('lessons_suffix')}
              </div>
            </button>

            {/* Cấp THPT */}
            <button
              onClick={() => {
                sound.playClick();
                if (!isHighSchool && onGradeChange) {
                  onGradeChange(10);
                }
              }}
              className={`p-3.5 text-left border rounded transition-colors cursor-pointer relative ${
                isHighSchool
                  ? isLight
                    ? 'bg-[#f4f4f5] border-[#d97706] shadow-sm'
                    : 'bg-[#232325] border-[#f59e0b]'
                  : isLight
                  ? 'bg-white border-[#e2e8f0] hover:bg-[#f4f4f5]'
                  : 'bg-[#141415] border-[rgba(255,255,255,0.08)] hover:bg-[#232325]'
              }`}
            >
              <div className="flex items-center justify-between">
                <PixelHighSchoolIcon size={24} />
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  isHighSchool
                    ? isLight
                      ? 'bg-white text-[#d97706] border-[#fde68a]'
                      : 'text-[#f59e0b] bg-[#141415] border-[#f59e0b]/30'
                    : isLight
                    ? 'bg-[#f4f4f5] text-[#737373] border-[#e2e8f0]'
                    : 'text-[#85858b] bg-[#19191b] border-[rgba(255,255,255,0.08)]'
                }`}>
                  {t('grade_prefix')} 10 – 12
                </span>
              </div>
              <div className={`font-semibold text-sm mt-2 ${
                isLight ? 'text-[#171717]' : 'text-[#ededed]'
              }`}>
                {t('level_high_full')}
              </div>
              <div className={`text-xs mt-0.5 ${
                isLight ? 'text-[#737373]' : 'text-[#85858b]'
              }`}>
                {t('world_city')} · 44 {t('lessons_suffix')}
              </div>
            </button>
          </div>
        </div>

        {/* Hàng 2: Chọn Khối lớp */}
        <div className={`pt-3 border-t flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full ${
          isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.08)]'
        }`}>
          <div className={`text-xs font-medium flex items-center gap-1.5 shrink-0 ${
            isLight ? 'text-[#525252]' : 'text-[#a1a1a6]'
          }`}>
            <span>Khối lớp trong {currentLevelLabel}:</span>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            {currentLevelGrades.map((g) => {
              const isSelected = selectedGrade === g;
              const count = nodes.filter((n) => n.grade === g).length;
              return (
                <button
                  key={g}
                  onClick={() => {
                    sound.playClick();
                    onGradeChange?.(g as Grade);
                  }}
                  className={`flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer border ${
                    isSelected
                      ? isLight
                        ? 'bg-[#171717] text-white border-[#171717]'
                        : 'bg-[#ededed] text-[#171717] border-[#ededed]'
                      : isLight
                      ? 'bg-white text-[#525252] border-[#e2e8f0] hover:bg-[#f4f4f5]'
                      : 'bg-[#141415] text-[#a1a1a6] border-[rgba(255,255,255,0.08)] hover:bg-[#232325]'
                  }`}
                >
                  <span>{t('grade_prefix')} {g}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded font-mono tabular-nums ${
                      isSelected
                        ? isLight
                          ? 'bg-white/20 text-white'
                          : 'bg-black/20 text-black'
                        : isLight
                        ? 'bg-[#f4f4f5] text-[#737373]'
                        : 'bg-[#19191b] text-[#85858b]'
                    }`}
                  >
                    {count} {t('lessons_suffix')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Banner Thế giới */}
      <div
        className={`p-5 border rounded relative overflow-hidden transition-colors ${
          isLight
            ? 'bg-white border-[#e2e8f0]'
            : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
        }`}
      >
        <div className="absolute inset-0 scanlines opacity-20 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className={`text-xs font-medium flex items-center gap-1.5 ${
              isLight ? 'text-[#737373]' : 'text-[#85858b]'
            }`}>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 anim-pulse-glow" />
              <span>{currentWorld.name} · {currentLevelLabel}</span>
            </div>
            <h1 className={`text-xl md:text-2xl font-semibold mt-1 tracking-tight flex items-center ${
              isLight ? 'text-[#171717]' : 'text-[#ededed]'
            }`}>
              {t('curriculum_title')} {selectedGrade} ({nodes.filter((n) => n.grade === selectedGrade).length} {t('lessons_count')})
              <span className="anim-terminal-cursor font-mono text-emerald-500 font-bold ml-1.5 text-lg">_</span>
            </h1>
            <p className={`text-xs max-w-4xl mt-1 leading-relaxed ${
              isLight ? 'text-[#525252]' : 'text-[#a1a1a6]'
            }`}>
              {currentWorld.description}
            </p>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 border rounded shrink-0 ${
            isLight
              ? 'bg-[#f4f4f5] border-[#e2e8f0]'
              : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'
          }`}>
            <span className={`text-xs ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>Độ phủ SGK:</span>
            <span className={`text-xs font-medium ${
              isLight ? 'text-[#171717]' : 'text-[#ededed]'
            }`}>KNTT · Cánh Diều · CTST</span>
          </div>
        </div>
      </div>

      {/* Linh vật Đồng hành */}
      <div className={`p-4 flex items-center gap-4 rounded w-full border transition-colors relative overflow-hidden ${
        isLight
          ? 'bg-white border-[#e2e8f0]'
          : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
      }`}>
        <div
          className={`w-12 h-12 border rounded flex items-center justify-center p-1 shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95 ${
            isLight
              ? 'bg-[#f4f4f5] border-[#e2e8f0]'
              : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'
          }`}
          onClick={handleMascotInteract}
          title="Nhấp để tương tác cùng linh vật"
        >
          <PixelMascot mascotId={currentMascotId} size={36} animated={true} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-semibold ${
              isLight ? 'text-[#171717]' : 'text-[#ededed]'
            }`}>
              {currentMascot.name} ({currentMascot.role})
            </span>
            <span className={`text-[10px] px-2 py-0.5 font-medium rounded border ${
              isLight
                ? 'bg-[#f4f4f5] text-[#525252] border-[#e2e8f0]'
                : 'bg-[#141415] text-[#a1a1a6] border-[rgba(255,255,255,0.08)]'
            }`}>
              Đồng hành cùng em
            </span>
          </div>
          <div className={`text-xs mt-1 leading-relaxed transition-opacity ${
            isLight ? 'text-[#525252]' : 'text-[#a1a1a6]'
          }`}>
            "{mascotBubble || 'Mỗi bài học Tin học hôm nay là một bước tiến rèn luyện tư duy số.'}"
          </div>
        </div>
      </div>

      {/* Bộ chọn Bộ Sách Giáo Khoa dạng Danh Sách */}
      <TextbookSelector
        selectedBook={selectedBook}
        onSelectBook={setSelectedBook}
        selectedGrade={selectedGrade}
        nodes={nodes}
        isLight={isLight}
      />

      {/* Danh sách các bài học dạng Bản đồ Phiêu lưu */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5 w-full">
        {filteredNodes.map((node, index) => {
          const rec = mastery[node.id];
          const isCompleted = rec?.isCompleted || false;
          const stars = rec?.stars || 0;

          // Check prerequisites
          const isLocked =
            node.prerequisites.length > 0 &&
            node.prerequisites.some((prereqId) => !mastery[prereqId]?.isCompleted);

          return (
            <PixelCard
              key={node.id}
              variant={isCompleted ? 'green' : 'default'}
              className={`flex flex-col justify-between relative transition-all duration-200 h-full hover-pixel-lift group overflow-hidden ${
                isLocked ? 'opacity-60 cursor-not-allowed' : ''
              } ${isLight ? 'bg-white shadow-sm hover:border-[#94a3b8]' : 'hover:border-[rgba(255,255,255,0.22)]'}`}
            >
              {/* Highlight hairline on completed card */}
              {isCompleted && (
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#22c55e] to-transparent pointer-events-none" />
              )}
              <div className="flex flex-col flex-1">
                {/* Header thẻ bài học */}
                <div className={`flex items-center justify-between border-b pb-2 mb-2.5 h-7 ${
                  isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.08)]'
                }`}>
                  <span className={`text-xs font-semibold ${
                    isLight ? 'text-[#171717]' : 'text-[#ededed]'
                  }`}>
                    Bài {index + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 3 }).map((_, s) => (
                      <PixelStarIcon
                        key={s}
                        size={14}
                        filled={s < stars}
                        className={s < stars && stars === 3 ? 'anim-shimmer-star' : ''}
                      />
                    ))}
                  </div>
                </div>

                {/* Tiêu đề */}
                <h3
                  className={`font-semibold text-sm leading-snug line-clamp-2 h-11 flex items-start ${
                    isLight ? 'text-[#171717]' : 'text-[#ededed]'
                  }`}
                  title={node.title}
                >
                  {node.title}
                </h3>

                {/* Mạch nội dung */}
                <div className={`text-[11px] mt-1 h-5 line-clamp-1 flex items-center ${
                  isLight ? 'text-[#737373]' : 'text-[#85858b]'
                }`}>
                  {node.standard_domain}
                </div>

                {/* Khung sách đối chiếu */}
                <div className="mt-2.5 flex-1 flex flex-col justify-end">
                  {selectedBook === 'all' && node.textbook_mapping && (
                    <div className={`p-2 border rounded text-[10px] flex flex-col justify-center gap-1 h-[68px] ${
                      isLight
                        ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#525252]'
                        : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#a1a1a6]'
                    }`}>
                      <div className="truncate"><span className="font-mono font-medium text-[#16a34a]">[KNTT]</span> {node.textbook_mapping.kntt}</div>
                      <div className="truncate"><span className="font-mono font-medium text-[#d97706]">[Cánh Diều]</span> {node.textbook_mapping.canhdieu}</div>
                      <div className="truncate"><span className="font-mono font-medium text-[#0284c7]">[CTST]</span> {node.textbook_mapping.ctst}</div>
                    </div>
                  )}

                  {selectedBook === 'kntt' && node.textbook_mapping?.kntt && (
                    <div className={`border p-2 text-xs rounded h-[52px] flex items-center ${
                      isLight
                        ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                        : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#ededed]'
                    }`}>
                      <span className="line-clamp-2"><strong className="text-[#16a34a]">[KNTT]</strong> {node.textbook_mapping.kntt}</span>
                    </div>
                  )}

                  {selectedBook === 'canhdieu' && node.textbook_mapping?.canhdieu && (
                    <div className={`border p-2 text-xs rounded h-[52px] flex items-center ${
                      isLight
                        ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                        : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#ededed]'
                    }`}>
                      <span className="line-clamp-2"><strong className="text-[#d97706]">[Cánh Diều]</strong> {node.textbook_mapping.canhdieu}</span>
                    </div>
                  )}

                  {selectedBook === 'ctst' && node.textbook_mapping?.ctst && (
                    <div className={`border p-2 text-xs rounded h-[52px] flex items-center ${
                      isLight
                        ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                        : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#ededed]'
                    }`}>
                      <span className="line-clamp-2"><strong className="text-[#0284c7]">[CTST]</strong> {node.textbook_mapping.ctst}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer thẻ: Hoạt động học tập & Nút vào học */}
              <div className={`mt-3 pt-2.5 border-t flex items-center justify-between ${
                isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.08)]'
              }`}>
                <div className={`flex items-center gap-2 text-xs ${
                  isLight ? 'text-[#737373]' : 'text-[#85858b]'
                }`}>
                  <span className={`px-2 py-0.5 text-[10px] font-medium rounded border ${
                    isLight
                      ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#334155]'
                      : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#cbd5e1]'
                  }`}>
                    {getTemplateLabel(node.template)}
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] font-mono tabular-nums">
                    <Clock size={11} /> ~{node.estimated_minutes}p
                  </span>
                </div>

                {isLocked ? (
                  <div className={`flex items-center gap-1 text-xs ${isLight ? 'text-[#94a3b8]' : 'text-[#71717a]'}`} title="Cần hoàn thành bài học tiên quyết trước">
                    <Lock size={13} /> Chưa mở
                  </div>
                ) : (
                  <PixelButton
                    variant={isCompleted ? 'ghost' : 'primary'}
                    size="sm"
                    className="active:scale-95 transition-transform shadow-sm"
                    onClick={() => {
                      sound.playClick();
                      onSelectNode(node);
                    }}
                  >
                    <BookOpen size={11} /> {isCompleted ? 'Ôn tập' : 'Vào học'}
                  </PixelButton>
                )}
              </div>
            </PixelCard>
          );
        })}
      </div>

      {filteredNodes.length === 0 && (
        <div className={`text-center py-12 border rounded p-6 ${
          isLight
            ? 'bg-white border-[#e2e8f0] text-[#171717]'
            : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#ededed]'
        }`}>
          <BookOpen size={36} className={`mx-auto mb-2 ${isLight ? 'text-[#a1a1aa]' : 'text-[#71717a]'}`} />
          <div className="font-semibold text-base">Chưa có bài học cho lớp này</div>
          <div className={`text-xs mt-1 ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
            Nội dung đang được mở rộng tuần tự theo lộ trình học tập.
          </div>
        </div>
      )}
    </div>
  );
};

