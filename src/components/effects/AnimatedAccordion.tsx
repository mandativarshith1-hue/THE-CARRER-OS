import { useId, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface AccordionItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  content: ReactNode;
}

type AnimatedAccordionProps = {
  items: AccordionItem[];
  defaultOpenId?: string | null;
  allowMultiple?: boolean;
  className?: string;
};

/**
 * Accessible animated accordion with smooth height transition, animated plus/minus icon,
 * and luminous neon vertical accent line.
 */
export default function AnimatedAccordion({
  items,
  defaultOpenId = null,
  allowMultiple = false,
  className = '',
}: AnimatedAccordionProps) {
  const baseId = useId();
  const reduceMotion = useReducedMotion();
  const [openIds, setOpenIds] = useState<string[]>(() =>
    defaultOpenId ? [defaultOpenId] : items[0] ? [items[0].id] : []
  );

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (allowMultiple) {
        return isOpen ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return isOpen ? [] : [id];
    });
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div
            key={item.id}
            className={`relative rounded-2xl border transition-colors overflow-hidden ${
              isOpen
                ? 'border-purple-400/50 bg-[#101020]/90 shadow-[0_14px_34px_-16px_rgba(168,85,247,0.35)]'
                : 'border-white/10 bg-[#101020]/60 hover:border-cyan-400/35'
            }`}
          >
            {/* Vertical neon accent line */}
            <motion.span
              aria-hidden="true"
              className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full bg-gradient-to-b from-[#A855F7] via-[#EC4899] to-[#06B6D4]"
              initial={false}
              animate={{
                opacity: isOpen ? 1 : 0.2,
                scaleY: isOpen ? 1 : 0.45,
              }}
              transition={{ duration: reduceMotion ? 0 : 0.25 }}
            />

            <button
              id={triggerId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(item.id)}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 pl-6 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {item.badge && (
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
                      {item.badge}
                    </span>
                  )}
                  <span className="font-display text-sm sm:text-base font-semibold text-white">
                    {item.title}
                  </span>
                </div>
                {item.subtitle && (
                  <p className="text-xs text-[#A1A1AA] mt-0.5 truncate">{item.subtitle}</p>
                )}
              </div>

              {/* Animated plus/minus icon */}
              <span
                aria-hidden="true"
                className="relative w-7 h-7 shrink-0 rounded-lg border border-white/10 bg-[#070711]/80 flex items-center justify-center"
              >
                <span className="w-3 h-[1.5px] rounded-full bg-cyan-300" />
                <motion.span
                  className="absolute w-[1.5px] h-3 rounded-full bg-purple-300"
                  animate={{
                    rotate: isOpen ? 90 : 0,
                    opacity: isOpen ? 0 : 1,
                  }}
                  transition={{ duration: reduceMotion ? 0 : 0.22 }}
                />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={reduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                  animate={reduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-300 border-t border-white/5">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
