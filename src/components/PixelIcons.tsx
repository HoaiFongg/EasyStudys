import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

type RectTuple = [number, number, number, number, string, number?];

const RectGrid: React.FC<{ viewBox?: string; size: number; className?: string; rects: RectTuple[] }> = ({
  viewBox = '0 0 24 24',
  size,
  className = '',
  rects,
}) => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    className={`inline-block shrink-0 ${className}`}
    style={{ shapeRendering: 'crispEdges' }}
  >
    {rects.map(([x, y, w, h, fill, op], i) => (
      <rect key={i} x={x} y={y} width={w} height={h} fill={fill} opacity={op} />
    ))}
  </svg>
);

const ELEM_RECTS: RectTuple[] = [
  [3, 2, 18, 13, '#0f172a'], [4, 3, 16, 11, '#334155'], [5, 4, 14, 9, '#064e3b'],
  [7, 6, 3, 1, '#6ee7b7'], [7, 7, 1, 3, '#6ee7b7'], [9, 7, 1, 3, '#6ee7b7'],
  [12, 8, 3, 2, '#fbbf24'], [10, 15, 4, 2, '#64748b'], [8, 17, 8, 1, '#475569'],
  [4, 19, 12, 3, '#1e293b'], [5, 20, 10, 1, '#fbbf24'], [18, 19, 3, 3, '#10b981'],
];

const MID_RECTS: RectTuple[] = [
  [8, 2, 8, 7, '#0f172a'], [9, 3, 6, 5, '#0369a1'], [10, 4, 4, 1, '#38bdf8'],
  [10, 6, 2, 1, '#34d399'], [11, 9, 2, 4, '#0284c7'], [4, 13, 16, 2, '#0284c7'],
  [4, 15, 2, 2, '#0284c7'], [18, 15, 2, 2, '#0284c7'],
  [2, 17, 6, 5, '#0f172a'], [3, 18, 4, 3, '#38bdf8'],
  [16, 17, 6, 5, '#0f172a'], [17, 18, 4, 3, '#38bdf8'],
];

const HIGH_RECTS: RectTuple[] = [
  [6, 1, 2, 3, '#f59e0b'], [11, 1, 2, 3, '#f59e0b'], [16, 1, 2, 3, '#f59e0b'],
  [6, 20, 2, 3, '#f59e0b'], [11, 20, 2, 3, '#f59e0b'], [16, 20, 2, 3, '#f59e0b'],
  [1, 6, 3, 2, '#f59e0b'], [1, 11, 3, 2, '#f59e0b'], [1, 16, 3, 2, '#f59e0b'],
  [20, 6, 3, 2, '#f59e0b'], [20, 11, 3, 2, '#f59e0b'], [20, 16, 3, 2, '#f59e0b'],
  [3, 3, 18, 18, '#0f172a'], [5, 5, 14, 14, '#4c1d95'],
  [8, 9, 1, 6, '#fbbf24'], [11, 9, 2, 6, '#38bdf8'], [15, 9, 1, 6, '#fbbf24'],
];

const XP_RECTS: RectTuple[] = [
  [8, 1, 4, 2, '#92400e'], [6, 3, 5, 2, '#fbbf24'], [4, 5, 5, 2, '#fbbf24'],
  [3, 7, 10, 2, '#f59e0b'], [8, 9, 4, 2, '#fbbf24'], [7, 11, 3, 2, '#fbbf24'], [6, 13, 2, 2, '#f59e0b'],
];

const FLAME_RECTS: RectTuple[] = [
  [5, 7, 6, 7, '#ef4444'], [7, 3, 2, 5, '#f97316'], [5, 8, 6, 5, '#f97316'],
  [7, 9, 2, 4, '#fde047'], [6, 11, 4, 2, '#fde047'],
];

const STAR_FILLED: RectTuple[] = [
  [6, 1, 2, 1, '#d97706'], [5, 2, 4, 3, '#fbbf24'], [2, 5, 10, 1, '#fbbf24'],
  [3, 6, 8, 1, '#f59e0b'], [4, 7, 6, 2, '#f59e0b'], [2, 10, 3, 2, '#d97706'], [9, 10, 3, 2, '#d97706'],
];

const STAR_EMPTY: RectTuple[] = [
  [6, 1, 2, 1, '#64748b', 0.45], [1, 4, 12, 1, '#64748b', 0.45],
  [3, 7, 8, 1, '#64748b', 0.45], [2, 11, 3, 1, '#64748b', 0.45], [9, 11, 3, 1, '#64748b', 0.45],
];

const MAP_RECTS: RectTuple[] = [
  [1, 2, 14, 12, '#0f172a'], [2, 3, 4, 10, '#38bdf8'], [6, 3, 4, 10, '#0284c7'], [10, 3, 4, 10, '#0369a1'],
  [3, 5, 2, 1, '#fef08a'], [5, 7, 2, 1, '#fef08a'], [8, 6, 2, 1, '#fef08a'], [11, 8, 2, 1, '#34d399'],
];

const INFO_RECTS: RectTuple[] = [
  [3, 3, 10, 10, '#0284c7'], [7, 4, 2, 2, '#ffffff'], [7, 7, 2, 5, '#ffffff'],
];

export const PixelElementaryIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <RectGrid size={size} className={className} rects={ELEM_RECTS} />
);
export const PixelMiddleSchoolIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <RectGrid size={size} className={className} rects={MID_RECTS} />
);
export const PixelHighSchoolIcon: React.FC<IconProps> = ({ size = 24, className }) => (
  <RectGrid size={size} className={className} rects={HIGH_RECTS} />
);
export const PixelXpIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <RectGrid viewBox="0 0 16 16" size={size} className={className} rects={XP_RECTS} />
);
export const PixelFlameIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <RectGrid viewBox="0 0 16 16" size={size} className={className} rects={FLAME_RECTS} />
);
export const PixelStarIcon: React.FC<IconProps & { filled?: boolean }> = ({ size = 14, filled = false, className }) => (
  <RectGrid viewBox="0 0 14 14" size={size} className={className} rects={filled ? STAR_FILLED : STAR_EMPTY} />
);
export const PixelMapIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <RectGrid viewBox="0 0 16 16" size={size} className={className} rects={MAP_RECTS} />
);
export const PixelInfoIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <RectGrid viewBox="0 0 16 16" size={size} className={className} rects={INFO_RECTS} />
);
