import React from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { Link } from '../router/RouterContext';
import { sound } from '../../packages/game-core/audio';

interface LessonLayoutProps {
  backTo: string;
  backLabel?: string;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

/** Minimal distraction-free layout for individual lesson pages: compact top bar, no footer. */
export const LessonLayout: React.FC<LessonLayoutProps> = ({
  backTo,
  backLabel,
  title,
  subtitle,
  children,
}) => {
  const { t, language } = useI18n();
  const { effectiveTheme, toggleTheme } = useTheme();
  const isEn = language === 'en';
  const isLight = effectiveTheme === 'light';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 et-glass-header px-4 sm:px-6 lg:px-8 w-full">
        <div className="w-full h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={backTo}
              onClick={() => sound.playClick()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={14} />
              <span>{backLabel || (isEn ? 'Back to lessons' : 'Về danh sách bài')}</span>
            </Link>

            {title && (
              <div className="min-w-0 hidden sm:block">
                <div className="text-sm font-semibold truncate text-[var(--text-primary)]">
                  {title}
                </div>
                {subtitle && (
                  <div className="text-[11px] text-[var(--text-muted)] truncate">{subtitle}</div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              toggleTheme();
            }}
            aria-label={t('theme_toggle_title')}
            title={t('theme_toggle_title')}
            className="flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] w-8 h-8 rounded-lg cursor-pointer transition-colors shrink-0"
          >
            {isLight ? (
              <Moon size={14} className="text-[var(--text-secondary)]" />
            ) : (
              <Sun size={14} className="text-amber-400" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
    </div>
  );
};
