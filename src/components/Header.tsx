import React from 'react';
import { UserAccount } from '../../packages/domain/types';
import { AccountManager } from '../../packages/domain/account';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { Link, useRouter } from '../router/RouterContext';
import { NavKey } from '../router/routes';
import { PixelLogo } from './PixelLogo';
import { UserAvatar } from './ui';
import { sound } from '../../packages/game-core/audio';
import { BookOpen, LogIn, Moon, Settings, ShieldCheck, Sun, UserPlus } from 'lucide-react';

interface HeaderProps {
  dueCount: number;
  currentAccount: UserAccount | null;
  activeNav: NavKey;
}

export const Header: React.FC<HeaderProps> = ({
  dueCount,
  currentAccount,
  activeNav,
}) => {
  const { t, language } = useI18n();
  const { effectiveTheme, toggleTheme } = useTheme();
  const { navigate, route } = useRouter();
  const isLight = effectiveTheme === 'light';
  const isAdmin = AccountManager.isAdmin(currentAccount);

  const navItems: Array<{ id: Exclude<NavKey, null | 'progress'>; to: string; label: string }> = [
    { id: 'home', to: '/', label: t('nav_home') },
    { id: 'courses', to: '/khoa-hoc', label: language === 'en' ? 'Subjects' : 'Môn học' },
    { id: 'classroom', to: '/lop-hoc', label: language === 'en' ? 'Classroom' : 'Lớp học' },
    { id: 'about', to: '/gioi-thieu', label: language === 'en' ? 'About' : 'Giới thiệu' },
    ...(isAdmin ? [{ id: 'admin' as const, to: '/admin', label: 'Admin' }] : []),
  ];

  const isAuthActive = route.name === 'auth';
  const isProgressActive = route.name === 'progress';
  const isSettingsActive = route.name === 'settings';

  return (
    <header className="sticky top-0 z-30 et-glass-header px-4 sm:px-6 lg:px-8 w-full">
      <div className="w-full flex items-center justify-between gap-4 h-16">
        <div className="flex items-center gap-6 lg:gap-8 min-w-0">
          <PixelLogo size="md" onClick={() => navigate('/')} />

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((tab) => {
              const active = activeNav === tab.id;
              return (
                <Link
                  key={tab.id}
                  to={tab.to}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => sound.playClick()}
                  className={`relative px-3.5 py-2 text-[13px] rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-[var(--text-primary)] font-semibold bg-[var(--bg-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/60 font-medium'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {tab.id === 'admin' && <ShieldCheck size={14} className="text-amber-500" />}
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {currentAccount && (
            <Link
              to="/tien-do"
              aria-current={isProgressActive ? 'page' : undefined}
              onClick={() => sound.playClick()}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                isProgressActive
                  ? 'text-[var(--text-primary)] font-semibold bg-[var(--bg-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
              title={t('review_box_title')}
            >
              <BookOpen size={14} />
              <span>{t('review_button')}</span>
              {dueCount > 0 && (
                <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-mono font-semibold tabular-nums">
                  {dueCount}
                </span>
              )}
            </Link>
          )}

          {currentAccount ? (
            <Link
              to="/ho-so"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] px-2.5 py-1.5 text-xs rounded-xl cursor-pointer transition-colors"
              title={currentAccount.fullName}
            >
              <div className="relative shrink-0">
                <UserAvatar name={currentAccount.fullName} size={26} />
                <span
                  title={language === 'en' ? 'Active now' : 'Đang hoạt động'}
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-surface)] bg-emerald-500"
                />
              </div>
              <div className="hidden sm:flex flex-col text-left leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-xs max-w-[120px] truncate">{currentAccount.fullName}</span>
                  {isAdmin && (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 border border-amber-500/30">
                      ADMIN
                    </span>
                  )}
                  {!isAdmin && currentAccount.role === 'teacher' && (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                      {language === 'en' ? 'TEACHER' : 'GIÁO VIÊN'}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/dang-nhap"
                onClick={() => sound.playClick()}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  isAuthActive
                    ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                }`}
              >
                <LogIn size={14} />
                <span>{language === 'en' ? 'Log In' : 'Đăng nhập'}</span>
              </Link>
              <Link
                to="/dang-ky"
                onClick={() => sound.playClick()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#114B36] hover:bg-[#0D3B2A] text-white transition-colors cursor-pointer"
              >
                <UserPlus size={14} />
                <span>{language === 'en' ? 'Sign Up' : 'Đăng ký'}</span>
              </Link>
            </div>
          )}

          <Link
            to="/cai-dat"
            onClick={() => sound.playClick()}
            aria-label={t('settings_title')}
            title={t('settings_title')}
            className={`flex items-center justify-center border bg-[var(--bg-surface)] w-8 h-8 rounded-lg cursor-pointer transition-colors ${
              isSettingsActive
                ? 'border-[var(--accent)]'
                : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Settings size={14} className="text-[var(--text-secondary)]" />
          </Link>

          <button
            type="button"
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

      {/* Mobile Navigation */}
      <nav className="md:hidden flex items-center gap-1 overflow-x-auto pb-2 pt-1 border-t border-[var(--border-subtle)]">
        {navItems.map((tab) => {
          const active = activeNav === tab.id;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              onClick={() => sound.playClick()}
              className={`px-3 py-1.5 text-xs rounded-lg whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-white font-semibold'
                  : 'text-[var(--text-secondary)] font-medium'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
};
