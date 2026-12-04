import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

type FloatingParticlesBackgroundProps = {
  className?: string;
  density?: 'low' | 'medium';
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
}

const COLORS = ['#A855F7', '#3B82F6', '#06B6D4', '#EC4899'];

/**
 * Low-density luminous drifting particles background (Canvas 2D) with reduced-motion
 * static fallback, visibility pausing, and responsive DPR capping.
 */
export default function FloatingParticlesBackground({
  className = '',
  density = 'low',
}: FloatingParticlesBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const initParticles = () => {
      const baseCount = density === 'low' ? 24 : 38;
      const count = width < 640 ? Math.min(16, baseCount) : baseCount;
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.12 - Math.random() * 0.25,
        radius: 1.2 + Math.random() * 2.2,
        color: COLORS[i % COLORS.length],
        alpha: 0.22 + Math.random() * 0.45,
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0) initParticles();
    };

    const drawFrame = (step: boolean) => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (step) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) p.y = height + 10;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    if (reduceMotion) {
      drawFrame(false);
      return () => ro.disconnect();
    }

    const render = () => {
      if (document.visibilityState === 'visible') {
        drawFrame(true);
      }
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [density, reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
