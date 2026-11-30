import React from 'react';
import { resolveMascotId } from '../../packages/domain/account';

export type MascotId = 'tin_bot' | 'cat_explorer' | 'wizard_algo' | 'astro_coder' | 'fox_clever' | 'owl_scholar';

interface PixelMascotProps {
  mascotId: MascotId | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  animated?: boolean;
  className?: string;
  title?: string;
  onClick?: () => void;
}

const SIZE_MAP = { xs: 24, sm: 32, md: 48, lg: 72, xl: 112 };
type RectTuple = [number, number, number, number, string];

const SPRITES: Record<MascotId, RectTuple[]> = {
  tin_bot: [
    [15, 2, 2, 5, '#10b981'], [14, 0, 4, 3, '#fbbf24'], [4, 10, 3, 5, '#64748b'], [25, 10, 3, 5, '#64748b'],
    [6, 6, 20, 12, '#38bdf8'], [7, 7, 18, 10, '#0f172a'], [9, 10, 4, 4, '#34d399'], [19, 10, 4, 4, '#34d399'],
    [10, 11, 2, 2, '#fff'], [20, 11, 2, 2, '#fff'], [13, 15, 6, 1, '#fbbf24'], [13, 18, 6, 2, '#64748b'],
    [7, 20, 18, 9, '#0284c7'], [11, 22, 10, 5, '#1e293b'], [14, 23, 4, 3, '#ef4444'],
    [9, 29, 4, 3, '#475569'], [19, 29, 4, 3, '#475569'],
  ],
  cat_explorer: [
    [24, 14, 3, 8, '#f97316'], [9, 18, 14, 11, '#f97316'], [11, 20, 10, 9, '#fff'],
    [8, 27, 5, 3, '#ea580c'], [19, 27, 5, 3, '#ea580c'], [6, 9, 20, 12, '#f97316'],
    [6, 5, 4, 4, '#f97316'], [22, 5, 4, 4, '#f97316'], [4, 9, 24, 2, '#78350f'], [8, 4, 16, 5, '#92400e'],
    [14, 5, 4, 2, '#fbbf24'], [9, 13, 3, 3, '#10b981'], [20, 13, 3, 3, '#10b981'], [15, 16, 2, 1, '#f472b6'],
  ],
  wizard_algo: [
    [26, 8, 2, 21, '#78350f'], [25, 5, 4, 4, '#38bdf8'], [8, 17, 16, 12, '#4c1d95'],
    [10, 11, 12, 7, '#fed7aa'], [11, 13, 2, 2, '#0f172a'], [19, 13, 2, 2, '#0f172a'],
    [10, 17, 12, 7, '#f8fafc'], [6, 10, 20, 3, '#2e1065'], [9, 4, 14, 6, '#5b21b6'], [15, 5, 2, 2, '#fbbf24'],
  ],
  astro_coder: [
    [6, 11, 20, 14, '#94a3b8'], [8, 18, 16, 10, '#f8fafc'], [11, 20, 10, 6, '#1e293b'],
    [13, 21, 2, 2, '#38bdf8'], [17, 21, 2, 2, '#10b981'], [8, 5, 16, 14, '#f8fafc'],
    [10, 8, 12, 8, '#0f172a'], [12, 10, 4, 1, '#34d399'], [12, 12, 6, 1, '#38bdf8'],
    [9, 27, 5, 3, '#f97316'], [18, 27, 5, 3, '#f97316'],
  ],
  fox_clever: [
    [21, 16, 6, 8, '#f97316'], [25, 15, 4, 4, '#fff'], [10, 18, 12, 10, '#f97316'],
    [12, 19, 8, 8, '#fff'], [6, 5, 5, 5, '#ea580c'], [21, 5, 5, 5, '#ea580c'],
    [7, 10, 18, 9, '#f97316'], [10, 15, 12, 4, '#fff'], [8, 12, 6, 4, '#fbbf24'],
    [18, 12, 6, 4, '#fbbf24'], [10, 13, 2, 2, '#0f172a'], [20, 13, 2, 2, '#0f172a'],
  ],
  owl_scholar: [
    [6, 9, 20, 19, '#78350f'], [9, 13, 14, 14, '#d97706'], [11, 27, 3, 3, '#f59e0b'],
    [18, 27, 3, 3, '#f59e0b'], [8, 11, 6, 6, '#fff'], [18, 11, 6, 6, '#fff'],
    [10, 13, 2, 2, '#0f172a'], [20, 13, 2, 2, '#0f172a'], [15, 16, 2, 3, '#f59e0b'],
    [5, 6, 22, 3, '#0f172a'], [11, 4, 10, 3, '#1e293b'], [25, 8, 2, 4, '#fbbf24'],
  ],
};

export const PixelMascot: React.FC<PixelMascotProps> = ({
  mascotId,
  size = 'md',
  animated = true,
  className = '',
  title,
  onClick,
}) => {
  const px = typeof size === 'number' ? size : SIZE_MAP[size] || 48;
  const resolved = resolveMascotId(mascotId) as MascotId;
  const rects = SPRITES[resolved] || SPRITES.tin_bot;

  return (
    <div
      onClick={onClick}
      title={title}
      className={`inline-flex items-center justify-center select-none ${
        onClick ? 'cursor-pointer hover:scale-110 transition-transform' : ''
      }`}
      style={{ width: px, height: px }}
    >
      <svg
        viewBox="0 0 32 32"
        width={px}
        height={px}
        className={`${animated ? 'anim-pixel-idle' : ''} ${className}`}
        style={{ shapeRendering: 'crispEdges' }}
      >
        {rects.map(([x, y, w, h, fill], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />
        ))}
      </svg>
    </div>
  );
};
