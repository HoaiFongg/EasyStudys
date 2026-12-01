import React, { useState, useMemo, useRef, useEffect } from 'react';
import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS, getAvatarRole } from '../../packages/domain/account';
import { LeitnerManager } from '../../packages/domain/mastery';
import { getSubjectMeta, SUBJECT_CATALOG } from '../../packages/domain/subjects';
import {
  filterAndGroupNodes,
  getFirstLessonOfGrade,
  getGradesForLevel,
  getNodeLockState,
  getSchoolLevelForGrade,
  getTemplateLabel,
  isNodeLocked,
  TextbookFilterId,
} from '../../packages/domain/curriculumFilter';
import { useI18n } from '../i18nContext';
import { Button, Card } from './ui';
import { MathText } from './MathText';
import { PixelMascot } from './PixelMascot';
import { PixelElementaryIcon, PixelMiddleSchoolIcon, PixelHighSchoolIcon, PixelStarIcon } from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import {
  Lock,
  BookOpen,
  Box,
  Clock,
  GraduationCap,
  Search,
  List,
  LayoutGrid,
  FolderOpen,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Award,
  Sparkles,
  Eye,
  Calculator,
  Laptop,
  Settings,
} from 'lucide-react';

interface WorldMapProps {
  selectedSubject: SubjectId;
  selectedBook: TextbookFilterId;
  onSelectSubject: (subject: SubjectId) => void;
  currentWorld: CurriculumWorld;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  loadingSubject?: boolean;
  mastery: Record<string, NodeMasteryRecord>;
  onSelectNode: (node: CurriculumNode) => void;
  onGradeChange?: (grade: Grade) => void;
  onOpenTextbookSettings?: () => void;
  onOpenGeometry3D?: () => void;
}

const BOOK_LABELS: Record<'vi' | 'en', Record<TextbookFilterId, string>> = {
  vi: {
    all: 'Toàn bộ 3 bộ SGK',
    kntt: 'Kết nối tri thức với cuộc sống',
    canhdieu: 'Cánh Diều',
    ctst: 'Chân trời sáng tạo',
  },
  en: {
    all: 'All 3 Textbook Series',
    kntt: 'Connecting Knowledge to Life',
    canhdieu: 'Kite Book (Canh Dieu)',
    ctst: 'Creative Horizons (CTST)',
  },
};

const SUBJECT_QUOTES: Record<'vi' | 'en', Record<SubjectId, string[]>> = {
  vi: {
    informatics: [
      'Mỗi bài học Tin học hôm nay là một bước tiến rèn luyện tư duy số.',
      'Sẵn sàng chinh phục thuật toán và kỹ năng công nghệ cùng EasyLearn!',
      'Tư duy logic vững vàng, lập trình và giải quyết vấn đề thật nhẹ nhàng.',
    ],
    math: [
      'Hiểu bản chất Toán học qua hình ảnh trực quan, ví dụ mẫu và thực hành tại chỗ!',
      'Mỗi bài toán là một trò chơi rèn luyện trí tuệ sắc bén từ Lớp 1 đến Lớp 12.',
      'Đừng học vẹt công thức — hãy nhìn ví dụ trực quan và tự kiểm nghiệm từng bước!',
    ],
  },
  en: {
    informatics: [
      'Every Informatics lesson today sharpens your computational thinking.',
      'Ready to master algorithms and digital skills with EasyLearn!',
      'Strong logic makes programming and problem solving effortless.',
    ],
    math: [
      'Master math through visual diagrams, worked examples, and hands-on practice!',
      'Every math problem builds sharp analytical thinking from Grade 1 to Grade 12.',
      'Skip rote memorization — inspect the diagram and verify every step yourself!',
    ],
  },
};

const StarStrip: React.FC<{ stars: number; size?: number }> = ({ stars, size = 12 }) => (
  <div className="flex items-center gap-0.5">
    {[0, 1, 2].map((s) => (
      <PixelStarIcon key={s} size={size} filled={s < stars} className={s < stars && stars === 3 ? 'anim-shimmer-star' : ''} />
    ))}
  </div>
);

