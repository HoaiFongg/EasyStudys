import React from 'react';
import {
  CurriculumNode,
  Grade,
  SubjectId,
  UserAccount,
  UserProgressState,
} from '../../packages/domain/types';
import {
  SUBJECT_CATALOG,
  clampGradeForSubject,
  defaultGradeForLevel,
  formatGradeOrLevelLabel,
  getSubjectMasteryStats,
} from '../../packages/domain/subjects';
import { SchoolLevel } from '../../packages/domain/curriculumFilter';
import { useI18n } from '../i18nContext';
import { sound } from '../../packages/game-core/audio';
import {
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  ChevronUp,
  Download,
  Globe,
  Laptop,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Zap,
} from 'lucide-react';

interface HomeHubProps {
  selectedSubject: SubjectId;
  progress: UserProgressState;
  currentAccount: UserAccount | null;
  savedAccountsCount: number;
  loadedNodesBySubject: Partial<Record<SubjectId, CurriculumNode[]>>;
  dueCountBySubject: Record<SubjectId, number>;
  onSelectSubject: (subjectId: SubjectId) => void;
  onSelectSubjectAndEnter: (subjectId: SubjectId, targetGrade?: Grade) => void;
  onOpenAuth: (tab?: 'register' | 'login' | 'accounts') => void;
  onOpenProfile: () => void;
  onOpenReview: () => void;
  onOpenAbout: () => void;
  onOpenAdmin?: () => void;
  onOpenGeometry3D?: () => void;
}

const LEVELS: SchoolLevel[] = ['elementary', 'middle', 'high'];

