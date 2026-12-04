import { useId, type ComponentType } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface LiquidNavItem<T extends string = string> {
  id: T;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  href?: string;
}

type LiquidNavProps<T extends string> = {
  items: LiquidNavItem<T>[];
  activeId: T;
  highlightedId?: T;
  onSelect?: (id: T) => void;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  ariaLabel?: string;
};

/**
 * Liquid Gooey Navigation with fluid spring active indicator, glassmorphism surface,
 * and neon rainbow highlight. Preserves full keyboard & click accessibility.
 */
export default function LiquidNav<T extends string>({
  items,
  activeId,
  highlightedId,
  onSelect,
  orientation = 'horizontal',
  className = '',
  ariaLabel = 'Navigation',
}: LiquidNavProps<T>) {
  const layoutId = useId();
  const reduceMotion = useReducedMotion();
  const isVertical = orientation === 'vertical';

  return (
    <nav
      aria-label={ariaLabel}
      className={
        isVertical
          ? `flex flex-col gap-1 ${className}`
          : `inline-flex flex-wrap items-center gap-1 rounded-2xl border border-white/10 bg-[#101020]/75 backdrop-blur-xl p-1.5 shadow-[0_10px_30px_-14px_rgba(0,0,0,0.8)] ${className}`
      }
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.id === activeId;
        const highlighted = highlightedId !== undefined && item.id === highlightedId;

        const inner = (
          <>
            {active && !highlightedId && (
              <motion.span
                layoutId={`liquid-pill-${layoutId}`}
                aria-hidden="true"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 360, damping: 28, mass: 0.7 }
                }
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#A855F7]/30 via-[#EC4899]/20 via-[#3B82F6]/25 to-[#06B6D4]/30 border border-cyan-400/45 shadow-[0_0_22px_-6px_rgba(6,182,212,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]"
              />
            )}
            {highlighted && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#A855F7]/35 via-[#3B82F6]/30 to-[#06B6D4]/35"
              />
            )}
            <span className="relative z-10 flex items-center gap-2.5 min-w-0">
              {Icon && (
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    highlighted || active ? 'text-cyan-300' : 'text-[#A1A1AA] group-hover:text-white'
                  }`}
                />
              )}
              <span className="truncate">{item.label}</span>
            </span>
          </>
        );

        const sharedClasses = `group relative flex items-center ${
          isVertical ? 'w-full px-3.5 py-2.5' : 'px-3.5 py-1.5'
        } rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          highlighted ? 'text-white font-semibold' : active ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
        }`;

        if (item.href && !onSelect) {
          return (
            <a
              key={item.id}
              href={item.href}
              data-tour-nav-id={item.id}
              className={sharedClasses}
            >
              {inner}
            </a>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            data-tour-nav-id={item.id}
            onClick={() => onSelect?.(item.id)}
            aria-current={active ? 'page' : undefined}
            className={sharedClasses}
          >
            {inner}
          </button>
        );
      })}
    </nav>
  );
}