const MappingBox: React.FC<{ node: CurriculumNode; selectedBook: TextbookFilterId; compact?: boolean; isEn?: boolean }> = ({
  node,
  selectedBook,
  compact,
  isEn = false,
}) => {
  const m = node.textbook_mapping;
  if (!m) return null;
  const kiteTag = isEn ? '[Kite]' : '[Cánh Diều]';
  if (selectedBook === 'all') {
    return (
      <div className={`p-2 rounded-lg et-well text-[11px] flex flex-col gap-0.5 ${compact ? 'h-[64px] justify-center' : ''}`}>
        <div className="truncate"><strong className="font-mono text-emerald-500">[KNTT]</strong> {m.kntt}</div>
        <div className="truncate"><strong className="font-mono text-amber-500">{kiteTag}</strong> {m.canhdieu}</div>
        <div className="truncate"><strong className="font-mono text-sky-500">[CTST]</strong> {m.ctst}</div>
      </div>
    );
  }
  const tag =
    selectedBook === 'kntt'
      ? ['[KNTT]', 'text-emerald-500']
      : selectedBook === 'canhdieu'
      ? [kiteTag, 'text-amber-500']
      : ['[CTST]', 'text-sky-500'];
  return (
    <div className={`p-2 rounded-lg et-well text-xs flex items-center ${compact ? 'h-[50px]' : ''}`}>
      <span className="line-clamp-2"><strong className={`font-mono ${tag[1]}`}>{tag[0]}</strong> {m[selectedBook]}</span>
    </div>
  );
};

