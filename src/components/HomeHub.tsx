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
import { getGradesForLevel, SchoolLevel } from '../../packages/domain/curriculumFilter';
import { getRankTitle } from '../../packages/domain/account';
import { useI18n } from '../i18nContext';
import { Button } from './ui';
import { PixelMascot } from './PixelMascot';
import { PixelFlameIcon, PixelInfoIcon, PixelStarIcon, PixelXpIcon } from './PixelIcons';
import { MathText } from './MathText';
import { sound } from '../../packages/game-core/audio';
import {
  ArrowRight,
  BookOpen,
  Box,
  Calculator,
  CheckCircle2,
  Globe,
  GraduationCap,
  Laptop,
  Layers,
  LogIn,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';

interface HomeHubProps {
  selectedSubject: SubjectId;
  progress: UserProgressState;
  currentAccount: UserAccount | null;
  savedAccountsCount: number;
  loadedNodesBySubject: Partial<Record<SubjectId, CurriculumNode[]>>;
  dueCountBySubject: Record<SubjectId, number>;
  onSelectSubjectAndEnter: (subjectId: SubjectId, targetGrade?: Grade) => void;
  onOpenAuth: (tab?: 'register' | 'login' | 'accounts') => void;
  onOpenProfile: () => void;
  onOpenReview: () => void;
  onOpenAbout: () => void;
  onOpenGeometry3D?: () => void;
}

const LEVELS: SchoolLevel[] = ['elementary', 'middle', 'high'];

export const HomeHub: React.FC<HomeHubProps> = ({
  selectedSubject,
  progress,
  currentAccount,
  savedAccountsCount,
  loadedNodesBySubject,
  dueCountBySubject,
  onSelectSubjectAndEnter,
  onOpenAuth,
  onOpenProfile,
  onOpenReview,
  onOpenAbout,
  onOpenGeometry3D,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
  const totalDue = (dueCountBySubject.informatics || 0) + (dueCountBySubject.math || 0);
  const effectiveGrade = clampGradeForSubject(progress.selectedGrade, selectedSubject);
  const rankTitle = getRankTitle(progress.xp, effectiveGrade, selectedSubject, language);

  const levelLabel = (lvl: SchoolLevel): string => {
    if (lvl === 'elementary') return t('level_elementary');
    if (lvl === 'middle') return t('level_middle');
    return t('level_high');
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto flex flex-col gap-6 pb-8 anim-fade-up">
      {/* Top Personalized Welcome + Account Entry Hero */}
      <section className="et-surface rounded-2xl p-5 sm:p-8 relative overflow-hidden">
        <div
          className="absolute -top-24 -right-16 w-72 h-72 rounded-full pointer-events-none opacity-25 blur-3xl"
          style={{
            backgroundColor:
              selectedSubject === 'math'
                ? '#6366f1'
                : selectedSubject === 'intl-informatics'
                  ? '#0ea5e9'
                  : '#10b981',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 space-y-3">
            {currentAccount ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="et-well p-1.5 rounded-xl border border-[var(--border-subtle)] shrink-0">
                    <PixelMascot mascotId={currentAccount.avatarId} size={44} animated={true} />
                  </div>
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--accent)]">
                      <UserCheck size={13} />
                      <span>{rankTitle}</span>
                    </div>
                    <h1 className="text-xl sm:text-3xl font-bold tracking-tight">
                      {t('home_welcome_back')}, {currentAccount.fullName}
                    </h1>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                  {t('home_logged_hint')}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg et-well text-xs font-medium">
                    <GraduationCap size={13} className="text-[var(--accent)]" />
                    {t('grade_prefix')} {currentAccount.grade}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg et-well text-xs font-mono font-semibold text-amber-500">
                    <PixelXpIcon size={13} /> {progress.xp} {t('xp_label')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg et-well text-xs font-mono font-semibold text-orange-500">
                    <PixelFlameIcon size={13} /> {progress.streakDays} {t('streak_days')}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full et-well text-[11px] font-mono font-medium text-[var(--text-secondary)]">
                  <Sparkles size={13} className="text-[var(--accent)]" />
                  <span>{t('home_badge')}</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">{t('home_guest_title')}</h1>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                  {t('home_guest_subtitle')}
                </p>
              </>
            )}
          </div>

          {/* Account Action Card */}
          <div className="et-well rounded-2xl p-4 sm:p-5 w-full lg:w-[360px] shrink-0 space-y-3 border border-[var(--border-subtle)]">
            {currentAccount ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    @{currentAccount.username}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    {currentAccount.schoolName || 'EasyStudys Learner'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="primary" size="sm" onClick={onOpenProfile}>
                    <UserCheck size={14} /> {isEn ? 'Profile' : 'Hồ sơ'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onOpenAuth('accounts')}>
                    <Users size={14} /> {isEn ? 'Switch User' : 'Đổi tài khoản'}
                  </Button>
                </div>
                <Button variant="ghost" size="sm" className="w-full justify-between" onClick={onOpenReview}>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen size={14} className="text-sky-500" />
                    <span>{t('review_box_title')}</span>
                  </span>
                  {totalDue > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-full bg-rose-500 text-white">
                      {totalDue}
                    </span>
                  )}
                </Button>
              </>
            ) : (
              <>
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {isEn ? 'Sync Progress Across Sessions' : 'Lưu tiến độ học tập cá nhân'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="primary" size="sm" onClick={() => onOpenAuth('login')}>
                    <LogIn size={14} /> {t('home_login_btn')}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onOpenAuth('register')}>
                    <UserPlus size={14} /> {t('home_register_btn')}
                  </Button>
                </div>
                {savedAccountsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenAuth('accounts');
                    }}
                    className="w-full py-1.5 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={13} className="text-[var(--accent)]" />
                      {t('home_switch_saved')}
                    </span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{savedAccountsCount}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Main Subject Selection Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {SUBJECT_CATALOG.map((subj) => {
          const isMath = subj.id === 'math';
          const isIntl = subj.id === 'intl-informatics';
          const Icon = isMath ? Calculator : isIntl ? Globe : Laptop;
          const stats = getSubjectMasteryStats(progress.mastery, subj.id, loadedNodesBySubject[subj.id]);
          const targetGrade = clampGradeForSubject(progress.selectedGrade, subj.id);
          const dueCount = dueCountBySubject[subj.id] || 0;
          const isSelected = selectedSubject === subj.id;
          const highlights = isEn ? subj.highlightsEn : subj.highlights;

          return (
            <div
              key={subj.id}
              className="et-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 relative overflow-hidden et-card-hover"
              style={{
                borderColor: isSelected ? `${subj.accentHex}66` : undefined,
              }}
            >
              {/* Top Accent Strip */}
              <div
                className="absolute inset-x-0 top-0 h-1"
                style={{ backgroundColor: subj.accentHex }}
              />

              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center border shrink-0"
                      style={{
                        backgroundColor: `${subj.accentHex}1A`,
                        borderColor: `${subj.accentHex}4D`,
                        color: subj.accentHex,
                      }}
                    >
                      <Icon size={24} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                          {isEn ? subj.nameEn : subj.name}
                        </h2>
                        <span
                          className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border"
                          style={{
                            backgroundColor: `${subj.accentHex}14`,
                            borderColor: `${subj.accentHex}40`,
                            color: subj.accentHex,
                          }}
                        >
                          {subj.badgeTag}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {isIntl
                          ? 'Certiport IC3 Spark & IC3 GS6'
                          : isEn
                            ? 'KNTT · Kite · Creative Horizons'
                            : 'Kết nối tri thức · Cánh Diều · Chân trời sáng tạo'}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                      style={{
                        backgroundColor: `${subj.accentHex}1A`,
                        color: subj.accentHex,
                      }}
                    >
                      <CheckCircle2 size={12} />
                      <span>{isEn ? 'Active' : 'Đang chọn'}</span>
                    </span>
                  )}
                </div>

                {/* Description + Preview Pill */}
                <div className="space-y-2.5">
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isEn ? subj.descriptionEn : subj.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {highlights.map((chip) => (
                      <span
                        key={chip}
                        className="px-2.5 py-1 rounded-lg et-well text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        {chip}
                      </span>
                    ))}
                    <span className="px-2.5 py-1 rounded-lg et-well text-[11px] font-mono text-[var(--text-muted)]">
                      {isMath ? <MathText text="$a^2+b^2=c^2$" /> : isIntl ? 'IC3 Spark · GS6' : 'def solve(x):'}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="et-well rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-[var(--text-secondary)]">{t('home_progress_label')}</span>
                    <div className="flex items-center gap-3 font-mono text-xs">
                      <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                        <PixelStarIcon size={12} filled={true} /> {stats.totalStars}
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {stats.completed}/{stats.total} {t('lessons_suffix')} ({stats.masteryPct}%)
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(stats.completed > 0 ? 4 : 0, stats.masteryPct)}%`,
                        backgroundColor: subj.accentHex,
                      }}
                    />
                  </div>
                  {dueCount > 0 && (
                    <div className="text-[11px] text-rose-500 font-medium">
                      {dueCount} {isEn ? 'cards due for Leitner review' : 'thẻ đến hạn ôn tập Leitner'}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Level Jump + Enter CTA */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[var(--text-muted)] mr-1">{t('home_quick_level_label')}</span>
                  {LEVELS.filter((lvl) => getGradesForLevel(lvl, subj.availableGrades).length > 0).map((lvl) => {
                    const gradeInLvl = defaultGradeForLevel(lvl, subj.id);
                    const lvlDisplay = isIntl
                      ? lvl === 'elementary'
                        ? 'IC3 Spark (Lv 1–3)'
                        : 'IC3 GS6 (Lv 1–3)'
                      : `${levelLabel(lvl)} (${t('grade_prefix')} ${gradeInLvl}+)`;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onSelectSubjectAndEnter(subj.id, gradeInLvl);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                      >
                        {lvlDisplay}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onSelectSubjectAndEnter(subj.id, targetGrade);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
                    style={{ backgroundColor: subj.accentHex }}
                  >
                    <span>
                      {stats.completed > 0 ? t('home_continue_subject') : t('home_enter_subject')} ·{' '}
                      {formatGradeOrLevelLabel(targetGrade, subj.id, language)}
                    </span>
                    <ArrowRight size={16} />
                  </button>
                  {isMath && onOpenGeometry3D && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        onOpenGeometry3D();
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      <Box size={15} />
                      <span>{isEn ? '3D Geometry Lab' : 'Xưởng Hình học 3D'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Bottom Roadmap & Platform Overview Strip */}
      <section className="et-well rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-[var(--border-subtle)]">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
            <Layers size={16} className="text-[var(--accent)]" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">{t('home_upcoming_title')}</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{t('home_upcoming_desc')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(isEn ? ['Physics', 'Chemistry', 'Literature', 'English'] : ['Vật lí', 'Hóa học', 'Ngữ văn', 'Tiếng Anh']).map(
            (name) => (
              <span
                key={name}
                className="px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)]"
              >
                {name}
              </span>
            )
          )}
          <Button variant="ghost" size="sm" onClick={onOpenAbout}>
            <PixelInfoIcon size={13} /> {t('nav_about')}
          </Button>
        </div>
      </section>
    </div>
  );
};
