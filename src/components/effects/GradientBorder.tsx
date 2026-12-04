import type { ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

type GradientBorderProps = {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  roundedClassName?: string;
  glow?: boolean;
};

/**
 * Animated neon rainbow border container (purple -> pink -> blue -> cyan) with glassmorphic core.
 */
export default function GradientBorder({
  children,
  className = '',
  innerClassName = '',
  roundedClassName = 'rounded-3xl',
  glow = true,
}: GradientBorderProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className={`relative p-[1.5px] ${roundedClassName} ${
        reduceMotion
          ? 'bg-gradient-to-r from-[#A855F7] via-[#EC4899] via-[#3B82F6] to-[#06B6D4]'
          : 'gradient-border-box'
      } ${className}`}
    >
      {glow && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1 ${roundedClassName} bg-gradient-to-r from-[#A855F7]/25 via-[#EC4899]/20 to-[#06B6D4]/25 blur-xl opacity-70 -z-10`}
        />
      )}
      <div
        className={`gradient-border-box__inner h-full w-full ${roundedClassName} ${innerClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
