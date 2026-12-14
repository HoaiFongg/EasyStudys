import React, { useState, useMemo, useRef, useEffect } from 'react';
import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS, getAvatarRole } from '../../packages/domain/account';
import { LeitnerManager } from '../../packages/domain/mastery';
import { formatGradeOrLevelLabel, getSubjectMeta } from '../../packages/domain/subjects';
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
  Settings,
} from 'lucide-react';

interface WorldMapProps {
  selectedSubject: SubjectId;
  selectedBook: TextbookFilterId;
  isAdmin?: boolean;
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
    'intl-informatics': [
      'Chuẩn bị vững chắc kỹ năng số toàn cầu theo chuẩn Certiport IC3 Spark & IC3 GS6!',
      'Từ làm chủ máy tính, bộ công cụ văn phòng đến an toàn mạng và công dân số.',
      'Mỗi cấp độ IC3 là một cột mốc chứng nhận năng lực Tin học Quốc tế của bạn!',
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
    'intl-informatics': [
      'Build global digital literacy aligned with Certiport IC3 Spark & IC3 GS6 standards!',
      'Master computing fundamentals, key applications, and responsible digital citizenship.',
      'Every IC3 level brings you closer to international digital certification!',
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
  isAdmin = false,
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
  const isIntl = selectedSubject === 'intl-informatics';
  const levelLabel = isIntl
    ? level === 'elementary'
      ? (isEn ? 'Elementary · IC3 Spark' : 'Cấp 1 · IC3 Spark')
      : (isEn ? 'Middle School · IC3 GS6' : 'Cấp 2 · IC3 GS6')
    : level === 'elementary'
      ? t('level_elementary_full')
      : level === 'middle'
        ? t('level_middle_full')
        : t('level_high_full');
  const selectedGradeLabel = formatGradeOrLevelLabel(selectedGrade, selectedSubject, language);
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
    gradeNodes.find((n) => !mastery[n.id]?.isCompleted && !isNodeLocked(n, gradeNodes, mastery, isAdmin)) ||
    firstLesson ||
    gradeNodes[0];

  const getLockLabel = (node: CurriculumNode) => {
    const lockState = getNodeLockState(node, gradeNodes, mastery, isAdmin);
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
    ...(elemGrades.length > 0
      ? [
          {
            id: 'elementary' as const,
            grade: elemGrades[0],
            title: isIntl ? (isEn ? 'Elementary · IC3 Spark' : 'Cấp 1 · IC3 Spark') : t('level_elementary_full'),
            range: isIntl ? 'Level 1–3' : `${t('grade_prefix')} ${elemGrades[0]}–${elemGrades[elemGrades.length - 1]}`,
            sub: isIntl
              ? `${countIn(elemGrades)} ${t('lessons_suffix')} · IC3 Spark`
              : `${countIn(elemGrades)} ${t('lessons_suffix')} · ${t('wm_series_count')}`,
            icon: <PixelElementaryIcon size={24} />,
          },
        ]
      : []),
    ...(midGrades.length > 0
      ? [
          {
            id: 'middle' as const,
            grade: midGrades[0],
            title: isIntl ? (isEn ? 'Middle School · IC3 GS6' : 'Cấp 2 · IC3 GS6') : t('level_middle_full'),
            range: isIntl ? 'Level 1–3' : `${t('grade_prefix')} ${midGrades[0]}–${midGrades[midGrades.length - 1]}`,
            sub: isIntl
              ? `${countIn(midGrades)} ${t('lessons_suffix')} · IC3 GS6`
              : `${countIn(midGrades)} ${t('lessons_suffix')} · ${t('wm_series_count')}`,
            icon: <PixelMiddleSchoolIcon size={24} />,
          },
        ]
      : []),
    ...(highGrades.length > 0
      ? [
          {
            id: 'high' as const,
            grade: highGrades[0],
            title: t('level_high_full'),
            range: `${t('grade_prefix')} ${highGrades[0]}–${highGrades[highGrades.length - 1]}`,
            sub: `${countIn(highGrades)} ${t('lessons_suffix')} · ${t('wm_series_count')}`,
            icon: <PixelHighSchoolIcon size={24} />,
          },
        ]
      : []),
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
          <ChevronRight size={12} /> <span className="font-semibold text-[var(--accent)]">{subjectTitle} · {selectedGradeLabel}</span>
          <ChevronRight size={12} />
          {isIntl ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg et-well text-[var(--text-secondary)]">
              <BookOpen size={12} />
              <span>Certiport IC3 Spark & GS6</span>
            </span>
          ) : (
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
          )}
        </nav>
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
                {subjectTitle} · {selectedGradeLabel}{' '}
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
              <div className="text-xs text-[var(--text-muted)]">{t('wm_progress')} {subjectShort} · {selectedGradeLabel}</div>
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
              { val: isIntl ? 'IC3' : isEn ? '3 Series' : '3 SGK', lbl: isIntl ? 'Spark · GS6' : 'KNTT·CD·CTST', cls: 'text-sky-500' },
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
        <div className={`grid grid-cols-1 ${levels.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-3`}>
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
                <span>{formatGradeOrLevelLabel(g, selectedSubject, language)}</span>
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

      {!loadingSubject && !isAdmin && firstLesson && !firstLessonDone && gradeNodes.length > 1 && (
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
        <div className="flex flex-col gap-6">
          {groupedNodes.map((group, gIdx) => {
            const doneCount = group.items.filter((it) => mastery[it.id]?.isCompleted).length;
            const allDone = doneCount === group.items.length;
            const topicPct = group.items.length > 0 ? Math.round((doneCount / group.items.length) * 100) : 0;
            return (
              <section key={group.domain} className="et-surface rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-sm">
                <div className="relative px-4 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-gradient-to-r from-[var(--accent-soft)] via-[var(--bg-subtle)] to-[var(--bg-subtle)] flex items-center justify-between gap-3 flex-wrap">
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-[var(--accent)]" />
                  <div className="flex items-center gap-3.5 pl-1">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--accent-border)] shadow-sm flex items-center justify-center shrink-0">
                      <FolderOpen size={18} />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--accent)] text-white shadow-xs">
                          {t('wm_topic_prefix')} {gIdx + 1}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          {group.items.length} {t('lessons_count')}
                        </span>
                      </div>
                      <h2 className="font-bold text-sm sm:text-base text-[var(--text-primary)] tracking-tight">{group.domain}</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
                        <div className="h-full bg-[var(--accent)] transition-all duration-300" style={{ width: `${topicPct}%` }} />
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-[var(--text-muted)]">{topicPct}%</span>
                    </div>
                    <span className={`text-xs font-mono font-semibold px-3 py-1 rounded-full border flex items-center gap-1.5 shadow-xs ${allDone ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)]'}`}>
                      <CheckCircle2 size={13} className={allDone ? 'text-emerald-500' : 'text-[var(--accent)]'} /> {doneCount}/{group.items.length} {t('wm_done_count')}
                    </span>
                  </div>
                </div>

                {viewMode === 'list' ? (
                  <div className="p-3.5 sm:p-4 flex flex-col gap-3 bg-[var(--bg-canvas)]/40">
                    {group.items.map((node, idx) => {
                      const rec = mastery[node.id];
                      const completed = rec?.isCompleted || false;
                      const { locked, label: lockLabel } = getLockLabel(node);
                      const hasVisual = node.lesson_data.theory?.sections?.some((s) => Boolean(s.visual)) || node.lesson_data.theory?.worked_examples?.some((e) => Boolean(e.visual));
                      const hasExamples = Boolean(node.lesson_data.theory?.worked_examples?.length);
                      const hasMapping = Boolean(node.textbook_mapping);
                      const quizCount = node.lesson_data.quiz?.length || 0;

                      return (
                        <div
                          key={node.id}
                          className={`group rounded-xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all ${
                            completed
                              ? 'bg-[var(--accent-soft)]/40 border-[var(--accent-border)]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-border)] hover:shadow-md'
                          } ${locked ? 'opacity-65' : ''}`}
                        >
                          <div className="flex items-start gap-3.5 flex-1 min-w-0">
                            <div className="shrink-0 flex flex-col items-center gap-1.5">
                              <div
                                className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono border shadow-xs ${
                                  completed
                                    ? 'bg-emerald-500 text-white border-emerald-600'
                                    : locked
                                      ? 'et-well text-[var(--text-muted)]'
                                      : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)] group-hover:bg-[var(--accent)] group-hover:text-white transition-colors'
                                }`}
                              >
                                <span className="text-[9px] uppercase leading-none opacity-80">{t('wm_lesson_prefix')}</span>
                                <span className="text-sm font-bold leading-tight">{String(idx + 1).padStart(2, '0')}</span>
                              </div>
                              <StarStrip stars={rec?.stars || 0} size={11} />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <h3
                                onClick={() => !locked && onSelectNode(node)}
                                className={`text-sm sm:text-[15px] font-bold leading-snug tracking-tight ${locked ? 'cursor-not-allowed' : 'cursor-pointer group-hover:text-[var(--accent)] transition-colors'}`}
                              >
                                <MathText text={node.title} />
                              </h3>
                              {node.lesson_data.concept?.summary && (
                                <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                                  <MathText text={node.lesson_data.concept.summary} />
                                </p>
                              )}
                              <div className="flex items-center gap-2 pt-1 text-[11px] text-[var(--text-muted)] flex-wrap">
                                <span className="px-2.5 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] font-medium">
                                  {getTemplateLabel(node.template, language)}
                                </span>
                                {quizCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-md et-well font-mono text-[var(--text-secondary)]">
                                    {quizCount} {isEn ? 'questions' : 'câu hỏi'}
                                  </span>
                                )}
                                {hasVisual && (
                                  <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-500 border border-sky-500/20 inline-flex items-center gap-1">
                                    <Eye size={11} /> {t('wm_visual_badge')}
                                  </span>
                                )}
                                {hasExamples && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20 inline-flex items-center gap-1">
                                    <Sparkles size={11} /> {t('wm_examples_badge')}
                                  </span>
                                )}
                                <span className="font-mono flex items-center gap-1"><Clock size={11} /> ~{node.estimated_minutes}{isEn ? 'm' : 'p'}</span>
                              </div>
                            </div>
                          </div>
                          {hasMapping && (
                            <div className="lg:w-[300px] shrink-0"><MappingBox node={node} selectedBook={selectedBook} isEn={isEn} /></div>
                          )}
                          <div className="shrink-0 flex justify-end">
                            {locked ? (
                              <span title={lockLabel} className="flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl et-well text-[var(--text-muted)]"><Lock size={13} /> {lockLabel}</span>
                            ) : (
                              <Button variant={completed ? 'ghost' : 'primary'} size="sm" className="px-4 py-2 shadow-sm" onClick={() => onSelectNode(node)}>
                                <BookOpen size={14} /> {completed ? t('wm_review') : t('wm_study')}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-[var(--bg-canvas)]/40">
                    {group.items.map((node, idx) => {
                      const rec = mastery[node.id];
                      const completed = rec?.isCompleted || false;
                      const { locked, label: lockLabel } = getLockLabel(node);
                      const hasMapping = Boolean(node.textbook_mapping);
                      return (
                        <Card key={node.id} variant={completed ? 'green' : 'default'} className={`flex flex-col justify-between h-full et-card-hover hover:border-[var(--accent-border)] ${locked ? 'opacity-65' : ''}`}>
                          <div className="flex flex-col flex-1">
                            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 mb-2.5">
                              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${completed ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' : 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]'}`}>
                                {t('wm_lesson_prefix')} {String(idx + 1).padStart(2, '0')}
                              </span>
                              <StarStrip stars={rec?.stars || 0} size={13} />
                            </div>
                            <h3 className="font-bold text-sm leading-snug line-clamp-2 min-h-[2.5rem] mb-1.5"><MathText text={node.title} /></h3>
                            {node.lesson_data.concept?.summary && (
                              <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 mb-2.5">
                                <MathText text={node.lesson_data.concept.summary} />
                              </p>
                            )}
                            {hasMapping && (
                              <div className="mt-auto"><MappingBox node={node} selectedBook={selectedBook} compact isEn={isEn} /></div>
                            )}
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
