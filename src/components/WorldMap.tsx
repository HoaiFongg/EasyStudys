import React, { useState, useMemo } from 'react';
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
import {
  Lock,
  BookOpen,
  Clock,
  GraduationCap,
  Search,
  List,
  LayoutGrid,
  FolderOpen,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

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
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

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

  const selectedBookLabel =
    selectedBook === 'all'
      ? 'Toàn bộ 3 bộ SGK'
      : selectedBook === 'kntt'
      ? 'Kết nối tri thức với cuộc sống'
      : selectedBook === 'canhdieu'
      ? 'Cánh diều'
      : 'Chân trời sáng tạo';

  const filteredNodes = useMemo(() => {
    return nodes
      .filter((n) => n.grade === selectedGrade)
      .filter((n) => {
        if (selectedBook === 'kntt' && !n.textbook_mapping?.kntt) return false;
        if (selectedBook === 'canhdieu' && !n.textbook_mapping?.canhdieu) return false;
        if (selectedBook === 'ctst' && !n.textbook_mapping?.ctst) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = n.title.toLowerCase().includes(q);
          const matchDomain = n.standard_domain.toLowerCase().includes(q);
          const matchId = n.id.toLowerCase().includes(q);
          const matchKntt = n.textbook_mapping?.kntt?.toLowerCase().includes(q);
          const matchCanhdieu = n.textbook_mapping?.canhdieu?.toLowerCase().includes(q);
          const matchCtst = n.textbook_mapping?.ctst?.toLowerCase().includes(q);
          return !!(matchTitle || matchDomain || matchId || matchKntt || matchCanhdieu || matchCtst);
        }
        return true;
      });
  }, [nodes, selectedGrade, selectedBook, searchQuery]);

  // Phân nhóm bài học theo từng Chủ đề chuẩn GDPT 2018 (VietJack / VnDoc topic grouping)
  const groupedNodes = useMemo(() => {
    const groups: { domain: string; items: CurriculumNode[] }[] = [];
    filteredNodes.forEach((node) => {
      const domain = node.standard_domain || 'Chủ đề chung';
      let group = groups.find((g) => g.domain === domain);
      if (!group) {
        group = { domain, items: [] };
        groups.push(group);
      }
      group.items.push(node);
    });
    return groups;
  }, [filteredNodes]);

  return (
    <div className="flex flex-col gap-6 w-full anim-pixel-fade-up">
      {/* 1. BREADCRUMB HỌC TẬP (VIETJACK / VNDOC STYLE) */}
      <nav className={`text-xs flex items-center gap-1.5 flex-wrap px-1 select-none ${
        isLight ? 'text-[#64748b]' : 'text-[#85858b]'
      }`}>
        <span className="flex items-center gap-1.5 hover:text-emerald-600 transition-colors cursor-pointer font-medium">
          <GraduationCap size={15} />
          <span>Học liệu Tin học</span>
        </span>
        <ChevronRight size={12} className="opacity-40" />
        <span className="font-medium">
          {currentLevelLabel}
        </span>
        <ChevronRight size={12} className="opacity-40" />
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          Tin học Lớp {selectedGrade}
        </span>
        <ChevronRight size={12} className="opacity-40" />
        <span className={isLight ? 'text-[#334155]' : 'text-[#cbd5e1]'}>
          {selectedBookLabel}
        </span>
      </nav>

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

      {/* THANH TÌM KIẾM BÀI HỌC & CHUYỂN ĐỔI CHẾ ĐỘ XEM (MỤC LỤC SGK / THẺ CHUYÊN ĐỀ) */}
      <div className={`p-3.5 sm:p-4 border rounded flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 transition-colors ${
        isLight
          ? 'bg-white border-[#e2e8f0]'
          : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
      }`}>
        {/* Ô tìm kiếm tức thì */}
        <div className="relative flex-1">
          <Search
            size={16}
            className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
              isLight ? 'text-[#94a3b8]' : 'text-[#71717a]'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bài học theo tên, mã bài, chủ đề hoặc phân phối SGK..."
            className={`w-full pl-9 pr-8 py-2 text-xs rounded border transition-colors outline-none focus:ring-1 focus:ring-emerald-500 ${
              isLight
                ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#0f172a] placeholder-[#94a3b8] focus:bg-white'
                : 'bg-[#141415] border-[rgba(255,255,255,0.1)] text-[#ededed] placeholder-[#71717a] focus:bg-[#1a1a1c]'
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-xs px-1.5 py-0.5 rounded ${
                isLight ? 'text-[#94a3b8] hover:text-[#0f172a]' : 'text-[#71717a] hover:text-[#ededed]'
              }`}
              title="Xóa tìm kiếm"
            >
              ✕
            </button>
          )}
        </div>

        {/* Thống kê & Nút chuyển đổi chế độ xem */}
        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
          <div className={`text-xs ${isLight ? 'text-[#64748b]' : 'text-[#85858b]'}`}>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">{filteredNodes.length}</span> bài học ({groupedNodes.length} chủ đề)
          </div>

          <div className={`flex items-center p-1 rounded border gap-1 ${
            isLight
              ? 'bg-[#f1f5f9] border-[#e2e8f0]'
              : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'
          }`}>
            <button
              onClick={() => {
                sound.playClick();
                setViewMode('list');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                viewMode === 'list'
                  ? isLight
                    ? 'bg-white text-[#0f172a] shadow-xs'
                    : 'bg-[#232325] text-white shadow-xs'
                  : isLight
                  ? 'text-[#64748b] hover:text-[#0f172a]'
                  : 'text-[#85858b] hover:text-white'
              }`}
              title="Chế độ Mục lục SGK (theo chuẩn VietJack & VnDoc)"
            >
              <List size={14} />
              <span className="hidden sm:inline">Mục lục SGK</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setViewMode('grid');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                viewMode === 'grid'
                  ? isLight
                    ? 'bg-white text-[#0f172a] shadow-xs'
                    : 'bg-[#232325] text-white shadow-xs'
                  : isLight
                  ? 'text-[#64748b] hover:text-[#0f172a]'
                  : 'text-[#85858b] hover:text-white'
              }`}
              title="Chế độ Thẻ chuyên đề tương tác"
            >
              <LayoutGrid size={14} />
              <span className="hidden sm:inline">Thẻ chuyên đề</span>
            </button>
          </div>
        </div>
      </div>

      {/* DANH SÁCH BÀI HỌC THEO PHÂN NHÓM CHỦ ĐỀ CHUẨN GDPT */}
      {groupedNodes.length > 0 ? (
        <div className="flex flex-col gap-6 w-full">
          {groupedNodes.map((group, groupIdx) => {
            const completedCount = group.items.filter((item) => mastery[item.id]?.isCompleted).length;
            const isGroupAllDone = completedCount === group.items.length && group.items.length > 0;

            return (
              <section
                key={group.domain}
                className={`border rounded-lg overflow-hidden transition-colors ${
                  isLight
                    ? 'bg-white border-[#e2e8f0]'
                    : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
                }`}
              >
                {/* Tiêu đề Phân nhóm Chủ đề (VietJack / VnDoc style header) */}
                <div className={`px-4 sm:px-5 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  isLight
                    ? 'bg-[#f8fafc] border-[#e2e8f0]'
                    : 'bg-[#141415] border-[rgba(255,255,255,0.08)]'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`p-1.5 rounded ${
                      isGroupAllDone
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : isLight
                        ? 'bg-[#e2e8f0] text-[#475569]'
                        : 'bg-[#27272a] text-[#a1a1aa]'
                    }`}>
                      <FolderOpen size={16} />
                    </div>
                    <div>
                      <h2 className={`font-semibold text-sm ${
                        isLight ? 'text-[#0f172a]' : 'text-[#f1f5f9]'
                      }`}>
                        {group.domain}
                      </h2>
                      <div className={`text-[11px] ${
                        isLight ? 'text-[#64748b]' : 'text-[#85858b]'
                      }`}>
                        Chủ đề {groupIdx + 1} · {group.items.length} bài học thực hành & lý thuyết
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className={`text-[11px] font-mono px-2 py-0.5 rounded border flex items-center gap-1 ${
                      isGroupAllDone
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                        : isLight
                        ? 'bg-white text-[#64748b] border-[#e2e8f0]'
                        : 'bg-[#19191b] text-[#a1a1aa] border-[rgba(255,255,255,0.08)]'
                    }`}>
                      <CheckCircle2 size={12} className={isGroupAllDone ? 'text-emerald-600' : 'opacity-40'} />
                      <span>{completedCount}/{group.items.length} bài đã học</span>
                    </span>
                  </div>
                </div>

                {/* NỘI DUNG THEO VIEW MODE ĐƯỢC CHỌN */}
                {viewMode === 'list' ? (
                  /* CHẾ ĐỘ 1: BẢNG MỤC LỤC SGK (VIETJACK / VNDOC TABLE OF CONTENTS LIST) */
                  <div className="divide-y divide-[rgba(226,232,240,0.8)] dark:divide-[rgba(255,255,255,0.05)]">
                    {group.items.map((node, itemIdx) => {
                      const rec = mastery[node.id];
                      const isCompleted = rec?.isCompleted || false;
                      const stars = rec?.stars || 0;
                      const isLocked =
                        node.prerequisites.length > 0 &&
                        node.prerequisites.some((prereqId) => !mastery[prereqId]?.isCompleted);

                      return (
                        <div
                          key={node.id}
                          className={`p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${
                            isCompleted
                              ? isLight
                                ? 'bg-emerald-50/20 hover:bg-emerald-50/40'
                                : 'bg-emerald-950/10 hover:bg-emerald-950/20'
                              : isLight
                              ? 'hover:bg-[#f8fafc]'
                              : 'hover:bg-[#1f1f22]'
                          } ${isLocked ? 'opacity-60' : ''}`}
                        >
                          {/* Cột 1: STT bài học + Đánh giá sao + Tiêu đề bài học */}
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            {/* STT bài học chuẩn giáo dục */}
                            <div className="shrink-0 flex flex-col items-center justify-center pt-0.5">
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded border font-mono ${
                                isCompleted
                                  ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                                  : isLight
                                  ? 'bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]'
                                  : 'bg-[#141415] text-[#a1a1aa] border-[rgba(255,255,255,0.08)]'
                              }`}>
                                Bài {itemIdx + 1}
                              </span>
                              <div className="flex items-center gap-0.5 mt-1">
                                {Array.from({ length: 3 }).map((_, s) => (
                                  <PixelStarIcon
                                    key={s}
                                    size={11}
                                    filled={s < stars}
                                    className={s < stars && stars === 3 ? 'anim-shimmer-star' : ''}
                                  />
                                ))}
                              </div>
                            </div>

                            {/* Tên bài học & Thẻ dạng hoạt động */}
                            <div className="min-w-0 flex-1">
                              <h3
                                className={`text-sm font-semibold leading-snug cursor-pointer transition-colors ${
                                  isLight
                                    ? 'text-[#0f172a] hover:text-emerald-600'
                                    : 'text-[#f1f5f9] hover:text-emerald-400'
                                }`}
                                onClick={() => {
                                  if (!isLocked) {
                                    sound.playClick();
                                    onSelectNode(node);
                                  }
                                }}
                              >
                                {node.title}
                              </h3>

                              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${
                                  isLight
                                    ? 'bg-[#f1f5f9] border-[#e2e8f0] text-[#475569]'
                                    : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#94a3b8]'
                                }`}>
                                  {getTemplateLabel(node.template)}
                                </span>
                                <span className={`flex items-center gap-1 text-[10px] font-mono ${
                                  isLight ? 'text-[#64748b]' : 'text-[#85858b]'
                                }`}>
                                  <Clock size={11} /> ~{node.estimated_minutes} phút
                                </span>
                                {node.learning_goals && node.learning_goals.length > 0 && (
                                  <span className={`text-[10px] hidden md:inline truncate max-w-md ${
                                    isLight ? 'text-[#64748b]' : 'text-[#71717a]'
                                  }`}>
                                    • {node.learning_goals[0]}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Cột 2: Phân phối chương trình SGK tương đương */}
                          <div className="lg:w-[320px] shrink-0">
                            {node.textbook_mapping && (
                              <div className={`p-2 rounded border text-[11px] leading-relaxed flex flex-col gap-0.5 ${
                                isLight
                                  ? 'bg-[#f8fafc] border-[#e2e8f0] text-[#334155]'
                                  : 'bg-[#141415] border-[rgba(255,255,255,0.06)] text-[#cbd5e1]'
                              }`}>
                                {selectedBook === 'all' ? (
                                  <>
                                    <div className="truncate"><strong className="text-[#16a34a] font-mono">[KNTT]</strong> {node.textbook_mapping.kntt}</div>
                                    <div className="truncate"><strong className="text-[#d97706] font-mono">[Cánh Diều]</strong> {node.textbook_mapping.canhdieu}</div>
                                    <div className="truncate"><strong className="text-[#0284c7] font-mono">[CTST]</strong> {node.textbook_mapping.ctst}</div>
                                  </>
                                ) : selectedBook === 'kntt' ? (
                                  <div><strong className="text-[#16a34a] font-mono">[KNTT]</strong> {node.textbook_mapping.kntt}</div>
                                ) : selectedBook === 'canhdieu' ? (
                                  <div><strong className="text-[#d97706] font-mono">[Cánh Diều]</strong> {node.textbook_mapping.canhdieu}</div>
                                ) : (
                                  <div><strong className="text-[#0284c7] font-mono">[CTST]</strong> {node.textbook_mapping.ctst}</div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Cột 3: Nút Vào học / Ôn tập */}
                          <div className="shrink-0 flex items-center justify-end">
                            {isLocked ? (
                              <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border ${
                                isLight
                                  ? 'bg-[#f1f5f9] text-[#94a3b8] border-[#e2e8f0]'
                                  : 'bg-[#141415] text-[#71717a] border-[rgba(255,255,255,0.06)]'
                              }`} title="Cần hoàn thành bài học tiên quyết trước">
                                <Lock size={13} />
                                <span>Chưa mở</span>
                              </div>
                            ) : (
                              <PixelButton
                                variant={isCompleted ? 'ghost' : 'primary'}
                                size="sm"
                                className="shadow-xs active:scale-95 transition-transform"
                                onClick={() => {
                                  sound.playClick();
                                  onSelectNode(node);
                                }}
                              >
                                <BookOpen size={12} />
                                <span>{isCompleted ? 'Ôn tập ↺' : 'Vào học 📖'}</span>
                              </PixelButton>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* CHẾ ĐỘ 2: LƯỚI THẺ CHUYÊN ĐỀ (CARD GRID GROUPED BY TOPIC) */
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {group.items.map((node, itemIdx) => {
                      const rec = mastery[node.id];
                      const isCompleted = rec?.isCompleted || false;
                      const stars = rec?.stars || 0;
                      const isLocked =
                        node.prerequisites.length > 0 &&
                        node.prerequisites.some((prereqId) => !mastery[prereqId]?.isCompleted);

                      return (
                        <PixelCard
                          key={node.id}
                          variant={isCompleted ? 'green' : 'default'}
                          className={`flex flex-col justify-between relative transition-all duration-200 h-full hover-pixel-lift group overflow-hidden ${
                            isLocked ? 'opacity-60 cursor-not-allowed' : ''
                          } ${isLight ? 'bg-white shadow-xs hover:border-[#94a3b8]' : 'hover:border-[rgba(255,255,255,0.22)]'}`}
                        >
                          {isCompleted && (
                            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#22c55e] to-transparent pointer-events-none" />
                          )}
                          <div className="flex flex-col flex-1">
                            <div className={`flex items-center justify-between border-b pb-2 mb-2.5 h-7 ${
                              isLight ? 'border-[#e2e8f0]' : 'border-[rgba(255,255,255,0.08)]'
                            }`}>
                              <span className={`text-xs font-semibold ${
                                isLight ? 'text-[#171717]' : 'text-[#ededed]'
                              }`}>
                                Bài {itemIdx + 1}
                              </span>
                              <div className="flex items-center gap-1">
                                {Array.from({ length: 3 }).map((_, s) => (
                                  <PixelStarIcon
                                    key={s}
                                    size={13}
                                    filled={s < stars}
                                    className={s < stars && stars === 3 ? 'anim-shimmer-star' : ''}
                                  />
                                ))}
                              </div>
                            </div>

                            <h3
                              className={`font-semibold text-sm leading-snug line-clamp-2 h-11 flex items-start ${
                                isLight ? 'text-[#171717]' : 'text-[#ededed]'
                              }`}
                              title={node.title}
                            >
                              {node.title}
                            </h3>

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
                                className="active:scale-95 transition-transform shadow-xs"
                                onClick={() => {
                                  sound.playClick();
                                  onSelectNode(node);
                                }}
                              >
                                <BookOpen size={11} /> {isCompleted ? 'Ôn tập ↺' : 'Vào học 📖'}
                              </PixelButton>
                            )}
                          </div>
                        </PixelCard>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* TRẠNG THÁI KHÔNG TÌM THẤY BÀI HỌC */
        <div className={`text-center py-12 border rounded-lg p-6 ${
          isLight
            ? 'bg-white border-[#e2e8f0] text-[#171717]'
            : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#ededed]'
        }`}>
          <BookOpen size={36} className={`mx-auto mb-2.5 ${isLight ? 'text-[#94a3b8]' : 'text-[#71717a]'}`} />
          <div className="font-semibold text-base">Không tìm thấy bài học phù hợp</div>
          <div className={`text-xs mt-1 max-w-md mx-auto ${isLight ? 'text-[#64748b]' : 'text-[#85858b]'}`}>
            {searchQuery
              ? `Không có bài học nào khớp với từ khóa "${searchQuery}". Hãy thử tìm tên khác hoặc xóa từ khóa.`
              : 'Hiện chưa có bài học nào theo bộ lọc SGK đã chọn trong khối lớp này.'}
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="mt-4 px-3 py-1.5 text-xs font-medium rounded border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          )}
        </div>
      )}
    </div>
  );
};

