import React from 'react';
import { useI18n } from '../i18nContext';
import { sound } from '../../packages/game-core/audio';

export interface PixelLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  animated?: boolean;
  onClick?: () => void;
  className?: string;
}

const ICON_SIZES = { sm: 28, md: 36, lg: 52 };
const TITLE_SIZES = { sm: 'text-sm', md: 'text-base sm:text-lg', lg: 'text-xl sm:text-2xl' };

export const PixelLogo: React.FC<PixelLogoProps> = ({
  size = 'md',
  showSubtitle = true,
  animated = true,
  onClick,
  className = '',
}) => {
  const { t } = useI18n();
  const px = ICON_SIZES[size];

  return (
    <div
      onClick={() => {
        sound.playJump();
        onClick?.();
      }}
      className={`flex items-center gap-2.5 select-none cursor-pointer group ${className}`}
      title={`${t('app_title')} — ${t('app_subtitle')}`}
    >
      <div
        className={`relative shrink-0 rounded-xl p-1 bg-gradient-to-br from-emerald-500/15 to-sky-500/15 border border-emerald-500/30 shadow-sm transition-transform group-hover:scale-105 ${
          animated ? 'anim-pixel-idle' : ''
        }`}
        style={{ width: px + 6, height: px + 6 }}
      >
        <svg viewBox="0 0 32 32" width={px} height={px} className="w-full h-full" style={{ shapeRendering: 'crispEdges' }}>
          <rect x="4" y="5" width="24" height="19" rx="2" fill="#0f172a" />
          <rect x="5" y="6" width="22" height="15" rx="1" fill="#1e293b" />
          <rect x="6" y="7" width="20" height="13" fill="#052e2b" />
          {/* E */}
          <rect x="8" y="10" width="6" height="2" fill="#34d399" />
          <rect x="8" y="12" width="2" height="5" fill="#34d399" />
          <rect x="8" y="13" width="5" height="1.5" fill="#34d399" />
          <rect x="8" y="16" width="6" height="2" fill="#34d399" />
          {/* S */}
          <rect x="16" y="10" width="6" height="1.8" fill="#fbbf24" />
          <rect x="16" y="11.8" width="2" height="2" fill="#fbbf24" />
          <rect x="16" y="13.2" width="6" height="1.8" fill="#fbbf24" />
          <rect x="20" y="15" width="2" height="1.8" fill="#fbbf24" />
          <rect x="16" y="16.2" width="6" height="1.8" fill="#fbbf24" />
          <rect x="22" y="10" width="2" height="1.5" fill="#38bdf8" className={animated ? 'anim-pixel-blink' : ''} />
          <rect x="12" y="24" width="8" height="3" fill="#334155" />
          <rect x="9" y="27" width="14" height="2" rx="1" fill="#475569" />
        </svg>
      </div>

      <div className="flex flex-col text-left leading-none">
        <div className={`${TITLE_SIZES[size]} font-bold tracking-tight flex items-center gap-0.5`}>
          <span className="text-[var(--text-primary)]">Easy</span>
          <span className="text-[var(--accent)]">Studys</span>
          <span className="text-sky-500 font-mono text-sm anim-terminal-cursor ml-0.5">_</span>
        </div>
        {showSubtitle && (
          <span className="text-[10px] sm:text-[11px] text-[var(--text-muted)] mt-1 font-medium">
            {t('app_subtitle')}
          </span>
        )}
      </div>
    </div>
  );
};