export const HomeHub: React.FC<HomeHubProps> = ({
  selectedSubject,
  progress,
  currentAccount,
  loadedNodesBySubject,
  onSelectSubject,
  onSelectSubjectAndEnter,
  onOpenAuth,
  onOpenProfile,
  onOpenReview,
  onOpenAbout,
  onOpenAdmin,
  onOpenGeometry3D,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
  const [swapDir, setSwapDir] = React.useState<'up' | 'down'>('down');
  const [leavingSubject, setLeavingSubject] = React.useState<SubjectId | null>(null);
  const shuffleTimerRef = React.useRef<number | null>(null);
  const activeSubjectIndex = Math.max(0, SUBJECT_CATALOG.findIndex((s) => s.id === selectedSubject));

  const cycleSubject = (delta: -1 | 1) => {
    setSwapDir(delta < 0 ? 'up' : 'down');
    setLeavingSubject(selectedSubject);
    if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    shuffleTimerRef.current = window.setTimeout(() => setLeavingSubject(null), 750);
    const nextIdx = (activeSubjectIndex + delta + SUBJECT_CATALOG.length) % SUBJECT_CATALOG.length;
    sound.playClick();
    onSelectSubject(SUBJECT_CATALOG[nextIdx].id);
  };

  const renderFeaturedCardBody = (subjId: SubjectId, isGhost = false) => {
    const meta = SUBJECT_CATALOG.find((s) => s.id === subjId) || SUBJECT_CATALOG[0];
    const idx = Math.max(0, SUBJECT_CATALOG.findIndex((s) => s.id === subjId));
    const grade = clampGradeForSubject(progress.selectedGrade, subjId);
    const stats = getSubjectMasteryStats(progress.mastery, subjId, loadedNodesBySubject[subjId]);
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-emerald-200/80">
            <span>{isEn ? 'ACTIVE SUBJECT' : 'ĐANG CHỌN'}</span>
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-emerald-100 tabular-nums">
              {idx + 1}/{SUBJECT_CATALOG.length}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={isGhost}
              onClick={() => cycleSubject(-1)}
              aria-label={isEn ? 'Previous subject' : 'Môn trước'}
              title={isEn ? 'Previous subject (Up arrow)' : 'Môn trước (Mũi tên lên)'}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 active:scale-90 text-white flex items-center justify-center transition-all duration-150 cursor-pointer"
            >
              <ChevronUp size={15} />
            </button>
            <button
              type="button"
              disabled={isGhost}
              onClick={() => cycleSubject(1)}
              aria-label={isEn ? 'Next subject' : 'Môn tiếp theo'}
              title={isEn ? 'Next subject (Down arrow)' : 'Môn tiếp theo (Mũi tên xuống)'}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 active:scale-90 text-white flex items-center justify-center transition-all duration-150 cursor-pointer"
            >
              <ChevronDown size={15} />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <div className="text-2xl font-bold font-mono tracking-tight">
              {subjId === 'math' ? 'a² + b² = c²' : subjId === 'intl-informatics' ? 'IC3 Certiport' : 'def solve(x):'}
            </div>
            <div className="text-base font-bold text-white">
              {isEn ? meta.nameEn : meta.name} · {formatGradeOrLevelLabel(grade, subjId, language)}
            </div>
            <div className="text-xs text-emerald-100/75">
              {subjId === 'intl-informatics'
                ? 'Certiport IC3 Spark & IC3 GS6'
                : 'Kết nối tri thức · Cánh Diều · Chân trời sáng tạo'}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-emerald-100/90">
              <span>{t('home_progress_label')}</span>
              <span className="font-mono tabular-nums font-semibold">
                {stats.completed}/{stats.total} {isEn ? 'lessons' : 'bài'} ({stats.masteryPct}%)
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-300 transition-all duration-300"
                style={{ width: `${stats.masteryPct}%` }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isGhost}
          onClick={() => {
            sound.playClick();
            onSelectSubjectAndEnter(subjId, grade);
          }}
          className="w-full py-3 px-4 rounded-xl bg-white hover:bg-emerald-50 text-[#114B36] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <span>
            {isEn ? 'Enter subject' : 'Vào học môn này'} · {formatGradeOrLevelLabel(grade, subjId, language)}
          </span>
          <ArrowRight size={15} />
        </button>
      </>
    );
  };
  const effectiveGrade = clampGradeForSubject(progress.selectedGrade, selectedSubject);

  const levelQuickLabel = (subjId: SubjectId, lvl: SchoolLevel): string => {
    if (subjId === 'intl-informatics') {
      if (lvl === 'elementary') return 'IC3 Spark (Lv 1–3)';
      return 'IC3 GS6 (Lv 1–3)';
    }
    if (lvl === 'elementary') {
      return subjId === 'math' ? (isEn ? 'Elementary (G1+)' : 'Tiểu học (Lớp 1+)') : isEn ? 'Elementary (G3+)' : 'Tiểu học (Lớp 3+)';
    }
    if (lvl === 'middle') return isEn ? 'Middle (G6+)' : 'THCS (Lớp 6+)';
    return isEn ? 'High (G10+)' : 'THPT (Lớp 10+)';
  };

  const features = [
    {
      title: isEn ? 'Interactive Lessons' : 'Bài học tương tác',
      desc: isEn ? 'Short guided stages' : 'Học từng chặng ngắn',
      Icon: BookOpen,
      onClick: () => onSelectSubjectAndEnter(selectedSubject, effectiveGrade),
    },
    {
      title: isEn ? 'Spaced Review' : 'Ôn tập',
      desc: isEn ? 'Reinforce what you learned' : 'Củng cố điều đã học',
      Icon: RefreshCw,
      onClick: onOpenReview,
    },
    {
      title: isEn ? '3D Geometry' : 'Hình học 3D',
      desc: isEn ? 'Inspect solid shapes' : 'Quan sát hình khối',
      Icon: Box,
      onClick: () => onOpenGeometry3D?.(),
    },
    {
      title: isEn ? 'XP & Streaks' : 'XP & chuỗi ngày',
      desc: isEn ? 'Keep daily momentum' : 'Giữ nhịp học mỗi ngày',
      Icon: Zap,
    },
    {
      title: isEn ? 'IC3 Certificate' : 'Chứng chỉ IC3',
      desc: isEn ? 'Certiport aligned' : 'Luyện chuẩn Certiport',
      Icon: Award,
      onClick: () => onSelectSubjectAndEnter('intl-informatics', 3),
    },
    {
      title: isEn ? 'Offline Ready' : 'Học offline',
      desc: isEn ? 'Works without internet' : 'Dùng được khi mất mạng',
      Icon: Download,
    },
  ];

  return (
    <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-10 pb-12 overflow-x-clip anim-fade-up">
      {/* HERO SPLIT */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-4">
        <div className="lg:col-span-7 space-y-5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {isEn ? 'K-12 LEARNING PLATFORM · GDPT 2018' : 'NỀN TẢNG HỌC TẬP · CHUẨN GDPT 2018'}
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#114B36] dark:text-emerald-400">
            EasyStudys
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
            {isEn
              ? 'Math Grades 1–12 and Informatics Grades 3–12 aligned with 3 national textbook series. Start right away or sign in to sync progress.'
              : 'Toán lớp 1–12 và Tin học lớp 3–12 theo 3 bộ sách giáo khoa. Học ngay hoặc đăng nhập để lưu tiến độ.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onSelectSubjectAndEnter(selectedSubject, effectiveGrade);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#114B36] hover:bg-[#0D3B2A] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>{isEn ? 'Start learning now' : 'Bắt đầu học ngay'}</span>
              <ArrowRight size={15} />
            </button>

            {currentAccount ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onOpenProfile();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <UserCheck size={15} />
                  <span>{currentAccount.fullName}</span>
                </button>
                {currentAccount.role === 'admin' && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenAdmin();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15 text-sm font-semibold text-amber-600 dark:text-amber-400 transition-colors cursor-pointer"
                  >
                    <ShieldCheck size={15} />
                    <span>{isEn ? 'Admin Console' : 'Quản trị Admin'}</span>
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenAuth('login');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span>{isEn ? 'Sign in to save progress' : 'Đăng nhập để lưu tiến độ'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-8 pt-4">
            <div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--text-primary)]">281</div>
              <div className="text-xs text-[var(--text-muted)]">{isEn ? 'lessons' : 'bài học'}</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--text-primary)]">12</div>
              <div className="text-xs text-[var(--text-muted)]">{isEn ? 'grade levels' : 'khối lớp'}</div>
            </div>
            <div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--text-primary)]">3</div>
              <div className="text-xs text-[var(--text-muted)]">{isEn ? 'textbook series' : 'bộ sách giáo khoa'}</div>
            </div>
          </div>
        </div>

        {/* Right Featured Active Subject Card Deck (Arc / Parabolic Shuffle) */}
        <div className="lg:col-span-5 pb-4">
          <div
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                cycleSubject(-1);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                cycleSubject(1);
              }
            }}
            aria-label={isEn ? 'Active subject selector (use Up and Down arrows to switch)' : 'Môn học đang chọn (dùng phím mũi tên lên xuống để đổi môn)'}
            className="relative focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-2xl"
          >
            {/* Stacked background deck cards */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl bg-[#092B1F] translate-y-4 scale-[0.94] z-[1] pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl bg-[#0D3B2A] translate-y-2 scale-[0.97] z-[10] pointer-events-none"
            />

            {/* Active front card */}
            <div
              key={selectedSubject}
              className={`relative z-[20] rounded-2xl bg-[#114B36] text-white p-6 sm:p-7 space-y-5 shadow-md ${
                leavingSubject ? 'anim-deck-rise' : ''
              }`}
            >
              {renderFeaturedCardBody(selectedSubject)}
            </div>

            {/* Outgoing card performing parabolic arc + z-index drop at 50% */}
            {leavingSubject && leavingSubject !== selectedSubject && (
              <div
                key={`leaving-${leavingSubject}`}
                aria-hidden="true"
                className={`absolute inset-0 rounded-2xl bg-[#114B36] text-white p-6 sm:p-7 space-y-5 shadow-lg pointer-events-none ${
                  swapDir === 'up' ? 'anim-shuffle-prev' : 'anim-shuffle-next'
                }`}
              >
                {renderFeaturedCardBody(leavingSubject, true)}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6-ITEM FEATURE STRIP */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {features.map((f) => (
          <button
            key={f.title}
            type="button"
            onClick={() => {
              if (f.onClick) {
                sound.playClick();
                f.onClick();
              }
            }}
            className={`et-surface rounded-xl p-4 text-left space-y-2.5 transition-colors ${
              f.onClick ? 'hover:border-[var(--border-strong)] cursor-pointer' : 'cursor-default'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] text-[#114B36] dark:text-emerald-400 flex items-center justify-center">
              <f.Icon size={16} />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--text-primary)]">{f.title}</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">{f.desc}</div>
            </div>
          </button>
        ))}
      </section>

      {/* SUBJECT SELECTION CARDS */}
      <section className="space-y-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {isEn ? 'SUBJECTS' : 'MÔN HỌC'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] mt-1">
            {t('home_guest_title')}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {SUBJECT_CATALOG.map((subj) => {
            const isMath = subj.id === 'math';
            const isIntl = subj.id === 'intl-informatics';
            const Icon = isMath ? Calculator : isIntl ? Globe : Laptop;
            const stats = getSubjectMasteryStats(progress.mastery, subj.id, loadedNodesBySubject[subj.id]);
            const targetGrade = clampGradeForSubject(progress.selectedGrade, subj.id);
            const isSelected = selectedSubject === subj.id;

            const levelButtons: SchoolLevel[] = isIntl ? ['elementary', 'middle'] : LEVELS;

            return (
              <div
                key={subj.id}
                className={`et-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors ${
                  isSelected ? 'border-[#114B36] dark:border-emerald-500 ring-1 ring-[#114B36]/20' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)] flex items-center justify-center shrink-0">
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                          {isEn ? subj.nameEn : subj.name}
                        </h3>
                        <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-[#114B36] dark:text-emerald-400">
                          {subj.badgeTag}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isEn ? subj.descriptionEn : subj.description}
                  </p>

                  {/* Progress Box */}
                  <div className="et-well rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)] font-medium">
                        {isEn ? 'Progress' : 'Tiến độ'}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[var(--text-primary)]">
                        {stats.completed}/{stats.total} {isEn ? 'lessons' : 'bài'}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#114B36] dark:bg-emerald-400 transition-all"
                        style={{ width: `${stats.masteryPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Level Quick Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {levelButtons.map((lvl) => {
                      const startGrade = defaultGradeForLevel(lvl, subj.id);
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            onSelectSubjectAndEnter(subj.id, startGrade);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          {levelQuickLabel(subj.id, lvl)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onSelectSubjectAndEnter(subj.id, targetGrade);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#114B36] hover:bg-[#0D3B2A] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {t('home_enter_subject')} · {formatGradeOrLevelLabel(targetGrade, subj.id, language)}
                    </span>
                    <ArrowRight size={14} />
                  </button>

                  {isMath && onOpenGeometry3D && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onOpenGeometry3D();
                      }}
                      className="w-full py-2 px-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Box size={14} />
                      <span>{t('nav_geometry3d')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* EXPANSION BAR */}
      <section className="et-well rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-[var(--text-primary)]">{t('home_upcoming_title')}</div>
          <div className="text-xs text-[var(--text-muted)] mt-0.5">{t('home_upcoming_desc')}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(isEn ? ['Physics', 'Chemistry', 'Literature', 'English'] : ['Vật lí', 'Hóa học', 'Ngữ văn', 'Tiếng Anh']).map(
            (name) => (
              <span
                key={name}
                className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)]"
              >
                {name}
              </span>
            )
          )}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenAbout();
            }}
            className="px-3.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {t('nav_about')}
          </button>
        </div>
      </section>
    </div>
  );
};
