import React from 'react';
import { Grade, UserAccount, UserProgressState } from '../../packages/domain/types';
import { useI18n } from '../i18nContext';
import { useTheme } from '../ThemeContext';
import { PixelLogo } from './PixelLogo';
import { PixelMascot } from './PixelMascot';
import { PixelXpIcon, PixelFlameIcon, PixelMapIcon, PixelInfoIcon } from './PixelIcons';
import { sound } from '../../packages/game-core/audio';
import { BookOpen, UserPlus, Settings, Sun, Moon } from 'lucide-react';

interface HeaderProps {
  progress: UserProgressState;
  dueCount: number;
  currentAccount: UserAccount | null;
  currentView?: 'curriculum' | 'about';
  onNavigate?: (view: 'curriculum' | 'about') => void;
  onGradeChange?: (grade: Grade) => void;
  onOpenReview: () => void;
  onOpenTeacher?: () => void;
  onOpenSync?: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  progress,
  dueCount,
  currentAccount,
  currentView = 'curriculum',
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
    <header className={`sticky top-0 z-30 border-b px-4 sm:px-6 lg:px-8 py-2 w-full transition-colors ${
      isLight
        ? 'bg-white border-[#e2e8f0] text-[#171717]'
        : 'bg-[#141415] border-[rgba(255,255,255,0.08)] text-[#ededed]'
    }`}>
      <div className="w-full flex flex-wrap items-center justify-between gap-3 min-h-[40px]">
        {/* Logo & Navigation Tabs */}
        <div className="flex items-center gap-4 flex-wrap">
          <div
            className="cursor-pointer transition-opacity hover:opacity-85"
            onClick={() => {
              if (onNavigate) {
                sound.playClick();
                onNavigate('curriculum');
              }
            }}
            title="EasyTin"
          >
            <PixelLogo size="md" />
          </div>

