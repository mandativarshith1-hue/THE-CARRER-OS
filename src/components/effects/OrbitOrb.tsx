import { motion, useReducedMotion } from 'motion/react';
import { Loader2, Mic, Sparkles, Volume2 } from 'lucide-react';

export type OrbitVisualState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'open' | 'error';

type OrbitOrbProps = {
  state?: OrbitVisualState;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

/**
 * Glowing circular Orbit AI orb with dark central core, neon rainbow edges
 * (purple, pink, cyan, blue), and distinct visual animations for IDLE, LISTENING,
 * THINKING, SPEAKING, and OPEN states.
 */
export default function OrbitOrb({
  state = 'idle',
  size = 'md',
  className = '',
}: OrbitOrbProps) {
  const reduceMotion = useReducedMotion();

  const dims =
    size === 'sm'
      ? 'w-10 h-10'
      : size === 'lg'
      ? 'w-16 h-16'
      : 'w-14 h-14';

  const coreDims =
    size === 'sm'
      ? 'w-6 h-6'
      : size === 'lg'
      ? 'w-10 h-10'
      : 'w-8 h-8';

  const outerRingGradient =
    state === 'error'
      ? 'from-rose-500 via-pink-500 to-amber-500'
      : state === 'listening'
      ? 'from-[#06B6D4] via-[#3B82F6] to-[#A855F7]'
      : 'from-[#A855F7] via-[#EC4899] via-[#3B82F6] to-[#06B6D4]';

  const floatAnimation =
    reduceMotion || state === 'open'
      ? {}
      : state === 'speaking'
      ? { scale: [1, 1.09, 0.98, 1.07, 1], y: [0, -3, 0] }
      : state === 'listening'
      ? { scale: [1, 1.06, 1], y: [0, -2, 0] }
      : { y: [0, -4, 0] };

  const floatTransition =
    reduceMotion
      ? { duration: 0 }
      : state === 'speaking'
      ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' as const }
      : state === 'listening'
      ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' as const }
      : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <motion.div
      animate={floatAnimation}
      transition={floatTransition}
      className={`relative ${dims} rounded-full flex items-center justify-center select-none ${className}`}
    >
      {/* Ambient Outer Neon Aura */}
      <motion.span
        aria-hidden="true"
        animate={
          reduceMotion
            ? {}
            : state === 'thinking'
            ? { scale: [1.05, 1.32, 1.05], opacity: [0.55, 0.9, 0.55] }
            : state === 'listening'
            ? { scale: [1, 1.38, 1], opacity: [0.5, 0.85, 0.5] }
            : state === 'speaking'
            ? { scale: [1, 1.28, 1.04, 1.24, 1], opacity: [0.55, 0.9, 0.65, 0.85, 0.55] }
            : { scale: [1, 1.14, 1], opacity: [0.45, 0.72, 0.45] }
        }
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: state === 'idle' ? 3 : 1.4, repeat: Infinity, ease: 'easeInOut' }
        }
        className={`absolute inset-0 rounded-full bg-gradient-to-tr ${outerRingGradient} blur-lg`}
      />

      {/* Listening Sonar Ring */}
      {state === 'listening' && !reduceMotion && (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.9, opacity: 0.85 }}
          animate={{ scale: 1.65, opacity: 0 }}
          transition={{ duration: 1.25, repeat: Infinity, ease: 'easeOut' }}
          className="absolute inset-0 rounded-full border-2 border-[#06B6D4]"
        />
      )}

      {/* Rotating Conic Rainbow Ring */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-full bg-gradient-to-tr ${outerRingGradient} p-[2.5px] ${
          !reduceMotion && (state === 'thinking' || state === 'speaking')
            ? 'animate-orb-spin'
            : ''
        }`}
      >
        <span className="block w-full h-full rounded-full bg-[#070711]/95" />
      </span>

      {/* Orbiting Mini Particle in Thinking State */}
      {state === 'thinking' && !reduceMotion && (
        <motion.span
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-[-4px] rounded-full pointer-events-none"
        >
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]" />
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#EC4899] shadow-[0_0_8px_#EC4899]" />
        </motion.span>
      )}

      {/* Dark Central Core with Luminous Edge */}
      <span
        className={`relative ${coreDims} rounded-full bg-[#070711] border border-purple-400/50 shadow-[inset_0_0_12px_rgba(168,85,247,0.55),0_0_14px_rgba(6,182,212,0.35)] flex items-center justify-center`}
      >
        {state === 'thinking' ? (
          <Loader2 className="w-4 h-4 text-cyan-300 animate-spin" />
        ) : state === 'listening' ? (
          <Mic className="w-4 h-4 text-[#06B6D4]" />
        ) : state === 'speaking' ? (
          <Volume2 className="w-4 h-4 text-[#EC4899]" />
        ) : (
          <Sparkles className="w-4 h-4 text-white drop-shadow-[0_0_6px_rgba(6,182,212,0.9)]" />
        )}
      </span>
    </motion.div>
  );
}
