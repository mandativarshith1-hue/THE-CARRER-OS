import { useRef, useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

type MagneticButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  strength?: number;
};

/**
 * Accessible magnetic CTA button with smooth spring cursor attraction and neon rainbow glow.
 */
export default function MagneticButton({
  children,
  variant = 'primary',
  strength = 0.28,
  className = '',
  disabled,
  type = 'button',
  onClick,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduceMotion || disabled || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({
      x: Math.max(-10, Math.min(10, dx)),
      y: Math.max(-8, Math.min(8, dy)),
    });
  };

  const resetOffset = () => setOffset({ x: 0, y: 0 });

  const variantClasses =
    variant === 'primary'
      ? 'glow-cta text-white border border-white/20'
      : variant === 'secondary'
      ? 'bg-[#101020]/85 text-[#F8FAFC] border border-purple-500/35 hover:border-cyan-400/60 hover:bg-[#16162d] shadow-[0_0_24px_-10px_rgba(168,85,247,0.45)]'
      : 'bg-transparent text-slate-200 border border-white/10 hover:border-cyan-400/45 hover:bg-white/5';

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetOffset}
      animate={{
        x: reduceMotion ? 0 : offset.x,
        y: reduceMotion ? 0 : offset.y,
      }}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.97 }}
      transition={{
        type: 'spring',
        stiffness: 280,
        damping: 20,
        mass: 0.5,
      }}
      className={`inline-flex items-center justify-center gap-2 font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${variantClasses} ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}
