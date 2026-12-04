import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  onClick?: () => void;
};

/**
 * Dark glassmorphic card with cursor-following radial neon spotlight and subtle luminous border.
 */
export default function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(6, 182, 212, 0.16)',
  onClick,
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [active, setActive] = useState(false);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div
      ref={ref}
      onClick={onClick}
      onPointerEnter={() => setActive(true)}
      onPointerMove={handleMove}
      onPointerLeave={() => setActive(false)}
      className={`relative overflow-hidden rounded-2xl bg-[#101020]/75 backdrop-blur-md border border-purple-500/20 hover:border-cyan-400/50 transition-all duration-300 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.8)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: active && !reduceMotion ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}% ${pos.y}%, ${spotlightColor}, rgba(168, 85, 247, 0.1) 40%, transparent 72%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/40 to-transparent"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
