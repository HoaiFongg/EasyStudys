import React, { useMemo, useState } from 'react';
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
import { ArrowRight, Box, CheckCircle2, Lock, RotateCcw, Search } from 'lucide-react';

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
  onOpenTextbookSettings,
  onOpenGeometry3D,
  onOpenReview,
  dueCount = 0,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [localBook, setLocalBook] = useState<TextbookFilterId>(selectedBook);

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

  return (
    <div className="w-full flex flex-col gap-6 pb-12 anim-fade-up">
      {isMath ? (
        <>
          {/* MATH HEADER + PROGRESS */}
          <section className="et-surface rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {gradeTitleSuffix}
                </h1>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] text-xs font-mono font-semibold text-[var(--text-secondary)]">
                  {completedInGrade}/{gradeNodes.length} {isEn ? 'lessons' : 'bài'} · {threeStarsInGrade} ★
                </span>
              </div>

              <div className="w-full max-w-md h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#114B36] dark:bg-emerald-400 transition-all"
                  style={{ width: `${pctInGrade}%` }}
                />
              </div>
            </div>

            {nextTargetNode && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectNode(nextTargetNode);
                }}
                className="px-5 py-3 rounded-xl bg-[#114B36] hover:bg-[#0D3B2A] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <span>
                  {isEn ? `Start Lesson ${nextLessonNum}` : `Học Bài ${nextLessonNum} ngay`}
                </span>
                <ArrowRight size={15} />
              </button>
            )}
          </section>

          {/* MATH FEATURES / TOOLS */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {onOpenGeometry3D && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenGeometry3D();
                }}
                className="et-surface et-card-hover rounded-2xl p-5 text-left flex items-center justify-between gap-4 cursor-pointer border-[#114B36]/25 hover:border-[#114B36]"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#114B36] text-white flex items-center justify-center shrink-0">
                    <Box size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold text-[var(--text-primary)]">
                      {t('nav_geometry3d')}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {isEn
                        ? 'Interactive 3D solids, 2D net folding & formulas'
                        : 'Mô hình khối 3D, trải phẳng 2D & công thức tính'}
                    </div>
                  </div>
                </div>
                <ArrowRight size={18} className="text-[var(--text-muted)] shrink-0" />
              </button>
            )}

            {onOpenReview && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenReview();
                }}
                className="et-surface et-card-hover rounded-2xl p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[var(--bg-subtle)] text-[#114B36] dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <RotateCcw size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-[var(--text-primary)]">
                        {isEn ? 'Formula & Lesson Review' : 'Ôn tập công thức & kiến thức'}
                      </span>
                      {dueCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold">
                          {dueCount}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {isEn
                        ? 'Spaced repetition review across completed lessons'
                        : 'Ôn tập ngắt quãng các bài đã học theo 4 hộp Leitner'}
                    </div>
                  </div>
                </div>
                <ArrowRight size={18} className="text-[var(--text-muted)] shrink-0" />
              </button>
            )}
          </section>
        </>
      ) : (
        /* TOP HERO SPLIT (other subjects) */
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
      )}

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
    </div>
  );
};