export const WorldMap: React.FC<WorldMapProps> = ({
  selectedSubject,
  selectedBook,
  onSelectSubject,
  currentWorld,
  selectedGrade,
  nodes,
  loadingSubject = false,
  mastery,
  onSelectNode,
  onGradeChange,
  onOpenTextbookSettings,
  onOpenGeometry3D,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const subjectMeta = getSubjectMeta(selectedSubject);
  const subjectTitle = isEn ? subjectMeta.nameEn : subjectMeta.name;
  const subjectShort = isEn ? subjectMeta.nameEn : subjectMeta.shortName;
  const level = getSchoolLevelForGrade(selectedGrade);
  const gradesInLevel = getGradesForLevel(level, subjectMeta.availableGrades);
  const levelLabel =
    level === 'elementary' ? t('level_elementary_full') : level === 'middle' ? t('level_middle_full') : t('level_high_full');
  const mascotId = AccountManager.getActiveAccount()?.avatarId || 'tin_bot';
  const mascot = AVATAR_OPTIONS.find((a) => a.id === mascotId) || AVATAR_OPTIONS[0];
  const quotes = SUBJECT_QUOTES[language][selectedSubject];

  const { filteredNodes, groupedNodes } = useMemo(
    () => filterAndGroupNodes(nodes, selectedGrade, selectedBook, searchQuery),
    [nodes, selectedGrade, selectedBook, searchQuery]
  );
  const gradeNodes = useMemo(() => nodes.filter((n) => n.grade === selectedGrade), [nodes, selectedGrade]);
  const firstLesson = useMemo(() => getFirstLessonOfGrade(gradeNodes, selectedGrade), [gradeNodes, selectedGrade]);
  const firstLessonDone = !firstLesson || Boolean(mastery[firstLesson.id]?.isCompleted);
  const gradeDone = gradeNodes.filter((n) => mastery[n.id]?.isCompleted).length;
  const gradeThreeStars = gradeNodes.filter((n) => mastery[n.id]?.stars === 3).length;
  const masteryPct = LeitnerManager.calculateMasteryPercentage(mastery, gradeNodes.length, gradeNodes.map((n) => n.id));
  const nextLesson =
    gradeNodes.find((n) => !mastery[n.id]?.isCompleted && !isNodeLocked(n, gradeNodes, mastery)) ||
    firstLesson ||
    gradeNodes[0];

  const getLockLabel = (node: CurriculumNode) => {
    const lockState = getNodeLockState(node, gradeNodes, mastery);
    const label =
      lockState.reason === 'first-lesson'
        ? t('wm_locked_first')
        : lockState.reason === 'prerequisite'
        ? t('wm_locked_prereq')
        : t('wm_locked');
    return { locked: lockState.locked, label };
  };

  const elemGrades = getGradesForLevel('elementary', subjectMeta.availableGrades);
  const midGrades = getGradesForLevel('middle', subjectMeta.availableGrades);
  const highGrades = getGradesForLevel('high', subjectMeta.availableGrades);

  const countIn = (gs: Grade[]) => nodes.filter((n) => gs.includes(n.grade as Grade)).length;

  const levels = [
    {
      id: 'elementary' as const,
      grade: elemGrades[0] || (3 as Grade),
      title: t('level_elementary_full'),
      range: `${t('grade_prefix')} ${elemGrades[0]}–${elemGrades[elemGrades.length - 1]}`,
      sub: `${countIn(elemGrades)} ${t('lessons_suffix')} · ${t('wm_series_count')}`,
      icon: <PixelElementaryIcon size={24} />,
    },
    {
      id: 'middle' as const,
      grade: midGrades[0] || (6 as Grade),
      title: t('level_middle_full'),
      range: `${t('grade_prefix')} 6–9`,
      sub: `${countIn(midGrades)} ${t('lessons_suffix')} · ${t('wm_series_count')}`,
      icon: <PixelMiddleSchoolIcon size={24} />,
    },
    {
      id: 'high' as const,
      grade: highGrades[0] || (10 as Grade),
      title: t('level_high_full'),
      range: `${t('grade_prefix')} 10–12`,
      sub: `${countIn(highGrades)} ${t('lessons_suffix')} · ${t('wm_series_count')}`,
      icon: <PixelHighSchoolIcon size={24} />,
    },
  ];

  return (
    <div className="flex flex-col gap-5 w-full max-w-[1600px] mx-auto anim-fade-up">
      {/* Breadcrumb & Multi-Subject Quick Selector Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <nav className="text-xs flex items-center gap-1.5 flex-wrap text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <GraduationCap size={14} className="text-[var(--accent)]" /> {t('wm_materials')} {subjectTitle}
          </span>
          <ChevronRight size={12} /> <span>{levelLabel}</span>
          <ChevronRight size={12} /> <span className="font-semibold text-[var(--accent)]">{subjectTitle} · {t('grade_prefix')} {selectedGrade}</span>
          <ChevronRight size={12} />
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenTextbookSettings?.();
            }}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg et-well hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <BookOpen size={12} />
            <span>{BOOK_LABELS[language][selectedBook]}</span>
            {onOpenTextbookSettings && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-[var(--accent)]">
                · <Settings size={10} /> {t('wm_change_book')}
              </span>
            )}
          </button>
        </nav>

        <div className="flex items-center gap-2 flex-wrap">
          {SUBJECT_CATALOG.map((subj) => {
            const active = selectedSubject === subj.id;
            const Icon = subj.id === 'math' ? Calculator : Laptop;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => { sound.playClick(); onSelectSubject(subj.id); }}
                className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)] font-semibold shadow-sm'
                    : 'et-well text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Icon size={14} />
                <span>{isEn ? subj.nameEn : subj.name}</span>
                <span className="text-[10px] font-mono opacity-80">{isEn ? `G${subj.availableGrades[0]}–${subj.availableGrades[subj.availableGrades.length - 1]}` : subj.badgeTag}</span>
              </button>
            );
          })}
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl border border-dashed border-[var(--border-subtle)] text-[var(--text-muted)] hidden sm:inline">
            {t('wm_upcoming')}
          </span>
        </div>
      </div>

      {/* Bento Hero + Grade Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 et-surface rounded-2xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none" style={{ backgroundColor: 'var(--accent-soft)' }} />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" /> {subjectTitle} · {currentWorld.name}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                {subjectTitle} · {t('grade_prefix')} {selectedGrade}{' '}
                <span className="text-sm font-normal text-[var(--text-muted)]">({gradeNodes.length} {t('lessons_count')})</span>
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">{currentWorld.description}</p>
            </div>
            {nextLesson && !loadingSubject && (
              <Button variant="primary" size="sm" className="shrink-0 self-start" onClick={() => onSelectNode(nextLesson)}>
                {t('wm_next_lesson')} <ArrowRight size={14} />
              </Button>
            )}
          </div>
          <div className="relative z-10 flex items-center gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => { sound.playJump(); setQuoteIdx((q) => (q + 1) % quotes.length); }}
              className="w-10 h-10 rounded-xl et-well flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
            >
              <PixelMascot mascotId={mascotId} size={30} animated={true} />
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold">{mascot.name} <span className="text-[10px] font-normal text-[var(--text-muted)]">· {getAvatarRole(mascot, language)}</span></div>
              <p className="text-xs text-[var(--text-secondary)] truncate">"{quotes[quoteIdx % quotes.length]}"</p>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 et-surface rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-[var(--text-muted)]">{t('wm_progress')} {subjectShort} · {t('grade_prefix')} {selectedGrade}</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[var(--accent)]">{masteryPct}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]"><Award size={20} /></div>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[var(--accent)] to-sky-400 transition-all duration-500" style={{ width: `${masteryPct}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { val: `${gradeDone}/${gradeNodes.length}`, lbl: t('wm_completed'), cls: '' },
              { val: gradeThreeStars, lbl: t('wm_three_stars'), cls: 'text-amber-500' },
              { val: isEn ? '3 Series' : '3 SGK', lbl: 'KNTT·CD·CTST', cls: 'text-sky-500' },
            ].map((s) => (
              <div key={s.lbl} className="et-well rounded-lg p-2">
                <div className={`font-mono font-bold text-sm ${s.cls}`}>{s.val}</div>
                <div className="text-[10px] text-[var(--text-muted)]">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Level & Grade Navigation */}
      <div className="et-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {levels.map((lv) => {
            const active = level === lv.id;
            return (
              <button
                key={lv.id}
                onClick={() => { sound.playClick(); if (!active) onGradeChange?.(lv.grade); }}
                className={`p-3.5 text-left rounded-xl border transition-all cursor-pointer ${
                  active ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  {lv.icon}
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${active ? 'bg-[var(--bg-surface)] text-[var(--accent)] border-[var(--accent-border)] font-semibold' : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'}`}>{lv.range}</span>
                </div>
                <div className="font-semibold text-sm mt-2">{lv.title}</div>
                <div className="text-xs text-[var(--text-muted)]">{lv.sub}</div>
              </button>
            );
          })}
        </div>
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">{t('wm_grades_in_level')} {levelLabel} ({subjectShort}):</span>
          <div className="flex flex-wrap gap-2">
            {gradesInLevel.map((g) => (
              <button
                key={g}
                onClick={() => { sound.playClick(); onGradeChange?.(g); }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-all ${
                  selectedGrade === g
                    ? 'bg-[var(--accent)] text-white border-[var(--accent-border)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span>{t('grade_prefix')} {g}</span>
                <span className={`text-[10px] font-mono px-1.5 rounded ${selectedGrade === g ? 'bg-white/20' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'}`}>
                  {nodes.filter((n) => n.grade === g).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {selectedSubject === 'math' && onOpenGeometry3D && (
        <div className="et-surface rounded-2xl p-4 border-indigo-500/30 bg-indigo-500/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-indigo-500/30 text-indigo-500 shrink-0">
              <Box size={18} />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                {isEn
                  ? '3D Solid Geometry Interactive Studio'
                  : 'Xưởng Học Hình Học Không Gian 3D Trực Quan'}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {isEn
                  ? 'Drag to extrude 3D shapes, build with a few clicks, rotate freely with auto hidden lines, 1-click net unfolding, and step-by-step formula proofs.'
                  : 'Kéo 1 cái thành hình 3D · Dựng hình vài cú click · Tự động vẽ nét khuất · Xoay cầm tay · Trải hình/gấp hình 1 bấm kèm chứng minh công thức!'}
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" className="shrink-0 self-start sm:self-center" onClick={onOpenGeometry3D}>
            <Box size={14} /> {isEn ? 'Open 3D Lab' : 'Mở Xưởng Hình 3D'}
          </Button>
        </div>
      )}

      {!loadingSubject && firstLesson && !firstLessonDone && gradeNodes.length > 1 && (
        <div className="et-surface rounded-2xl p-4 border-[var(--accent-border)] bg-[var(--accent-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--accent-border)] text-[var(--accent)] shrink-0 mt-0.5">
              <Lock size={16} />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">{t('wm_gate_banner_title')}</div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {t('wm_gate_banner_desc')} (<span className="font-mono font-semibold text-[var(--accent)]">{firstLesson.id}</span>)
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" className="shrink-0 self-start sm:self-center" onClick={() => onSelectNode(firstLesson)}>
            <BookOpen size={14} /> {t('wm_gate_start_first')}
          </Button>
        </div>
      )}

      {/* Search & View Mode Bar */}
      <div className="et-surface rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('wm_search_placeholder')}
            className="et-input w-full pl-9 pr-8 py-2 text-xs"
          />
          {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)]">✕</button>}
        </div>
        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
          <span className="text-xs text-[var(--text-muted)]"><strong className="font-mono text-[var(--accent)]">{filteredNodes.length}</strong> {t('lessons_suffix')} · {groupedNodes.length} {t('wm_topics_unit')}</span>
          <div className="flex p-1 rounded-lg et-well gap-1">
            {([{ id: 'list' as const, label: t('wm_list_view'), Icon: List }, { id: 'grid' as const, label: t('wm_grid_view'), Icon: LayoutGrid }]).map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => { sound.playClick(); setViewMode(id); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${viewMode === id ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                <Icon size={14} /> <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Topic List / Bento Grid */}
      {loadingSubject ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((sk) => (
            <div key={sk} className="et-surface rounded-2xl p-5 h-36 animate-pulse flex flex-col justify-between">
              <div className="h-4 w-2/3 rounded bg-[var(--bg-subtle)]" />
              <div className="h-3 w-full rounded bg-[var(--bg-subtle)]" />
              <div className="h-8 w-24 rounded-lg bg-[var(--bg-subtle)] self-end" />
            </div>
          ))}
        </div>
      ) : groupedNodes.length > 0 ? (
        <div className="flex flex-col gap-5">
          {groupedNodes.map((group, gIdx) => {
            const doneCount = group.items.filter((it) => mastery[it.id]?.isCompleted).length;
            const allDone = doneCount === group.items.length;
            return (
              <section key={group.domain} className="et-surface rounded-2xl overflow-hidden">
                <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${allDone ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'}`}>
                      <FolderOpen size={16} />
                    </div>
                    <div>
                      <h2 className="font-semibold text-sm">{group.domain}</h2>
                      <div className="text-[11px] text-[var(--text-muted)]">{t('wm_topic_prefix')} {gIdx + 1} · {group.items.length} {t('lessons_count')}</div>
                    </div>
                  </div>
                  <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${allDone ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'}`}>
                    <CheckCircle2 size={12} /> {doneCount}/{group.items.length} {t('wm_done_count')}
                  </span>
                </div>

                {viewMode === 'list' ? (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {group.items.map((node, idx) => {
                      const rec = mastery[node.id];
                      const completed = rec?.isCompleted || false;
                      const { locked, label: lockLabel } = getLockLabel(node);
                      const hasVisual = node.lesson_data.theory?.sections?.some((s) => Boolean(s.visual)) || node.lesson_data.theory?.worked_examples?.some((e) => Boolean(e.visual));
                      const hasExamples = Boolean(node.lesson_data.theory?.worked_examples?.length);

                      return (
                        <div key={node.id} className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${completed ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--bg-subtle)]'} ${locked ? 'opacity-60' : ''}`}>
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="shrink-0 flex flex-col items-center pt-0.5 gap-1">
                              <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded border ${completed ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]' : 'et-well'}`}>{t('wm_lesson_prefix')} {idx + 1}</span>
                              <StarStrip stars={rec?.stars || 0} size={11} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 onClick={() => !locked && onSelectNode(node)} className={`text-sm font-semibold leading-snug ${locked ? 'cursor-not-allowed' : 'cursor-pointer hover:text-[var(--accent)]'}`}>
                                <MathText text={node.title} />
                              </h3>
                              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-[var(--text-muted)] flex-wrap">
                                <span className="px-2 py-0.5 rounded et-well text-[var(--text-secondary)]">{getTemplateLabel(node.template, language)}</span>
                                {hasVisual && (
                                  <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-500 border border-sky-500/20 inline-flex items-center gap-1">
                                    <Eye size={10} /> {t('wm_visual_badge')}
                                  </span>
                                )}
                                {hasExamples && (
                                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 inline-flex items-center gap-1">
                                    <Sparkles size={10} /> {t('wm_examples_badge')}
                                  </span>
                                )}
                                <span className="font-mono flex items-center gap-1"><Clock size={10} /> ~{node.estimated_minutes}{isEn ? 'm' : 'p'}</span>
                              </div>
                            </div>
                          </div>
                          <div className="lg:w-[320px] shrink-0"><MappingBox node={node} selectedBook={selectedBook} isEn={isEn} /></div>
                          <div className="shrink-0 flex justify-end">
                            {locked ? (
                              <span title={lockLabel} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg et-well text-[var(--text-muted)]"><Lock size={13} /> {lockLabel}</span>
                            ) : (
                              <Button variant={completed ? 'ghost' : 'primary'} size="sm" onClick={() => onSelectNode(node)}>
                                <BookOpen size={13} /> {completed ? t('wm_review') : t('wm_study')}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {group.items.map((node, idx) => {
                      const rec = mastery[node.id];
                      const completed = rec?.isCompleted || false;
                      const { locked, label: lockLabel } = getLockLabel(node);
                      return (
                        <Card key={node.id} variant={completed ? 'green' : 'default'} className={`flex flex-col justify-between h-full et-card-hover ${locked ? 'opacity-60' : ''}`}>
                          <div className="flex flex-col flex-1">
                            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 mb-2">
                              <span className="text-xs font-mono font-semibold">{t('wm_lesson_prefix')} {idx + 1}</span>
                              <StarStrip stars={rec?.stars || 0} size={13} />
                            </div>
                            <h3 className="font-semibold text-sm leading-snug line-clamp-2 min-h-[2.5rem] mb-2"><MathText text={node.title} /></h3>
                            <div className="mt-auto"><MappingBox node={node} selectedBook={selectedBook} compact isEn={isEn} /></div>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1"><Clock size={10} /> {node.estimated_minutes}{isEn ? 'm' : 'p'} · {getTemplateLabel(node.template, language)}</span>
                            {locked ? (
                              <span title={lockLabel} className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                                <Lock size={12} /> {lockLabel}
                              </span>
                            ) : (
                              <Button variant={completed ? 'ghost' : 'primary'} size="sm" onClick={() => onSelectNode(node)}>{completed ? t('wm_review_short') : t('wm_study_short')}</Button>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="et-surface rounded-2xl text-center py-12 p-6 space-y-2">
          <BookOpen size={32} className="mx-auto text-[var(--text-muted)]" />
          <div className="font-semibold text-sm">{t('wm_no_results')}</div>
          {searchQuery && <Button variant="ghost" size="sm" onClick={() => setSearchQuery('')}>{t('wm_clear_filter')}</Button>}
        </div>
      )}
    </div>
  );
};
