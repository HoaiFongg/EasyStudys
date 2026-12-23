import React, { useEffect, useMemo, useState } from 'react';
import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { formatGradeOrLevelLabel, getSubjectMeta } from '../../packages/domain/subjects';
import {
  filterAndGroupNodes,
  getFirstLessonOfGrade,
  getGradesForLevel,
  getNodeLockState,
  getSchoolLevelForGrade,
  getTemplateLabel,
  SchoolLevel,
  TextbookFilterId,
} from '../../packages/domain/curriculumFilter';
import { useI18n } from '../i18nContext';
import { MathText } from './MathText';
import { PixelStarIcon } from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import { ArrowRight, CheckCircle2, Lock, Search } from 'lucide-react';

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
  onSelectBook?: (book: TextbookFilterId) => void;
  onOpenTextbookSettings?: () => void;
  onOpenGeometry3D?: () => void;
  onOpenReview?: () => void;
  dueCount?: number;
}

const BOOK_OPTIONS: Array<{ id: TextbookFilterId; vi: string; en: string }> = [
  { id: 'all', vi: 'Tất cả 3 bộ SGK', en: 'All 3 Textbooks' },
  { id: 'kntt', vi: 'Kết nối tri thức', en: 'KNTT' },
  { id: 'canhdieu', vi: 'Cánh Diều', en: 'Kite' },
  { id: 'ctst', vi: 'Chân trời sáng tạo', en: 'CTST' },
];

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
  onSelectBook,
  onOpenTextbookSettings,
  onOpenGeometry3D,
  onOpenReview,
  dueCount = 0,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [localBook, setLocalBook] = useState<TextbookFilterId>(selectedBook);

  useEffect(() => {
    setLocalBook(selectedBook);
  }, [selectedBook]);

  const handleBookPick = (book: TextbookFilterId) => {
    sound.playClick();
    setLocalBook(book);
    if (onSelectBook) {
      onSelectBook(book);
    } else if (book !== selectedBook) {
      onOpenTextbookSettings?.();
    }
  };

  const subjectMeta = getSubjectMeta(selectedSubject);
  const activeLevel = getSchoolLevelForGrade(selectedGrade);
  const isIntl = selectedSubject === 'intl-informatics';

  const levelTabs: Array<{ id: SchoolLevel; label: string; count: number }> = useMemo(() => {
    const levels: SchoolLevel[] = isIntl
      ? ['elementary', 'middle']
      : selectedSubject === 'informatics'
        ? ['elementary', 'middle', 'high']
        : ['elementary', 'middle', 'high'];

    return levels.map((lvl) => {
      const grades = getGradesForLevel(lvl, subjectMeta.availableGrades);
      const count = nodes.filter((n) => grades.includes(n.grade as Grade)).length;
      let label = '';
      if (isIntl) {
        label = lvl === 'elementary' ? (isEn ? 'Level 1 · IC3 Spark' : 'Cấp 1 · IC3 Spark') : isEn ? 'Level 2 · IC3 GS6' : 'Cấp 2 · IC3 GS6';
      } else {
        label =
          lvl === 'elementary'
            ? t('level_elementary')
            : lvl === 'middle'
              ? t('level_middle')
              : t('level_high');
      }
      return { id: lvl, label, count };
    });
  }, [isIntl, selectedSubject, nodes, isEn, t]);

  const gradesInLevel = useMemo(
    () => getGradesForLevel(activeLevel, subjectMeta.availableGrades),
    [activeLevel, subjectMeta.availableGrades]
  );

  const effectiveBook = isIntl ? 'all' : localBook;

  const gradeNodes = useMemo(
    () => nodes.filter((n) => n.grade === selectedGrade),
    [nodes, selectedGrade]
  );

  const { filteredNodes, groupedNodes } = useMemo(
    () => filterAndGroupNodes(nodes, selectedGrade, effectiveBook, searchQuery),
    [nodes, selectedGrade, effectiveBook, searchQuery]
  );

  const completedInGrade = gradeNodes.filter((n) => mastery[n.id]?.isCompleted).length;
  const threeStarsInGrade = gradeNodes.filter((n) => (mastery[n.id]?.stars || 0) === 3).length;
  const pctInGrade = gradeNodes.length > 0 ? Math.round((completedInGrade / gradeNodes.length) * 100) : 0;

  const firstUncompletedIdx = gradeNodes.findIndex((n) => !mastery[n.id]?.isCompleted);
  const nextTargetNode =
    (firstUncompletedIdx >= 0 ? gradeNodes[firstUncompletedIdx] : gradeNodes[0]) ||
    getFirstLessonOfGrade(nodes, selectedGrade);
  const nextLessonNum = firstUncompletedIdx >= 0 ? firstUncompletedIdx + 1 : 1;

  const gradeTitleSuffix = formatGradeOrLevelLabel(selectedGrade, selectedSubject, language);
  const subjectTitlePrefix = isIntl
    ? selectedGrade <= 5
      ? 'IC3 Spark'
      : 'IC3 GS6'
    : isEn
      ? subjectMeta.nameEn
      : subjectMeta.name;

  const levelBadgeText = isIntl
    ? selectedGrade <= 5
      ? isEn
        ? 'TIER 1 · CERTIPORT'
        : 'CẤP 1 · CERTIPORT'
      : isEn
        ? 'TIER 2 · CERTIPORT'
        : 'CẤP 2 · CERTIPORT'
    : isEn
      ? 'GRADE ROADMAP · GDPT 2018'
      : 'LỘ TRÌNH KHỐI LỚP · GDPT 2018';

  const getLockLabel = (node: CurriculumNode) => {
    if (isAdmin) return { locked: false, label: '' };
    const lockState = getNodeLockState(node, nodes, mastery);
    if (lockState.locked) {
      const idx = gradeNodes.findIndex((n) => n.id === node.id);
      const prevNum = idx > 0 ? idx : 1;
      return {
        locked: true,
        label: isEn ? `Unlocks after Lesson ${prevNum}` : `Mở sau Bài ${prevNum}`,
      };
    }
    return { locked: false, label: '' };
  };

  const isMath = selectedSubject === 'math';
  const mathTitle = isEn ? `Math ${selectedGrade}` : `Toán ${selectedGrade}`;
  const activeBookMeta = BOOK_OPTIONS.find((b) => b.id === effectiveBook) || BOOK_OPTIONS[0];
  const topicSummary = useMemo(() => {
    const { groupedNodes: fullGroups } = filterAndGroupNodes(nodes, selectedGrade, effectiveBook, '');
    return fullGroups.map((g) => ({
      domain: g.domain,
      total: g.items.length,
      done: g.items.filter((n) => mastery[n.id]?.isCompleted).length,
    }));
  }, [nodes, selectedGrade, effectiveBook, mastery]);

  return (
    <div
      className={`w-full mx-auto flex flex-col pb-12 anim-fade-up ${
        isMath
          ? 'max-w-[1600px] lg:px-4 gap-10 lg:gap-12'
          : 'max-w-[1280px] gap-6'
      }`}
    >
      {isMath ? (
        <>
          {/* 1. MATH HEADER: Title + Progress (left) | Grade + Active Book label (right) */}
          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-2 pb-6 border-b border-[var(--border-subtle)]">
            <div className="space-y-3 min-w-0">
              <div className="flex items-center gap-4 flex-wrap">
                {levelTabs.map((lt) => {
                  const active = lt.id === activeLevel;
                  return (
                    <button
                      key={lt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        const targetGrades = getGradesForLevel(lt.id, subjectMeta.availableGrades);
                        if (targetGrades.length > 0) onGradeChange?.(targetGrades[0]);
                      }}
                      className={`min-h-[44px] inline-flex items-center text-sm transition-colors cursor-pointer ${
                        active
                          ? 'text-[#114B36] dark:text-emerald-400 font-semibold underline underline-offset-4 decoration-2'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'
                      }`}
                    >
                      {lt.label}
                    </button>
                  );
                })}
              </div>

              <h1 className="text-4xl sm:text-[44px] font-extrabold tracking-tight leading-tight text-[#114B36] dark:text-emerald-400">
                {mathTitle}
              </h1>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                <p className="text-sm sm:text-[15px] text-[var(--text-secondary)]">
                  {isEn
                    ? `${gradeNodes.length} sequential lessons. Complete each lesson to unlock the next.`
                    : `${gradeNodes.length} bài học theo thứ tự. Học xong bài trước sẽ mở bài sau.`}
                </p>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {isEn
                      ? `${completedInGrade}/${gradeNodes.length} done`
                      : `${completedInGrade}/${gradeNodes.length} bài`}
                  </span>
                  <div className="w-28 h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden border border-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[#114B36] dark:bg-emerald-400 transition-all"
                      style={{ width: `${pctInGrade}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                {gradesInLevel.map((g) => {
                  const active = g === selectedGrade;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onGradeChange?.(g);
                      }}
                      className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#114B36] text-white'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {t('grade_prefix')} {g}
                    </button>
                  );
                })}
              </div>
              <div className="text-sm text-[var(--text-secondary)]">
                {isEn ? 'Textbook:' : 'Sách đang chọn:'}{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {isEn ? activeBookMeta.en : activeBookMeta.vi}
                </strong>
              </div>
            </div>
          </section>

          {/* 2. THREE FULL-WIDTH FEATURE BLOCKS */}
          <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.2fr)] gap-5 lg:gap-6 items-stretch">
            {/* Feature 1: Hình học 3D (Largest, Deep Forest Green) */}
            <div className="rounded-2xl bg-[#114B36] text-white p-6 sm:p-7 flex flex-col sm:flex-row justify-between gap-6 overflow-hidden">
              <div className="flex flex-col justify-between gap-5 min-w-0 flex-1">
                <div className="space-y-2">
                  <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-snug">
                    {t('nav_geometry3d')}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-emerald-100/90 leading-relaxed max-w-md">
                    {isEn
                      ? 'Rotate 3D solids, unfold 2D nets, and inspect geometry formulas directly.'
                      : 'Xoay trực tiếp hình trụ, nón, cầu, xem hình trải phẳng và tra cứu công thức.'}
                  </p>
                </div>
                {onOpenGeometry3D && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onOpenGeometry3D();
                      }}
                      className="min-h-[44px] px-5 rounded-xl bg-white hover:bg-emerald-50 text-[#114B36] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>{isEn ? 'Explore 3D shapes' : 'Khám phá hình 3D'}</span>
                      <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Clean mathematical 3D wireframe SVG illustration */}
              <div className="hidden sm:flex items-center justify-center shrink-0 w-40 lg:w-44" aria-hidden="true">
                <svg viewBox="0 0 180 140" className="w-full h-auto" fill="none">
                  {/* Cylinder */}
                  <ellipse cx="52" cy="36" rx="28" ry="10" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />
                  <path d="M24 36v58c0 5.5 12.5 10 28 10s28-4.5 28-10V36" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />
                  <path d="M24 94c0-5.5 12.5-10 28-10s28 4.5 28 10" stroke="rgba(255,255,255,0.4)" strokeWidth="1.3" strokeDasharray="4 4" />
                  {/* Cone */}
                  <path d="M128 24l32 76" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
                  <path d="M128 24l-32 76" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
                  <line x1="128" y1="24" x2="128" y2="100" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeDasharray="3 3" />
                  <path d="M96 100c0 5.5 14.3 10 32 10s32-4.5 32-10" stroke="rgba(255,255,255,0.9)" strokeWidth="1.6" />
                  <path d="M96 100c0-5.5 14.3-10 32-10s32 4.5 32 10" stroke="rgba(255,255,255,0.38)" strokeWidth="1.2" strokeDasharray="4 4" />
                  {/* Right-angle marker */}
                  <path d="M128 92h7v8" stroke="rgba(255,255,255,0.55)" strokeWidth="1.2" />
                  {/* Sphere arc accent */}
                  <circle cx="94" cy="112" r="18" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
                  <ellipse cx="94" cy="112" rx="18" ry="5.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1.1" strokeDasharray="3 3" />
                </svg>
              </div>
            </div>

            {/* Feature 2: Ôn tập (Warm subtle surface) */}
            <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">
                    {isEn ? 'Review' : 'Ôn tập'}
                  </h2>
                  {/* Subtle circle / chord math motif */}
                  <svg viewBox="0 0 44 44" className="w-10 h-10 shrink-0 text-[#114B36] dark:text-emerald-400" fill="none" aria-hidden="true">
                    <circle cx="22" cy="22" r="17" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
                    <path d="M22 22L36 12" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M22 22L39 22" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.3" strokeDasharray="3 3" />
                    <circle cx="22" cy="22" r="2.2" fill="currentColor" />
                  </svg>
                </div>

                {dueCount > 0 ? (
                  <p className="text-sm sm:text-[15px] text-[var(--text-primary)] leading-relaxed">
                    {isEn ? (
                      <>
                        <strong className="font-bold text-[#114B36] dark:text-emerald-400 tabular-nums">{dueCount}</strong>{' '}
                        {dueCount === 1 ? 'lesson is due for review today.' : 'lessons are due for review today.'}
                      </>
                    ) : (
                      <>
                        Có{' '}
                        <strong className="font-bold text-[#114B36] dark:text-emerald-400 tabular-nums">{dueCount}</strong>{' '}
                        công thức cần ôn lại hôm nay.
                      </>
                    )}
                  </p>
                ) : (
                  <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                    {isEn
                      ? 'Recall key formulas from completed lessons to remember them longer.'
                      : 'Nhắc lại công thức từ các bài đã học để nhớ lâu hơn.'}
                  </p>
                )}
              </div>

              {onOpenReview && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenReview();
                    }}
                    className="min-h-[44px] px-5 rounded-xl border border-[#114B36] dark:border-emerald-400 text-[#114B36] dark:text-emerald-400 hover:bg-[#114B36] hover:text-white dark:hover:bg-emerald-400 dark:hover:text-[#091812] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{isEn ? 'Review now' : 'Ôn ngay'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Feature 3: Bộ sách đang học (White crisp surface with direct book buttons) */}
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  {isEn ? 'Active textbook' : 'Bộ sách đang học'}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {isEn
                    ? 'Choose the textbook matching your class to filter lesson mapping.'
                    : 'Chọn bộ sách bạn đang dùng để xem bài học sát chương trình trên lớp.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BOOK_OPTIONS.map((book) => {
                  const active = effectiveBook === book.id;
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => handleBookPick(book.id)}
                      className={`min-h-[44px] px-3 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer border text-center ${
                        active
                          ? 'bg-[#114B36] border-[#114B36] text-white'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]/60'
                      }`}
                    >
                      {isEn ? book.en : book.vi}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. CONTINUE LEARNING BANNER (Deep Forest Green) */}
          {!searchQuery.trim() && nextTargetNode && (
            <section className="rounded-2xl bg-[#114B36] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 min-w-0">
                <div className="text-sm text-emerald-100/90 font-medium">
                  {isEn
                    ? `Continue learning · Lesson ${nextLessonNum}`
                    : `Tiếp tục học · Bài ${nextLessonNum}`}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold leading-snug tracking-tight">
                  <MathText text={nextTargetNode.title} />
                </h2>
                <div className="text-sm text-emerald-100/85">
                  {nextTargetNode.estimated_minutes} {isEn ? 'min' : 'phút'}
                  {(nextTargetNode.lesson_data.quiz?.length || 0) > 0 &&
                    ` · ${nextTargetNode.lesson_data.quiz.length} ${isEn ? 'questions' : 'câu hỏi'}`}
                  {` · ${getTemplateLabel(nextTargetNode.template, language)}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectNode(nextTargetNode);
                }}
                className="min-h-[44px] px-6 rounded-xl bg-white hover:bg-emerald-50 text-[#114B36] text-sm font-bold transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-2"
              >
                <span>{isEn ? 'Start lesson' : 'Vào học'}</span>
                <ArrowRight size={16} />
              </button>
            </section>
          )}

          {/* 4. LESSON LIST (70%) + SEARCH & TOPIC SUMMARY SIDEBAR (30%) */}
          {loadingSubject ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
              {isEn ? 'Loading curriculum...' : 'Đang tải lộ trình bài học...'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-10 lg:gap-12 items-start">
              {/* LEFT 70%: CONTINUOUSLY NUMBERED 1 -> 12 LESSON LIST */}
              <div className="min-w-0 space-y-10">
                {groupedNodes.length > 0 ? (
                  groupedNodes.map((group) => (
                    <section key={group.domain}>
                      <h3 className="text-lg sm:text-xl font-bold text-[#114B36] dark:text-emerald-400 mb-3">
                        {group.domain}
                      </h3>
                      <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                        {group.items.map((node) => {
                          const rec = mastery[node.id];
                          const completed = rec?.isCompleted || false;
                          const { locked } = getLockLabel(node);
                          const realIdx = gradeNodes.findIndex((n) => n.id === node.id);
                          const lessonNum = realIdx >= 0 ? realIdx + 1 : 1;
                          const isCurrent = Boolean(nextTargetNode && node.id === nextTargetNode.id && !locked);

                          return (
                            <button
                              key={node.id}
                              type="button"
                              disabled={locked}
                              onClick={() => {
                                if (locked) return;
                                sound.playClick();
                                onSelectNode(node);
                              }}
                              className={`w-full min-h-[56px] px-3 sm:px-4 py-3.5 flex items-center justify-between gap-4 text-left transition-colors ${
                                isCurrent
                                  ? 'bg-[#114B36]/[0.06] dark:bg-emerald-400/10 border-l-4 border-l-[#114B36] dark:border-l-emerald-400 cursor-pointer'
                                  : locked
                                    ? 'cursor-not-allowed'
                                    : 'hover:bg-[var(--bg-subtle)]/60 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center gap-4 min-w-0">
                                <span
                                  className={`w-8 h-8 rounded-full text-sm font-bold flex items-center justify-center shrink-0 tabular-nums ${
                                    isCurrent
                                      ? 'bg-[#114B36] text-white'
                                      : completed
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                        : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                                  }`}
                                >
                                  {lessonNum}
                                </span>
                                <span
                                  className={`text-sm sm:text-[15px] leading-snug ${
                                    isCurrent
                                      ? 'font-bold text-[#114B36] dark:text-emerald-300'
                                      : 'font-medium text-[var(--text-primary)]'
                                  }`}
                                >
                                  <MathText text={node.title} />
                                </span>
                              </div>

                              <div className="shrink-0 flex items-center gap-2.5">
                                {locked ? (
                                  <Lock size={16} className="text-[var(--text-muted)]" />
                                ) : isCurrent ? (
                                  <span className="text-xs sm:text-sm font-semibold text-[#114B36] dark:text-emerald-400 inline-flex items-center gap-1">
                                    <span className="hidden sm:inline">{isEn ? 'Open' : 'Đang học'}</span>
                                    <ArrowRight size={15} />
                                  </span>
                                ) : completed ? (
                                  <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <ArrowRight size={15} className="text-[var(--text-muted)]" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))
                ) : (
                  <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
                    {isEn ? 'No matching lessons.' : 'Không tìm thấy bài học phù hợp.'}
                  </div>
                )}
              </div>

              {/* RIGHT 30%: SEARCH + REAL TOPIC SUMMARY + PARABOLA MOTIF */}
              <aside className="space-y-8 lg:sticky lg:top-24">
                <div className="space-y-2">
                  <label
                    htmlFor="math-lesson-search"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {isEn ? 'Find lesson' : 'Tìm bài học'}
                  </label>
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                    />
                    <input
                      id="math-lesson-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={isEn ? 'e.g. parabola' : 'Ví dụ: parabol'}
                      className="min-h-[44px] w-full pl-10 pr-3.5 text-sm rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#114B36] focus:ring-2 focus:ring-[#114B36]/15 transition-colors"
                    />
                  </div>
                </div>

                {/* Real Topic Summary */}
                {topicSummary.length > 0 && (
                  <div className="space-y-3 pt-6 border-t border-[var(--border-subtle)]">
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">
                      {isEn ? 'Topics in this grade' : 'Phân bố chủ đề'}
                    </h4>
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {topicSummary.map((item) => (
                        <div key={item.domain} className="py-3 flex items-center justify-between gap-3 text-sm">
                          <span className="text-[var(--text-secondary)]">{item.domain}</span>
                          <span className="font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                            {item.done}/{item.total} {isEn ? 'lessons' : 'bài'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Minimal parabola SVG illustration (y = ax²) */}
                <div className="pt-6 border-t border-[var(--border-subtle)]" aria-hidden="true">
                  <svg viewBox="0 0 260 130" className="w-full h-auto text-[#114B36] dark:text-emerald-400" fill="none">
                    {/* Coordinate axes */}
                    <line x1="20" y1="104" x2="240" y2="104" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
                    <line x1="130" y1="120" x2="130" y2="10" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
                    {/* Subtle reference grid */}
                    <line x1="75" y1="100" x2="75" y2="108" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
                    <line x1="185" y1="100" x2="185" y2="108" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
                    {/* Parabola curve y = ax^2 */}
                    <path d="M44 18 Q130 190 216 18" stroke="currentColor" strokeOpacity="0.8" strokeWidth="2" />
                    {/* Sample points */}
                    <circle cx="88" cy="67" r="3" fill="currentColor" fillOpacity="0.65" />
                    <circle cx="130" cy="104" r="3.5" fill="currentColor" />
                    <circle cx="172" cy="67" r="3" fill="currentColor" fillOpacity="0.65" />
                    <line x1="88" y1="67" x2="88" y2="104" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1="172" y1="67" x2="172" y2="104" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
                    {/* Formula label */}
                    <text x="190" y="28" fill="currentColor" fillOpacity="0.7" fontSize="11" fontStyle="italic">
                      y = ax²
                    </text>
                  </svg>
                </div>
              </aside>
            </div>
          )}
        </>
      ) : (
        <>
          {/* TOP HERO SPLIT (other subjects) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pt-2">
          <div className="lg:col-span-7 space-y-3.5">
            <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 flex-wrap">
              <span>{isEn ? subjectMeta.nameEn : subjectMeta.name}</span>
              <span>&gt;</span>
              <span>{subjectTitlePrefix}</span>
              <span>&gt;</span>
              <span className="font-semibold text-[var(--text-primary)]">{gradeTitleSuffix}</span>
            </div>

            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
              {levelBadgeText}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {subjectTitlePrefix}{' '}
              <span className="text-[#114B36] dark:text-emerald-400">
                {isIntl ? gradeTitleSuffix.replace(/^IC3 (?:Spark|GS6)\s*·\s*/i, '') : gradeTitleSuffix}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              {currentWorld?.description || (isEn ? subjectMeta.descriptionEn : subjectMeta.description)}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-3 py-1 rounded-lg bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                {gradeNodes.length} {isEn ? 'lessons' : 'bài học'}
              </span>
              <span className="px-3 py-1 rounded-lg bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                {isIntl ? (isEn ? 'Certiport Standard' : 'Chuẩn Certiport') : 'GDPT 2018 · 3 SGK'}
              </span>
              <span className="px-3 py-1 rounded-lg bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)]">
                {activeLevel === 'elementary'
                  ? t('level_elementary')
                  : activeLevel === 'middle'
                    ? t('level_middle')
                    : t('level_high')}
              </span>
            </div>
          </div>

          {/* Right Forest-Green Progress Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#114B36] text-white p-6 space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-emerald-200/80">
                {isEn ? 'YOUR PROGRESS' : 'TIẾN ĐỘ CỦA BẠN'}
              </div>

              <div className="flex items-baseline gap-2.5">
                <span className="text-4xl font-extrabold font-mono tabular-nums">
                  {completedInGrade}/{gradeNodes.length}
                </span>
                <span className="text-xs text-emerald-100/80">
                  {isEn ? 'lessons completed' : 'bài hoàn thành'}
                </span>
              </div>

              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-300 transition-all"
                  style={{ width: `${pctInGrade}%` }}
                />
              </div>

              <div className="text-xs text-emerald-100/80">
                {threeStarsInGrade} {isEn ? 'lessons with 3 stars' : 'bài đạt 3 sao'}
              </div>

              {nextTargetNode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onSelectNode(nextTargetNode);
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-white hover:bg-emerald-50 text-[#114B36] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>
                    {isEn ? `Start Lesson ${nextLessonNum} now` : `Học Bài ${nextLessonNum} ngay`}
                  </span>
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        </section>

      {/* LEVEL TABS + GRADE PILLS */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-4 overflow-x-auto">
          {levelTabs.map((lt) => {
            const active = lt.id === activeLevel;
            return (
              <button
                key={lt.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  const targetGrades = getGradesForLevel(lt.id, subjectMeta.availableGrades);
                  if (targetGrades.length > 0) onGradeChange?.(targetGrades[0]);
                }}
                className={`relative pb-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--text-primary)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                }`}
              >
                <span>{lt.label}</span>
                <span className="ml-1.5 font-mono text-[11px] opacity-75">{lt.count}</span>
                {active && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#114B36] dark:bg-emerald-400 rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {gradesInLevel.map((g) => {
            const active = g === selectedGrade;
            const label = isIntl ? `Level ${g <= 5 ? g - 2 : g - 5}` : `${t('grade_prefix')} ${g}`;
            return (
              <button
                key={g}
                type="button"
                onClick={() => {
                  sound.playClick();
                  onGradeChange?.(g);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#114B36] text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {label}
              </button>
            );
          })}

          {!isIntl && (
            <select
              value={localBook}
              onChange={(e) => {
                setLocalBook(e.target.value as TextbookFilterId);
                if (e.target.value !== selectedBook) onOpenTextbookSettings?.();
              }}
              aria-label="Textbook filter"
              className="et-input px-2.5 py-1.5 text-xs"
            >
              {BOOK_OPTIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {isEn ? b.en : b.vi}
                </option>
              ))}
            </select>
          )}
        </div>
      </section>

      {/* SEARCH BAR (compact) */}
      <div className="relative max-w-md">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('wm_search_placeholder')}
          className="et-input w-full pl-9 pr-3 py-2 text-xs"
        />
      </div>

      {/* TOPIC LESSON LISTS */}
      {loadingSubject ? (
        <div className="et-surface rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
          {isEn ? 'Loading curriculum...' : 'Đang tải lộ trình bài học...'}
        </div>
      ) : groupedNodes.length > 0 ? (
        <div className="flex flex-col gap-5">
          {groupedNodes.map((group, gIdx) => {
            const doneCount = group.items.filter((it) => mastery[it.id]?.isCompleted).length;
            const topicPct = group.items.length > 0 ? Math.round((doneCount / group.items.length) * 100) : 0;

            return (
              <section key={group.domain} className="et-surface rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                      {isEn ? `TOPIC ${gIdx + 1}` : `CHỦ ĐỀ ${gIdx + 1}`} · {group.items.length}{' '}
                      {isEn ? 'LESSONS' : 'BÀI HỌC'}
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--text-primary)] mt-0.5">
                      {group.domain}
                    </h2>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                    {topicPct}% · {doneCount}/{group.items.length} {isEn ? 'done' : 'hoàn thành'}
                  </div>
                </div>

                <div className="divide-y divide-[var(--border-subtle)]">
                  {group.items.map((node, idx) => {
                    const rec = mastery[node.id];
                    const completed = rec?.isCompleted || false;
                    const { locked, label: lockLabel } = getLockLabel(node);
                    const quizCount = node.lesson_data.quiz?.length || 0;
                    const num = String(idx + 1).padStart(2, '0');

                    return (
                      <div
                        key={node.id}
                        className={`px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          locked ? 'opacity-65' : 'hover:bg-[var(--bg-subtle)]/50'
                        }`}
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <span className="font-mono text-base sm:text-lg font-bold tabular-nums text-[var(--text-muted)] pt-0.5 shrink-0 w-7">
                            {num}
                          </span>
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3
                                onClick={() => !locked && onSelectNode(node)}
                                className={`text-sm sm:text-[15px] font-bold text-[var(--text-primary)] ${
                                  locked ? 'cursor-not-allowed' : 'cursor-pointer hover:text-[#114B36] dark:hover:text-emerald-400'
                                }`}
                              >
                                <MathText text={node.title} />
                              </h3>
                              {completed && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 size={13} />
                                  {rec?.stars || 0}★
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 flex-wrap">
                              <span>{getTemplateLabel(node.template, language)}</span>
                              {quizCount > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    {quizCount} {isEn ? 'questions' : 'câu hỏi'}
                                  </span>
                                </>
                              )}
                              <span>·</span>
                              <span>
                                {node.estimated_minutes} {isEn ? 'min' : 'phút'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center justify-end gap-2">
                          {rec && rec.stars > 0 && (
                            <div className="hidden md:flex items-center gap-0.5 mr-1">
                              {[0, 1, 2].map((s) => (
                                <PixelStarIcon key={s} size={12} filled={s < rec.stars} />
                              ))}
                            </div>
                          )}
                          {locked ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] px-3 py-1.5">
                              <Lock size={13} />
                              <span>{lockLabel}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                onSelectNode(node);
                              }}
                              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                completed
                                  ? 'border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                                  : 'bg-[#114B36] hover:bg-[#0D3B2A] text-white'
                              }`}
                            >
                              {completed ? (isEn ? 'Review' : 'Ôn lại') : isEn ? 'Enter lesson' : 'Vào học'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="et-surface rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
          {filteredNodes.length === 0 ? (isEn ? 'No matching lessons.' : 'Không tìm thấy bài học phù hợp.') : ''}
        </div>
      )}
        </>
      )}
    </div>
  );
};
