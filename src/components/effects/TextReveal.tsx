import {
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react';
import { useRef } from 'react';

type TextRevealProps = {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
};

export default function TextReveal({
  text,
  className = '',
  delay = 0,
  stagger = 0.035,
}: TextRevealProps) {
  const ref = useRef<HTMLSpanElement>(null);

  const isInView = useInView(ref, {
    once: true,
    amount: 0.3,
  });

  const reduceMotion = useReducedMotion();
  const words = text.split(' ');

  return (
    <span
      ref={ref}
      className={`text-reveal ${className}`}
      aria-label={text}
    >
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="text-reveal__word"
          initial={
            reduceMotion
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: 24, filter: 'blur(8px)' }
          }
          animate={{
            opacity: isInView || reduceMotion ? 1 : 0,
            y: isInView || reduceMotion ? 0 : 24,
            filter: isInView || reduceMotion ? 'blur(0px)' : 'blur(8px)',
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.65,
            delay: reduceMotion ? 0 : delay + index * stagger,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {word}
          {index < words.length - 1 ? ' ' : ''}
        </motion.span>
      ))}
    </span>
  );
}
