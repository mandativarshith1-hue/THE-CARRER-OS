import { motion, useReducedMotion } from 'motion/react';

type AnimatedProgressBarProps = {
  value: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  heightClassName?: string;
  className?: string;
  gradientClassName?: string;
};

/**
 * Accessible, reduced-motion-aware neon rainbow progress bar bound strictly to real data values.
 */
export default function AnimatedProgressBar({
  value,
  max = 100,
  label,
  showPercentage = false,
  heightClassName = 'h-2',
  className = '',
  gradientClassName = 'from-[#A855F7] via-[#EC4899] via-[#3B82F6] to-[#06B6D4]',
}: AnimatedProgressBarProps) {
  const reduceMotion = useReducedMotion();
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label && <span className="text-slate-300 font-medium truncate">{label}</span>}
          {showPercentage && (
            <span className="font-mono text-cyan-300 shrink-0">{pct}%</span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full ${heightClassName} rounded-full bg-[#070711]/90 border border-white/10 overflow-hidden p-[1px]`}
      >
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${gradientClassName} shadow-[0_0_14px_rgba(6,182,212,0.55)]`}
          initial={reduceMotion ? { width: `${pct}%` } : { width: '0%' }}
          animate={{ width: `${pct}%` }}
          transition={{
            duration: reduceMotion ? 0 : 0.7,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </div>
    </div>
  );
}
