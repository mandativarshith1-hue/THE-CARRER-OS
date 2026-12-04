import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
} from 'motion/react';
import { useRef, type ReactNode } from 'react';

type ScrollZoomHeroProps = {
  children: ReactNode;
  background?: ReactNode;
  bottomSlot?: ReactNode;
  className?: string;
};

export default function ScrollZoomHero({
  children,
  background,
  bottomSlot,
  className = '',
}: ScrollZoomHeroProps) {
  const containerRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [1, 1] : [1, 1.5]
  );

  const opacity = useTransform(
    scrollYProgress,
    [0, 0.75, 1],
    reduceMotion ? [1, 1, 0.9] : [1, 0.7, 0]
  );

  const blur = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [0, 12]
  );

  const blurFilter = useTransform(blur, (value) => `blur(${value}px)`);

  const textY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [0, -120]
  );

  return (
    <section
      ref={containerRef}
      className={`scroll-zoom-hero ${className}`}
    >
      <motion.div
        className="scroll-zoom-hero__background"
        style={{
          scale,
          filter: blurFilter,
        }}
      >
        {background}
        {/* Subtle dark center vignette for crisp headline contrast against neon tubes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 58% 46% at 50% 50%, rgba(7, 7, 17, 0.76) 0%, rgba(7, 7, 17, 0.28) 65%, transparent 100%)',
          }}
        />
      </motion.div>

      <motion.div
        className="scroll-zoom-hero__content"
        style={{
          opacity,
          y: textY,
        }}
      >
        {children}
      </motion.div>

      {bottomSlot}
    </section>
  );
}
