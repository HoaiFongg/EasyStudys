import React, { useEffect, useRef } from 'react';
import { useTheme } from '../ThemeContext';

interface Particle {
  x: number;
  y: number;
  speedY: number;
  size: number;
  char: string;
  opacity: number;
  maxOpacity: number;
  fadeIn: boolean;
  colorDark: string;
  colorLight: string;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

/**
 * AmbientPixelCanvas: Nền ma trận số & lưới tọa độ kỹ thuật số tương tác (Interactive Cyber Grid).
 * Tạo không gian phòng học Tin học sống động, đậm chất Retro Computing & Arcade nhưng vẫn êm dịu, tinh tế.
 */
export const AmbientPixelCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { effectiveTheme } = useTheme();
  const isLight = effectiveTheme === 'light';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Ký tự số học & lập trình thân thiện với học sinh
    const CHARS = ['0', '1', '<', '>', '/', '#', '*', '+', '{', '}'];
    const COLORS_DARK = ['#38b764', '#2ce8f5', '#fee761', '#70a5fd', '#a1a1a6'];
    const COLORS_LIGHT = ['#16a34a', '#0284c7', '#d97706', '#2563eb', '#64748b'];

    // Khởi tạo các hạt ký tự số trôi nhẹ
    const particleCount = Math.min(32, Math.floor(width / 45));
    const particles: Particle[] = Array.from({ length: particleCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speedY: 0.2 + Math.random() * 0.45,
      size: 10 + Math.floor(Math.random() * 4),
      char: CHARS[Math.floor(Math.random() * CHARS.length)],
      opacity: Math.random() * 0.15 + 0.05,
      maxOpacity: 0.18 + Math.random() * 0.12,
      fadeIn: Math.random() > 0.5,
      colorDark: COLORS_DARK[Math.floor(Math.random() * COLORS_DARK.length)],
      colorLight: COLORS_LIGHT[Math.floor(Math.random() * COLORS_LIGHT.length)],
    }));

    // Tọa độ chuột cho hiệu ứng tương tác
    let mouseX = -9999;
    let mouseY = -9999;
    let ripples: Ripple[] = [];

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const handleMouseLeave = () => {
      mouseX = -9999;
      mouseY = -9999;
    };

    const handleClick = (e: MouseEvent) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 0,
        maxRadius: 80,
        opacity: 0.25,
      });
      if (ripples.length > 5) ripples.shift();
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    window.addEventListener('click', handleClick, { passive: true });
    window.addEventListener('resize', handleResize);

    let lastDrawTime = 0;
    const FPS = 30;
    const interval = 1000 / FPS;

    const render = (currentTime: number) => {
      animationFrameId = requestAnimationFrame(render);

      const delta = currentTime - lastDrawTime;
      if (delta < interval) return;
      lastDrawTime = currentTime - (delta % interval);

      ctx.clearRect(0, 0, width, height);

      // 1. Vẽ lưới điểm tọa độ số (Discrete Grid Nodes)
      const gridSize = 48;
      const dotRadius = isLight ? 1 : 1.2;
      const baseDotColor = isLight ? 'rgba(100, 116, 139, 0.07)' : 'rgba(255, 255, 255, 0.05)';

      ctx.fillStyle = baseDotColor;
      for (let x = 24; x < width; x += gridSize) {
        for (let y = 24; y < height; y += gridSize) {
          // Tính khoảng cách tới chuột để thắp sáng các điểm lân cận
          const dx = x - mouseX;
          const dy = y - mouseY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 120) {
            const highlightRatio = 1 - dist / 120;
            ctx.fillStyle = isLight
              ? `rgba(2, 132, 199, ${0.1 + highlightRatio * 0.3})`
              : `rgba(44, 232, 245, ${0.08 + highlightRatio * 0.35})`;
            ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
            ctx.fillStyle = baseDotColor;
          } else {
            ctx.fillRect(x, y, dotRadius, dotRadius);
          }
        }
      }

      // 2. Vẽ các vòng sóng phản hồi khi nhấp chuột (Interactive Ripples)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 2.5;
        r.opacity *= 0.94;

        if (r.opacity < 0.01 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = isLight
          ? `rgba(2, 132, 199, ${r.opacity})`
          : `rgba(56, 183, 100, ${r.opacity})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Vẽ và cập nhật vị trí các hạt ký tự số trôi nổi
      ctx.font = '500 12px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const p of particles) {
        p.y -= p.speedY;

        // Xử lý đổi độ trong mờ (Fade in / Fade out)
        if (p.fadeIn) {
          p.opacity += 0.003;
          if (p.opacity >= p.maxOpacity) p.fadeIn = false;
        } else {
          p.opacity -= 0.003;
          if (p.opacity <= 0.04) p.fadeIn = true;
        }

        // Tái tạo khi bay vượt khỏi màn hình trên cùng
        if (p.y < -20) {
          p.y = height + 10;
          p.x = Math.random() * width;
          p.char = CHARS[Math.floor(Math.random() * CHARS.length)];
        }

        // Chuyển dịch nhẹ nếu gần trỏ chuột (Hiệu ứng né trỏ nhẹ nhàng)
        const dx = p.x - mouseX;
        const dy = p.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let renderX = p.x;
        let renderY = p.y;
        let extraAlpha = 0;

        if (dist < 80) {
          const repel = (1 - dist / 80) * 12;
          renderX += (dx / dist) * repel;
          renderY += (dy / dist) * repel;
          extraAlpha = 0.2;
        }

        const color = isLight ? p.colorLight : p.colorDark;
        ctx.globalAlpha = Math.min(0.4, p.opacity + extraAlpha);
        ctx.fillStyle = color;
        ctx.fillText(p.char, renderX, renderY);
      }

      ctx.globalAlpha = 1.0;
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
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
