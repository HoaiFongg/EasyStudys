import React from 'react';
import { SubjectId, UserAccount, UserProgressState } from '../../packages/domain/types';
import { AccountManager } from '../../packages/domain/account';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { PixelLogo } from './PixelLogo';
import { PixelMascot } from './PixelMascot';
import { PixelXpIcon, PixelFlameIcon, PixelMapIcon, PixelInfoIcon } from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import { BookOpen, Box, UserPlus, Settings, Sun, Moon, Home, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  progress: UserProgressState;
  dueCount: number;
  selectedSubject: SubjectId;
  onSelectSubject: (subjectId: SubjectId) => void;
  currentAccount: UserAccount | null;
  currentView: 'home' | 'curriculum' | 'geometry3d' | 'about' | 'admin';
  onNavigate: (view: 'home' | 'curriculum' | 'geometry3d' | 'about' | 'admin') => void;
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

  return (
    <header className="sticky top-0 z-30 et-glass-header px-4 sm:px-6 lg:px-8 py-2.5 w-full">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          <PixelLogo size="md" onClick={() => onNavigate('home')} />

          <nav className="flex items-center p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
            {([
              { id: 'home' as const, label: t('nav_home'), icon: <Home size={14} /> },
              { id: 'curriculum' as const, label: t('nav_curriculum'), icon: <PixelMapIcon size={14} /> },
              { id: 'geometry3d' as const, label: t('nav_geometry3d'), icon: <Box size={14} className="text-indigo-500" /> },
              { id: 'about' as const, label: t('nav_about'), icon: <PixelInfoIcon size={14} /> },
              ...(AccountManager.isAdmin(currentAccount)
                ? [{ id: 'admin' as const, label: 'Admin', icon: <ShieldCheck size={14} className="text-amber-500" /> }]
                : []),
            ]).map((tab) => {
              const active = currentView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    sound.playClick();
                    onNavigate(tab.id);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              sound.playClick();
              onOpenReview();
            }}
            className="flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors"
            title={t('review_box_title')}
          >
            <BookOpen size={14} className="text-sky-500" />
            <span>{t('review_button')}</span>
            {dueCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold tabular-nums">
                {dueCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs rounded-lg select-none">
            <PixelXpIcon size={14} />
            <span className="font-mono tabular-nums font-semibold text-amber-500">{progress.xp}</span>
            <span className="text-[10px] text-[var(--text-muted)]">{t('xp_label')}</span>
          </div>

          <div className="flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs rounded-lg select-none">
            <PixelFlameIcon size={14} className="anim-flame" />
            <span className="font-mono tabular-nums font-semibold text-orange-500">{progress.streakDays}</span>
            <span className="text-[10px] text-[var(--text-muted)]">{t('streak_days')}</span>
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
              <PixelMascot mascotId={currentAccount.avatarId} size={22} animated={false} />
              <div className="flex flex-col text-left leading-tight">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-xs max-w-[100px] truncate">{currentAccount.fullName}</span>
                  {AccountManager.isAdmin(currentAccount) && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      <ShieldCheck size={9} /> ADMIN
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {AccountManager.isAdmin(currentAccount)
                    ? (language === 'en' ? 'Full Access' : 'Toàn quyền hệ thống')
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
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-sm transition-colors cursor-pointer"
            >
              <UserPlus size={14} />
              <span className="hidden sm:inline">{t('account_button')}</span>
              <span className="sm:hidden">{t('account_button_short')}</span>
            </button>
          )}

          <button
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className="flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] px-2.5 py-1.5 text-xs rounded-lg cursor-pointer transition-colors"
            title={t('settings_title')}
          >
            <Settings size={14} className="text-[var(--text-muted)]" />
            <span className="hidden md:inline font-medium">{t('settings_button')}</span>
            <span className="text-[10px] px-1.5 py-0.5 font-mono rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              {language.toUpperCase()}
            </span>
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
            {isLight ? <Moon size={14} className="text-slate-700" /> : <Sun size={14} className="text-amber-400" />}
          </button>
        </div>
      </div>
    </header>
  );
};
