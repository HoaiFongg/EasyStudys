import React from 'react';
import { SubjectId, UserAccount, UserProgressState } from '../../packages/domain/types';
import { AccountManager } from '../../packages/domain/account';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { PixelLogo } from './PixelLogo';
import { PixelMascot } from './PixelMascot';
import { sound } from '../../packages/game-core/audio';
import { BookOpen, Flame, Moon, Settings, ShieldCheck, Sun, UserPlus, Zap } from 'lucide-react';

interface HeaderProps {
  progress: UserProgressState;
  dueCount: number;
  selectedSubject: SubjectId;
  onSelectSubject: (subjectId: SubjectId) => void;
  currentAccount: UserAccount | null;
  currentView: 'home' | 'curriculum' | 'geometry3d' | 'classroom' | 'about' | 'admin';
  onNavigate: (view: 'home' | 'curriculum' | 'geometry3d' | 'classroom' | 'about' | 'admin') => void;
  onOpenReview: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  progress,
  dueCount,
  currentAccount,
  currentView,
  onNavigate,
  onOpenReview,
  onOpenAuth,
  onOpenProfile,
  onOpenSettings,
}) => {
  const { t, language } = useI18n();
  const { effectiveTheme, toggleTheme } = useTheme();
  const isLight = effectiveTheme === 'light';
  const isAdmin = AccountManager.isAdmin(currentAccount);

  const navItems = [
    { id: 'home' as const, label: t('nav_home') },
    { id: 'curriculum' as const, label: t('nav_curriculum') },
    { id: 'classroom' as const, label: language === 'en' ? 'Classroom' : 'Lớp học' },
    { id: 'geometry3d' as const, label: t('nav_geometry3d') },
    { id: 'about' as const, label: language === 'en' ? 'About' : 'Giới thiệu' },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin' }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 et-glass-header px-4 sm:px-6 lg:px-8 w-full">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 py-2.5">
        <div className="flex items-center gap-6 flex-wrap">
          <PixelLogo size="md" onClick={() => onNavigate('home')} />

          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map((tab) => {
              const active = currentView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    sound.playClick();
                    onNavigate(tab.id);
                  }}
                  className={`relative px-3 py-2 text-xs sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {tab.id === 'admin' && <ShieldCheck size={13} className="text-amber-500" />}
                    {tab.label}
                  </span>
                  {active && (
                    <span className="absolute inset-x-2 -bottom-[11px] h-[2px] bg-[var(--accent)] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={() => {
              sound.playClick();
              onOpenReview();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg cursor-pointer transition-colors"
            title={t('review_box_title')}
          >
            <BookOpen size={14} />
            <span>{t('review_button')}</span>
            {dueCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold tabular-nums">
                {dueCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--text-secondary)] select-none">
            <Zap size={13} className="text-[var(--text-muted)]" />
            <span className="font-semibold text-[var(--text-primary)]">{progress.xp}</span>
            <span>{t('xp_label')}</span>
          </div>

          <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--text-secondary)] select-none">
            <Flame size={13} className="text-[var(--text-muted)]" />
            <span className="font-semibold text-[var(--text-primary)]">{progress.streakDays}</span>
            <span>{t('streak_days')}</span>
          </div>

          {currentAccount ? (
            <button
              onClick={() => {
                sound.playClick();
                onOpenProfile();
              }}
              className="flex items-center gap-2 border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] px-2.5 py-1 text-xs rounded-lg cursor-pointer transition-colors"
              title={currentAccount.fullName}
            >
              <div className="relative shrink-0">
                <PixelMascot mascotId={currentAccount.avatarId} size={22} animated={false} />
                <span
                  title={language === 'en' ? 'Active now' : 'Đang hoạt động'}
                  className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-[var(--bg-surface)] bg-emerald-500"
                />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-xs max-w-[110px] truncate">{currentAccount.fullName}</span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 border border-amber-500/30">
                      ADMIN
                    </span>
                  )}
                  {!isAdmin && currentAccount.role === 'teacher' && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                      {language === 'en' ? 'TEACHER' : 'GIÁO VIÊN'}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {isAdmin
                    ? language === 'en'
                      ? 'Full Access'
                      : 'Toàn quyền hệ thống'
                    : currentAccount.role === 'teacher'
                      ? language === 'en'
                        ? 'Teacher'
                        : 'Tài khoản giáo viên'
                      : `${t('grade_prefix')} ${currentAccount.grade}`}
                </span>
              </div>
            </button>
          ) : (
            <button
              onClick={() => {
                sound.playClick();
                onOpenAuth();
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#114B36] hover:bg-[#0D3B2A] text-white transition-colors cursor-pointer"
            >
              <UserPlus size={14} className="sm:hidden" />
              <span className="hidden sm:inline">{t('account_button')}</span>
              <span className="sm:hidden">{t('account_button_short')}</span>
            </button>
          )}

          <button
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            aria-label={t('settings_title')}
            title={t('settings_title')}
            className="flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] w-8 h-8 rounded-lg cursor-pointer transition-colors"
          >
            <Settings size={14} className="text-[var(--text-secondary)]" />
          </button>

          <button
            onClick={() => {
              sound.playClick();
              toggleTheme();
            }}
            aria-label={t('theme_toggle_title')}
            title={t('theme_toggle_title')}
            className="flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] w-8 h-8 rounded-lg cursor-pointer transition-colors"
          >
            {isLight ? <Moon size={14} className="text-[var(--text-secondary)]" /> : <Sun size={14} className="text-amber-400" />}
          </button>
        </div>
      </div>
    </header>
  );
};
