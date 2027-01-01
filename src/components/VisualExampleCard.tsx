import React from 'react';
import { VisualDiagramSpec } from '../../packages/domain/types';
import { useI18n } from '../i18nContext';
import { MathText } from './MathText';

interface VisualExampleCardProps {
  visual: VisualDiagramSpec;
}

export const VisualExampleCard: React.FC<VisualExampleCardProps> = ({ visual }) => {
  const { language } = useI18n();
  const isEn = language === 'en';
  const { kind, caption, data } = visual;

  const renderSvg = () => {
    switch (kind) {
      case 'number-line': {
        const min = Number(data.min ?? 0);
        const max = Number(data.max ?? 10);
        const step = Math.max(1, Number(data.step ?? 1));
        const span = Math.max(1, max - min);
        const rawHighlights = (data.highlights as Array<{ x: number; label?: string; color?: string }>) || [];
        const rawPoints = (data.points as Array<{ value: number; label?: string; color?: string }>) || [];
        const points: Array<{ x: number; label?: string; color?: string }> = [
          ...rawHighlights,
          ...rawPoints.map((p) => ({ x: p.value, label: p.label ?? String(p.value), color: p.color })),
        ];
        const jump = data.jump as { from: number; to: number; label?: string } | undefined;
        const toPx = (v: number) => 36 + ((v - min) / span) * 348;

        const ticks: number[] = [];
        for (let v = min; v <= max; v += step) ticks.push(v);

        return (
          <svg viewBox="0 0 420 110" className="w-full max-w-md mx-auto">
            <line x1="24" y1="68" x2="396" y2="68" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
            <polygon points="402,68 393,63 393,73" fill="currentColor" fillOpacity="0.45" />
            {ticks.map((v) => {
              const x = toPx(v);
              return (
                <g key={v}>
                  <line x1={x} y1="62" x2={x} y2="74" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
                  <text x={x} y="92" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.8">
                    {v}
                  </text>
                </g>
              );
            })}
            {jump && (
              <g>
                <path
                  d={`M ${toPx(jump.from)} 64 Q ${(toPx(jump.from) + toPx(jump.to)) / 2} 14 ${toPx(jump.to)} 64`}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="2.5"
                  strokeDasharray="4 2"
                />
                <text
                  x={(toPx(jump.from) + toPx(jump.to)) / 2}
                  y="24"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#6366f1"
                >
                  {jump.label || ''}
                </text>
              </g>
            )}
            {points.map((h, i) => {
              const cx = toPx(h.x);
              const color = h.color || '#114b36';
              return (
                <g
                  key={`${h.x}-${i}`}
                  className="anim-nl-point"
                  style={{ animationDelay: `${i * 120}ms`, transformOrigin: `${cx}px 68px` }}
                >
                  <circle cx={cx} cy="68" r="6" fill={color} />
                  {h.label && (
                    <text x={cx} y="52" textAnchor="middle" fontSize="11" fontWeight="700" fill={color}>
                      {h.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        );
      }

      case 'fraction-bar': {
        const items = (data.items as Array<{ num: number; den: number; label?: string; color?: string }>) || [];
        return (
          <div className="space-y-2.5 max-w-md mx-auto py-1">
            {items.map((item, idx) => {
              const den = Math.max(1, item.den);
              const color = item.color || (idx % 2 === 0 ? '#6366f1' : '#10b981');
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="font-semibold">{item.label || `${item.num}/${den}`}</span>
                    <span className="text-[var(--text-muted)]">
                      {isEn ? `${item.num} out of ${den} equal parts` : `${item.num} phần trong ${den} phần bằng nhau`}
                    </span>
                  </div>
                  <div className="grid gap-1 h-7 rounded-lg overflow-hidden p-0.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)]" style={{ gridTemplateColumns: `repeat(${den}, minmax(0, 1fr))` }}>
                    {Array.from({ length: den }).map((_, cellIdx) => (
                      <div
                        key={cellIdx}
                        className="rounded-sm transition-all"
                        style={{
                          backgroundColor: cellIdx < item.num ? color : 'transparent',
                          opacity: cellIdx < item.num ? 0.88 : 0.15,
                          border: cellIdx < item.num ? 'none' : '1px dashed rgba(148,163,184,0.35)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      case 'geometry-triangle': {
        const labels = (data.vertices as [string, string, string]) || ['A', 'B', 'C'];
        const sides = (data.sides as [string, string, string]) || ['c', 'a', 'b'];
        const rightAngle = Boolean(data.rightAngle ?? true);
        return (
          <svg viewBox="0 0 360 180" className="w-full max-w-sm mx-auto">
            <polygon
              points="70,145 270,145 70,35"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {rightAngle && (
              <polyline points="70,127 88,127 88,145" fill="none" stroke="var(--accent)" strokeWidth="2" />
            )}
            <text x="58" y="34" fontSize="13" fontWeight="700" fill="currentColor">{labels[0]}</text>
            <text x="56" y="156" fontSize="13" fontWeight="700" fill="currentColor">{labels[1]}</text>
            <text x="278" y="156" fontSize="13" fontWeight="700" fill="currentColor">{labels[2]}</text>
            <text x="48" y="95" textAnchor="end" fontSize="12" fontWeight="600" fill="var(--accent)">{sides[0]}</text>
            <text x="170" y="164" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--accent)">{sides[1]}</text>
            <text x="182" y="80" fontSize="12" fontWeight="600" fill="#f59e0b">{sides[2]}</text>
          </svg>
        );
      }

      case 'coordinate-graph': {
        const fn = (data.fn as string) || 'parabola';
        const pts = (data.points as Array<{ x: number; y: number; label?: string }>) || [];
        const mapX = (x: number) => 170 + x * 24;
        const mapY = (y: number) => 115 - y * 16;

        let pathD = '';
        if (fn === 'parabola') {
          const a = Number(data.a ?? 1);
          const samples: string[] = [];
          for (let x = -3.2; x <= 3.2; x += 0.2) {
            const sx = mapX(x);
            const sy = mapY(a * x * x);
            if (sy >= 12 && sy <= 185) samples.push(`${samples.length ? 'L' : 'M'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
          }
          pathD = samples.join(' ');
        } else if (fn === 'linear') {
          const m = Number(data.a ?? 1);
          const b = Number(data.b ?? 1);
          pathD = `M ${mapX(-4)} ${mapY(m * -4 + b)} L ${mapX(4)} ${mapY(m * 4 + b)}`;
        } else {
          const samples: string[] = [];
          for (let x = -5; x <= 5; x += 0.25) {
            samples.push(`${samples.length ? 'L' : 'M'} ${mapX(x).toFixed(1)} ${mapY(Math.sin(x) * 2.5).toFixed(1)}`);
          }
          pathD = samples.join(' ');
        }

        return (
          <svg viewBox="0 0 340 190" className="w-full max-w-sm mx-auto">
            {[-4, -2, 2, 4].map((g) => (
              <g key={g} stroke="currentColor" strokeOpacity="0.09" strokeWidth="1">
                <line x1={mapX(g)} y1="12" x2={mapX(g)} y2="178" />
                <line x1="30" y1={mapY(g)} x2="310" y2={mapY(g)} />
              </g>
            ))}
            <line x1="30" y1={mapY(0)} x2="310" y2={mapY(0)} stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
            <line x1={mapX(0)} y1="12" x2={mapX(0)} y2="178" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
            <text x="305" y={mapY(0) - 6} fontSize="11" fill="currentColor" opacity="0.7">x</text>
            <text x={mapX(0) + 6} y="22" fontSize="11" fill="currentColor" opacity="0.7">y</text>
            <text x={mapX(0) - 12} y={mapY(0) + 12} fontSize="10" fill="currentColor" opacity="0.65">O</text>
            {pathD && <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />}
            {pts.map((p, idx) => (
              <g key={idx}>
                <circle cx={mapX(p.x)} cy={mapY(p.y)} r="4" fill="#f59e0b" />
                {p.label && (
                  <text x={mapX(p.x) + 7} y={mapY(p.y) - 6} fontSize="10" fontWeight="700" fill="#f59e0b">
                    {p.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
        );
      }

      case 'bar-chart': {
        const bars = (data.bars as Array<{ label: string; value: number; color?: string }>) || [];
        const maxVal = Math.max(1, ...bars.map((b) => b.value));
        const colW = bars.length ? 300 / bars.length : 60;
        return (
          <svg viewBox="0 0 360 155" className="w-full max-w-md mx-auto">
            <line x1="36" y1="125" x2="340" y2="125" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
            {bars.map((b, i) => {
              const barH = (b.value / maxVal) * 86;
              const x = 44 + i * colW + colW * 0.16;
              const w = Math.max(18, colW * 0.68);
              const y = 125 - barH;
              const color = b.color || (i % 2 === 0 ? '#6366f1' : '#10b981');
              return (
                <g key={i}>
                  <rect x={x} y={y} width={w} height={barH} rx="4" fill={color} fillOpacity="0.88" />
                  <text x={x + w / 2} y={y - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">
                    {b.value}
                  </text>
                  <text x={x + w / 2} y="142" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.75">
                    {b.label}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }

      case 'clock-face': {
        const hour = Number(data.hour ?? 3);
        const minute = Number(data.minute ?? 0);
        const minAngle = ((minute * 6 - 90) * Math.PI) / 180;
        const hrAngle = (((hour % 12) * 30 + minute * 0.5 - 90) * Math.PI) / 180;
        return (
          <svg viewBox="0 0 160 160" className="w-36 h-36 mx-auto">
            <circle cx="80" cy="80" r="68" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="3" />
            {[12, 3, 6, 9].map((n) => {
              const a = ((n * 30 - 90) * Math.PI) / 180;
              return (
                <text key={n} x={80 + Math.cos(a) * 52} y={84 + Math.sin(a) * 52} textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">
                  {n}
                </text>
              );
            })}
            <line x1="80" y1="80" x2={80 + Math.cos(hrAngle) * 36} y2={80 + Math.sin(hrAngle) * 36} stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <line x1="80" y1="80" x2={80 + Math.cos(minAngle) * 50} y2={80 + Math.sin(minAngle) * 50} stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="80" cy="80" r="4" fill="#f59e0b" />
          </svg>
        );
      }

      case 'set-venn': {
        const leftLabel = String(data.leftLabel ?? 'A');
        const rightLabel = String(data.rightLabel ?? 'B');
        const leftItems = String(data.leftItems ?? '');
        const bothItems = String(data.bothItems ?? '');
        const rightItems = String(data.rightItems ?? '');
        return (
          <svg viewBox="0 0 360 155" className="w-full max-w-sm mx-auto">
            <circle cx="135" cy="82" r="56" fill="rgba(99,102,241,0.16)" stroke="#6366f1" strokeWidth="2" />
            <circle cx="225" cy="82" r="56" fill="rgba(16,185,129,0.16)" stroke="#10b981" strokeWidth="2" />
            <text x="105" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill="#6366f1">{leftLabel}</text>
            <text x="255" y="22" textAnchor="middle" fontSize="12" fontWeight="700" fill="#10b981">{rightLabel}</text>
            <text x="105" y="86" textAnchor="middle" fontSize="11" fill="currentColor">{leftItems}</text>
            <text x="180" y="86" textAnchor="middle" fontSize="11" fontWeight="700" fill="#f59e0b">{bothItems}</text>
            <text x="255" y="86" textAnchor="middle" fontSize="11" fill="currentColor">{rightItems}</text>
          </svg>
        );
      }
    }
  };

  return (
    <div className="et-well rounded-xl p-4 space-y-2 border border-[var(--accent-border)]">
      <div className="py-1">{renderSvg()}</div>
      {caption && (
        <div className="text-xs text-center text-[var(--text-secondary)]">
          <MathText text={caption} />
        </div>
      )}
    </div>
  );
};