          {/* Navigation Tabs */}
          {onNavigate && (
            <nav className={`flex items-center p-0.5 border rounded ${
              isLight ? 'bg-[#f4f4f5] border-[#e2e8f0]' : 'bg-[#19191b] border-[rgba(255,255,255,0.08)]'
            }`}>
              <button
                onClick={() => {
                  sound.playClick();
                  onNavigate('curriculum');
                }}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  currentView === 'curriculum'
                    ? isLight
                      ? 'bg-white text-[#171717] shadow-sm font-semibold'
                      : 'bg-[#232325] text-[#ededed] font-semibold'
                    : isLight
                      ? 'text-[#525252] hover:text-[#171717]'
                      : 'text-[#a1a1a6] hover:text-[#ededed]'
                }`}
                title={t('nav_curriculum')}
              >
                <PixelMapIcon size={14} />
                <span>{t('nav_curriculum')}</span>
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  onNavigate('about');
                }}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  currentView === 'about'
                    ? isLight
                      ? 'bg-white text-[#171717] shadow-sm font-semibold'
                      : 'bg-[#232325] text-[#ededed] font-semibold'
                    : isLight
                      ? 'text-[#525252] hover:text-[#171717]'
                      : 'text-[#a1a1a6] hover:text-[#ededed]'
                }`}
                title={t('nav_about')}
              >
                <PixelInfoIcon size={14} />
                <span>{t('nav_about')}</span>
              </button>
            </nav>
          )}
        </div>

        {/* Stats & Actions */}
        <div className="flex items-center gap-2">
          {/* Nút Ôn tập Leitner */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenReview();
            }}
            className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium rounded cursor-pointer transition-colors ${
              isLight
                ? 'bg-[#f4f4f5] hover:bg-[#e4e4e7] text-[#171717] border-[#e2e8f0]'
                : 'bg-[#19191b] hover:bg-[#232325] text-[#ededed] border-[rgba(255,255,255,0.08)]'
            }`}
            title={t('review_box_title')}
          >
            <BookOpen size={14} className={isLight ? 'text-[#737373]' : 'text-[#85858b]'} />
            <span>{t('review_button')}</span>
            {dueCount > 0 && (
              <span className="bg-[#e5484d] text-white text-[10px] px-1.5 py-0.2 rounded font-mono font-medium tabular-nums anim-pulse-glow">
                {dueCount}
              </span>
            )}
          </button>

          {/* XP */}
          <div className={`flex items-center gap-1.5 border px-2.5 py-1 text-xs rounded select-none ${
            isLight
              ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
              : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#ededed]'
          }`}>
            <PixelXpIcon size={14} />
            <span className="font-mono tabular-nums font-semibold text-xs text-[#d97706]">{progress.xp}</span>
            <span className={`text-[10px] ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>{t('xp_label')}</span>
          </div>

          {/* Streak */}
          <div className={`flex items-center gap-1.5 border px-2.5 py-1 text-xs rounded select-none ${
            isLight
              ? 'bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
              : 'bg-[#19191b] border-[rgba(255,255,255,0.08)] text-[#ededed]'
          }`}>
            <PixelFlameIcon size={14} className="anim-flame" />
            <span className="font-mono tabular-nums font-semibold text-xs text-[#ea580c]">{progress.streakDays}</span>
            <span className={`text-[10px] ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>{t('streak_days')}</span>
          </div>

          {/* Tài khoản Người học */}
          {currentAccount ? (
            <button
              onClick={() => {
                sound.playClick();
                onOpenProfile();
              }}
              className={`flex items-center gap-1.5 border px-2.5 py-1 text-xs rounded cursor-pointer transition-colors shrink-0 ${
                isLight
                  ? 'bg-white hover:bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                  : 'bg-[#19191b] hover:bg-[#232325] border-[rgba(255,255,255,0.08)] text-[#ededed]'
              }`}
              title={currentAccount.fullName}
            >
              <PixelMascot mascotId={currentAccount.avatarId} size={20} animated={true} />
              <div className="flex flex-col text-left leading-tight">
                <span className={`font-medium text-xs max-w-[95px] truncate ${isLight ? 'text-[#171717]' : 'text-[#ededed]'}`}>
                  {currentAccount.fullName}
                </span>
                <span className={`text-[10px] ${isLight ? 'text-[#737373]' : 'text-[#85858b]'}`}>
                  {t('grade_prefix')} {currentAccount.grade}
                </span>
              </div>
            </button>
          ) : (
            <button
              onClick={() => {
                sound.playClick();
                onOpenAuth();
              }}
              className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium rounded cursor-pointer transition-colors shrink-0 ${
                isLight
                  ? 'bg-[#171717] hover:bg-[#262626] text-white border-[#171717]'
                  : 'bg-[#ededed] hover:bg-white text-[#171717] border-[#ededed]'
              }`}
              title={t('account_button')}
            >
              <UserPlus size={14} />
              <span className="hidden sm:inline">{t('account_button')}</span>
              <span className="sm:hidden">{t('account_button_short')}</span>
            </button>
          )}

          {/* Nút Cài đặt */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className={`flex items-center gap-1.5 border px-2.5 py-1.5 text-xs rounded cursor-pointer transition-colors ${
              isLight
                ? 'bg-white hover:bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                : 'bg-[#19191b] hover:bg-[#232325] border-[rgba(255,255,255,0.08)] text-[#ededed]'
            }`}
            title={t('settings_title')}
          >
            <Settings size={14} className={isLight ? 'text-[#737373]' : 'text-[#85858b]'} />
            <span className="text-xs font-medium">{t('settings_button')}</span>
            <span className={`text-[10px] px-1 py-0.2 font-mono rounded ${
              isLight
                ? 'bg-[#f4f4f5] text-[#525252]'
                : 'bg-[#232325] text-[#a1a1a6]'
            }`}>
              {language === 'vi' ? 'VI' : 'EN'}
            </span>
          </button>

          {/* Nút Chuyển đổi Giao diện Sáng / Tối */}
          <button
            onClick={() => {
              sound.playClick();
              toggleTheme();
            }}
            className={`flex items-center justify-center border w-8 h-8 rounded cursor-pointer transition-colors ${
              isLight
                ? 'bg-white hover:bg-[#f4f4f5] border-[#e2e8f0] text-[#171717]'
                : 'bg-[#19191b] hover:bg-[#232325] border-[rgba(255,255,255,0.08)] text-[#ededed]'
            }`}
            title={t('theme_toggle_title')}
          >
            {isLight ? (
              <Moon size={14} className="text-[#525252]" />
            ) : (
              <Sun size={14} className="text-[#a1a1a6]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
