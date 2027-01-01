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
  const isMath = selectedSubject === 'math';
  const isInformatics = selectedSubject === 'informatics';

  const levelTabs: Array<{ id: SchoolLevel; label: string }> = useMemo(() => {
    const levels: SchoolLevel[] = isIntl
      ? ['elementary', 'middle']
      : ['elementary', 'middle', 'high'];

    return levels.map((lvl) => {
      let label = '';
      if (isIntl) {
        label =
          lvl === 'elementary'
            ? isEn
              ? 'Tier 1 · IC3 Spark'
              : 'Cấp 1 · IC3 Spark'
            : isEn
              ? 'Tier 2 · IC3 GS6'
              : 'Cấp 2 · IC3 GS6';
      } else {
        label =
          lvl === 'elementary'
            ? t('level_elementary')
            : lvl === 'middle'
              ? t('level_middle')
              : t('level_high');
      }
      return { id: lvl, label };
    });
  }, [isIntl, isEn, t]);

  const gradesInLevel = useMemo(
    () => getGradesForLevel(activeLevel, subjectMeta.availableGrades),
    [activeLevel, subjectMeta.availableGrades]
  );

  const effectiveBook = isIntl ? 'all' : localBook;

  const gradeNodes = useMemo(
    () => nodes.filter((n) => n.grade === selectedGrade),
    [nodes, selectedGrade]
  );

  const isMath6 = isMath && selectedGrade === 6;

  const { filteredNodes, groupedNodes } = useMemo(
    () => filterAndGroupNodes(nodes, selectedGrade, effectiveBook, searchQuery),
    [nodes, selectedGrade, effectiveBook, searchQuery]
  );

  // For Math 6, display lessons strictly in continuous unlock order 1 -> 43 without breaking saved mastery IDs
  const orderedGroups = useMemo(() => {
    if (!isMath6) return groupedNodes;
    const sequential = [...filteredNodes].sort((a, b) => {
      const idxA = gradeNodes.findIndex((n) => n.id === a.id);
      const idxB = gradeNodes.findIndex((n) => n.id === b.id);
      return idxA - idxB;
    });
    if (sequential.length === 0) return [];
    return [{ domain: isEn ? 'Grade 6 Mathematics Roadmap' : 'Lộ trình Toán lớp 6 (Bài 1 → 43)', items: sequential }];
  }, [isMath6, groupedNodes, filteredNodes, gradeNodes, isEn]);

  const completedInGrade = gradeNodes.filter((n) => mastery[n.id]?.isCompleted).length;
  const pctInGrade = gradeNodes.length > 0 ? Math.round((completedInGrade / gradeNodes.length) * 100) : 0;

  const firstUncompletedIdx = gradeNodes.findIndex((n) => !mastery[n.id]?.isCompleted);
  const nextTargetNode =
    (firstUncompletedIdx >= 0 ? gradeNodes[firstUncompletedIdx] : gradeNodes[0]) ||
    getFirstLessonOfGrade(nodes, selectedGrade);
  const nextLessonNum = firstUncompletedIdx >= 0 ? firstUncompletedIdx + 1 : 1;

  const pageTitle = isIntl
    ? formatGradeOrLevelLabel(selectedGrade, selectedSubject, language)
    : `${isEn ? subjectMeta.nameEn : subjectMeta.name} ${formatGradeOrLevelLabel(selectedGrade, selectedSubject, language)}`;

  const rawDescription =
    currentWorld?.description || (isEn ? subjectMeta.descriptionEn : subjectMeta.description);
  const normalizedDescription = rawDescription
    ? rawDescription.charAt(0).toUpperCase() + rawDescription.slice(1)
    : '';

  const topicSummary = useMemo(() => {
    const { groupedNodes: fullGroups } = filterAndGroupNodes(nodes, selectedGrade, effectiveBook, '');
    return fullGroups.map((g) => ({
      domain: g.domain,
      total: g.items.length,
      done: g.items.filter((n) => mastery[n.id]?.isCompleted).length,
    }));
  }, [nodes, selectedGrade, effectiveBook, mastery]);

  const hasLockedLessons = useMemo(() => {
    if (isAdmin) return false;
    return gradeNodes.some((node) => getNodeLockState(node, nodes, mastery).locked);
  }, [isAdmin, gradeNodes, nodes, mastery]);

  return (
    <div className="w-full max-w-[1600px] mx-auto lg:px-4 flex flex-col gap-10 lg:gap-12 pb-12 anim-fade-up">
      {/* 1. TOP HEADER: Level tabs + Title + Description (left) | Grades + Textbook buttons (right) */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-2 pb-6 border-b border-[var(--border-subtle)]">
        <div className="space-y-4 min-w-0 max-w-2xl">
          <div className="flex items-center gap-5 flex-wrap" role="tablist" aria-label={isEn ? 'School levels' : 'Cấp học'}>
            {levelTabs.map((lt) => {
              const active = lt.id === activeLevel;
              return (
                <button
                  key={lt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    sound.playClick();
                    const targetGrades = getGradesForLevel(lt.id, subjectMeta.availableGrades);
                    if (targetGrades.length > 0) onGradeChange?.(targetGrades[0]);
                  }}
                  className={`min-h-[40px] inline-flex items-center text-sm transition-colors cursor-pointer ${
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

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-tight text-[#114B36] dark:text-emerald-400">
              {pageTitle}
            </h1>
            {normalizedDescription && (
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                {normalizedDescription}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-4 shrink-0 w-full lg:w-auto">
          <div className="flex flex-col items-start lg:items-end gap-2 w-full">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {isIntl ? (isEn ? 'Level' : 'Cấp độ') : isEn ? 'Grade' : 'Chọn lớp'}
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {gradesInLevel.map((g) => {
                const active = g === selectedGrade;
                const label = isIntl ? `Level ${g <= 5 ? g - 2 : g - 5}` : `${t('grade_prefix')} ${g}`;
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      sound.playClick();
                      onGradeChange?.(g);
                    }}
                    className={`min-h-[42px] px-4 rounded-lg text-sm font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#114B36] border-[#114B36] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {!isIntl && (
            <div className="flex flex-col items-start lg:items-end gap-2 w-full">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {isEn ? 'Textbook' : 'Bộ sách'}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {BOOK_OPTIONS.map((book) => {
                  const active = effectiveBook === book.id;
                  return (
                    <button
                      key={book.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleBookPick(book.id)}
                      className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer border ${
                        active
                          ? 'bg-[#114B36] border-[#114B36] text-white'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {isEn ? book.en : book.vi}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. CONTINUE LEARNING BANNER */}
      {nextTargetNode && (
        <section className="rounded-xl bg-[#114B36] text-white p-6 sm:p-7 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 min-w-0 flex-1">
            <div className="space-y-1.5">
              <div className="text-sm text-emerald-100/90 font-medium">
                {isEn
                  ? `Continue learning · Lesson ${nextLessonNum}`
                  : `Tiếp tục học · Bài ${nextLessonNum}`}
              </div>
              <h2 className="text-2xl sm:text-[28px] font-bold leading-snug tracking-tight">
                <MathText text={nextTargetNode.title} />
              </h2>
              <div className="text-sm text-emerald-100/85">
                {nextTargetNode.estimated_minutes} {isEn ? 'min' : 'phút'}
                {(nextTargetNode.lesson_data.quiz?.length || 0) > 0 &&
                  ` · ${nextTargetNode.lesson_data.quiz.length} ${isEn ? 'questions' : 'câu hỏi'}`}
                {` · ${getTemplateLabel(nextTargetNode.template, language)}`}
              </div>
            </div>

            <div className="space-y-2 max-w-md">
              <div className="flex items-center justify-between text-xs sm:text-sm text-emerald-100/90 tabular-nums">
                <span>
                  {isEn
                    ? `Progress: ${completedInGrade}/${gradeNodes.length} lessons`
                    : `Tiến độ: ${completedInGrade}/${gradeNodes.length} bài`}
                </span>
                <span className="font-semibold text-white">{pctInGrade}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{ width: `${pctInGrade}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onSelectNode(nextTargetNode);
            }}
            className="min-h-[48px] px-7 rounded-lg bg-white hover:bg-emerald-50 text-[#114B36] text-sm font-bold transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-2 self-start lg:self-center"
          >
            <span>{isEn ? 'Start lesson' : 'Vào học'}</span>
            <ArrowRight size={16} />
          </button>
        </section>
      )}

      {/* 3. LESSON LIST (~70%) + SEARCH & TOOLS SIDEBAR (~30%) */}
      {loadingSubject ? (
        <div className="border-t border-b border-[var(--border-subtle)] py-10 text-center text-sm text-[var(--text-secondary)]">
          {isEn ? 'Loading curriculum...' : 'Đang tải lộ trình bài học...'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-10 lg:gap-12 items-start">
          {/* LEFT 70%: SIMPLE DIVIDED LESSON LIST */}
          <div className="min-w-0 space-y-6">
            {hasLockedLessons && (
              <p className="text-sm text-[var(--text-secondary)] pb-2 border-b border-[var(--border-subtle)]">
                {isEn
                  ? 'Complete each previous lesson to unlock the next lesson in this grade.'
                  : 'Hoàn thành bài trước để mở khóa bài tiếp theo trong lớp này.'}
              </p>
            )}

            {orderedGroups.length > 0 ? (
              <div className="space-y-10">
                {orderedGroups.map((group) => (
                  <section key={group.domain} className="space-y-3">
                    <h3 className="text-lg sm:text-xl font-bold text-[#114B36] dark:text-emerald-400">
                      {group.domain}
                    </h3>
                    <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                      {group.items.map((node) => {
                        const rec = mastery[node.id];
                        const completed = rec?.isCompleted || false;
                        const locked = isAdmin ? false : getNodeLockState(node, nodes, mastery).locked;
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
                            className={`w-full min-h-[58px] px-3 sm:px-4 py-4 flex items-center justify-between gap-4 text-left transition-colors ${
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
                              <div className="min-w-0">
                                <div
                                  className={`text-sm sm:text-[15px] leading-snug ${
                                    isCurrent
                                      ? 'font-bold text-[#114B36] dark:text-emerald-300'
                                      : 'font-medium text-[var(--text-primary)]'
                                  }`}
                                >
                                  <MathText text={node.title} />
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center gap-2.5">
                              {locked ? (
                                <Lock
                                  size={16}
                                  className="text-[var(--text-secondary)] transition-transform duration-200 ease-out"
                                  aria-label={isEn ? 'Locked' : 'Chưa mở'}
                                />
                              ) : isCurrent ? (
                                <span className="text-xs sm:text-sm font-semibold text-[#114B36] dark:text-emerald-400 inline-flex items-center gap-1 anim-fade-up">
                                  <span className="hidden sm:inline">{isEn ? 'Open' : 'Đang học'}</span>
                                  <ArrowRight size={15} />
                                </span>
                              ) : completed ? (
                                <CheckCircle2
                                  size={16}
                                  className="text-emerald-600 dark:text-emerald-400"
                                  aria-label={isEn ? 'Completed' : 'Hoàn thành'}
                                />
                              ) : (
                                <ArrowRight size={15} className="text-[var(--text-secondary)]" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-[var(--text-secondary)] border-t border-b border-[var(--border-subtle)]">
                {filteredNodes.length === 0
                  ? isEn
                    ? 'No matching lessons.'
                    : 'Không tìm thấy bài học phù hợp.'
                  : ''}
              </div>
            )}
          </div>

          {/* RIGHT 30%: SEARCH + EXISTING TOOLS + TOPIC SUMMARY + MINIMAL SVG */}
          <aside className="space-y-8 lg:sticky lg:top-24">
            {/* Search */}
            <div className="space-y-2">
              <label
                htmlFor="curriculum-lesson-search"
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
                  id="curriculum-lesson-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isEn ? 'Find lesson' : 'Tìm bài học'}
                  className="min-h-[44px] w-full pl-10 pr-3.5 text-sm rounded-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#114B36] focus:ring-2 focus:ring-[#114B36]/15 transition-colors"
                />
              </div>
            </div>

            {/* Tool: Ôn tập (shown only when handler exists) */}
            {onOpenReview && (
              <div className="pt-6 border-t border-[var(--border-subtle)] space-y-4">
                <div className="space-y-1.5">
                  <h4 className="text-base font-bold text-[var(--text-primary)]">
                    {isEn ? 'Review' : 'Ôn tập'}
                  </h4>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {dueCount > 0
                      ? isEn
                        ? `${dueCount} ${dueCount === 1 ? 'lesson is' : 'lessons are'} due for spaced-repetition review today.`
                        : `Có ${dueCount} bài cần ôn lại theo lịch nhắc lặp lại hôm nay.`
                      : isEn
                        ? 'Review completed lessons using the 4-box Leitner schedule to remember longer.'
                        : 'Nhắc lại kiến thức từ các bài đã học theo hộp Leitner 4 ngăn để nhớ lâu hơn.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenReview();
                  }}
                  className="min-h-[42px] px-5 rounded-lg border border-[#114B36] dark:border-emerald-400 text-[#114B36] dark:text-emerald-400 hover:bg-[#114B36] hover:text-white dark:hover:bg-emerald-400 dark:hover:text-[#091812] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isEn ? 'Review now' : 'Ôn ngay'}
                </button>
              </div>
            )}

            {/* Tool: Hình học 3D (Math only) */}
            {isMath && onOpenGeometry3D && (
              <div className="pt-6 border-t border-[var(--border-subtle)] space-y-4">
                <div className="space-y-1.5">
                  <h4 className="text-base font-bold text-[var(--text-primary)]">
                    {t('nav_geometry3d')}
                  </h4>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isEn
                      ? 'Rotate 3D solids, unfold 2D nets, and inspect geometry formulas directly.'
                      : 'Xoay trực tiếp hình trụ, nón, cầu, xem hình trải phẳng và tra cứu công thức.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenGeometry3D();
                  }}
                  className="min-h-[42px] px-5 rounded-lg bg-[#114B36] hover:bg-[#0D3B2A] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{isEn ? 'Explore 3D shapes' : 'Khám phá hình 3D'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            )}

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

            {/* Minimal subject-specific technical SVG motif (hidden for Math 6 per request) */}
            {!isMath6 && (
            <div className="pt-6 border-t border-[var(--border-subtle)]" aria-hidden="true">
              {isInformatics ? (
                <svg viewBox="0 0 260 156" className="w-full h-auto text-[#114B36] dark:text-emerald-400" fill="none">
                  {/* Start oval */}
                  <rect x="86" y="8" width="88" height="28" rx="14" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.5" />
                  <text x="130" y="26" textAnchor="middle" fill="currentColor" fillOpacity="0.85" fontSize="11" fontWeight="600">
                    {isEn ? 'Start' : 'Bắt đầu'}
                  </text>
                  <line x1="130" y1="36" x2="130" y2="52" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" />
                  <polygon points="126,50 134,50 130,56" fill="currentColor" fillOpacity="0.55" />
                  {/* Input parallelogram */}
                  <polygon points="74,56 198,56 186,86 62,86" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.5" />
                  <text x="130" y="75" textAnchor="middle" fill="currentColor" fillOpacity="0.85" fontSize="11" fontWeight="500">
                    {isEn ? 'Input' : 'Nhập dữ liệu'}
                  </text>
                  <line x1="130" y1="86" x2="130" y2="102" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" />
                  <polygon points="126,100 134,100 130,106" fill="currentColor" fillOpacity="0.55" />
                  {/* Process rectangle */}
                  <rect x="68" y="106" width="124" height="32" rx="4" stroke="currentColor" strokeOpacity="0.75" strokeWidth="1.5" />
                  <text x="130" y="126" textAnchor="middle" fill="currentColor" fillOpacity="0.85" fontSize="11" fontWeight="500">
                    {isEn ? 'Process → Output' : 'Xử lý → Kết quả'}
                  </text>
                </svg>
              ) : isMath ? (
                <svg viewBox="0 0 260 130" className="w-full h-auto text-[#114B36] dark:text-emerald-400" fill="none">
                  <line x1="20" y1="104" x2="240" y2="104" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
                  <line x1="130" y1="120" x2="130" y2="10" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" />
                  <line x1="75" y1="100" x2="75" y2="108" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
                  <line x1="185" y1="100" x2="185" y2="108" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
                  <path d="M44 18 Q130 190 216 18" stroke="currentColor" strokeOpacity="0.8" strokeWidth="2" />
                  <circle cx="88" cy="67" r="3" fill="currentColor" fillOpacity="0.65" />
                  <circle cx="130" cy="104" r="3.5" fill="currentColor" />
                  <circle cx="172" cy="67" r="3" fill="currentColor" fillOpacity="0.65" />
                  <line x1="88" y1="67" x2="88" y2="104" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1="172" y1="67" x2="172" y2="104" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
                  <text x="190" y="28" fill="currentColor" fillOpacity="0.7" fontSize="11" fontStyle="italic">
                    y = ax²
                  </text>
                </svg>
              ) : (
                <div className="font-mono text-xs sm:text-[13px] leading-7 tracking-[0.14em] text-[#114B36]/80 dark:text-emerald-400/80 select-none">
                  <div>01001001 01000011 00110011</div>
                  <div>01000111 01010011 00110110</div>
                  <div>01000100 01001001 01000111</div>
                </div>
              )}
            </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
