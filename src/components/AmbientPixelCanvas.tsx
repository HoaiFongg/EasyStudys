import React, { useEffect, useRef } from 'react';
import { useTheme } from '../ThemeContext';
import { PreferencesManager } from '../../packages/domain/preferences';
import { computeRepelOffset } from '../../packages/domain/gameEngine';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  opacity: number;
  color: string;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

export const AmbientPixelCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { effectiveTheme } = useTheme();
  const isLight = effectiveTheme === 'light';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      PreferencesManager.getPreferences().reducedMotion ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const CHARS = ['0', '1', '{ }', '</>', 'π', '∑', 'Δ', '∞', '√'];
    const COLORS = isLight
      ? ['#059669', '#0284c7', '#4f46e5', '#64748b']
      : ['#10b981', '#38bdf8', '#818cf8', '#71717a'];

    const count = Math.min(26, Math.max(10, Math.floor(width / 60)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.2,
      vy: 0.15 + Math.random() * 0.35,
      char: CHARS[Math.floor(Math.random() * CHARS.length)],
      opacity: 0.08 + Math.random() * 0.14,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    let mx = -9999;
    let my = -9999;
    const ripples: Ripple[] = [];

    const onMove = (e: MouseEvent) => { mx = e.clientX; my = e.clientY; };
    const onLeave = () => { mx = -9999; my = -9999; };
    const onClick = (e: MouseEvent) => {
      ripples.push({ x: e.clientX, y: e.clientY, radius: 4, opacity: 0.22 });
      if (ripples.length > 4) ripples.shift();
    };
    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('resize', onResize);

    let last = 0;
    const frameInterval = 1000 / 30;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (now - last < frameInterval) return;
      last = now;
      ctx.clearRect(0, 0, width, height);

      // Subtle enterprise telemetry grid illuminated gently around cursor
      const step = 56;
      for (let x = 28; x < width; x += step) {
        for (let y = 28; y < height; y += step) {
          const dist = Math.hypot(x - mx, y - my);
          if (dist < 130) {
            const alpha = (1 - dist / 130) * 0.32;
            ctx.fillStyle = isLight ? `rgba(5, 150, 105, ${alpha})` : `rgba(16, 185, 129, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = isLight ? 'rgba(100, 116, 139, 0.08)' : 'rgba(255, 255, 255, 0.045)';
            ctx.fillRect(x, y, 1.2, 1.2);
          }
        }
      }

      // Click waves
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 2.6;
        r.opacity *= 0.92;
        if (r.opacity < 0.015 || r.radius > 90) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = isLight ? `rgba(5, 150, 105, ${r.opacity})` : `rgba(56, 189, 248, ${r.opacity})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Floating telemetry symbols with NaN-safe magnetic repel
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const p of particles) {
        p.x += p.vx;
        p.y -= p.vy;
        if (p.y < -20) {
          p.y = height + 16;
          p.x = Math.random() * width;
        }
        const { rx, ry, extraAlpha } = computeRepelOffset(p.x, p.y, mx, my);
        ctx.globalAlpha = Math.min(0.35, p.opacity + extraAlpha);
        ctx.fillStyle = p.color;
        ctx.fillText(p.char, p.x + rx, p.y + ry);
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
    };
  }, [isLight]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    />
  );
};

export default AmbientPixelCanvas;
