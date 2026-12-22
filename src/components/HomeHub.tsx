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
  Calculator,
  Globe,
  Info,
  Laptop,
  LogIn,
  ShieldCheck,
  UserCheck,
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
}

const LEVELS: SchoolLevel[] = ['elementary', 'middle', 'high'];

export const HomeHub: React.FC<HomeHubProps> = ({
  selectedSubject,
  progress,
  currentAccount,
  loadedNodesBySubject,
  onSelectSubjectAndEnter,
  onOpenAuth,
  onOpenProfile,
  onOpenAbout,
  onOpenAdmin,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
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

  return (
    <div className="w-full flex flex-col gap-10 pb-12 overflow-x-clip anim-fade-up">
      {/* HERO */}
      <section className="pt-6 pb-2">
        <div className="space-y-5 max-w-3xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {isEn ? 'ONLINE LEARNING PLATFORM' : 'NỀN TẢNG HỌC TẬP TRỰC TUYẾN'}
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#114B36] dark:text-emerald-400">
            EasyStudys
          </h1>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            {isEn
              ? 'Study Mathematics, Informatics, and International Informatics (IC3) online with interactive lessons and virtual classrooms.'
              : 'Học trực tuyến Toán học, Tin học và Tin học Quốc tế IC3 qua bài giảng tương tác và lớp học trực tuyến.'}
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

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenAbout();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Info size={15} />
              <span>{isEn ? 'About' : 'Giới thiệu'}</span>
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
                <LogIn size={15} />
                <span>{isEn ? 'Sign In' : 'Đăng nhập'}</span>
              </button>
            )}
          </div>
        </div>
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
            const stats = currentAccount
              ? getSubjectMasteryStats(progress.mastery, subj.id, loadedNodesBySubject[subj.id])
              : null;
            const targetGrade = clampGradeForSubject(progress.selectedGrade, subj.id);
            const isSelected = selectedSubject === subj.id;

            const levelButtons: SchoolLevel[] = isIntl ? ['elementary', 'middle'] : LEVELS;

            return (
              <div
                key={subj.id}
                className={`et-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors ${isSelected ? 'border-[#114B36] dark:border-emerald-500 ring-1 ring-[#114B36]/20' : ''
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

                  {/* Progress Box (only shown when logged in) */}
                  {currentAccount && stats && (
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
                  )}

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
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
