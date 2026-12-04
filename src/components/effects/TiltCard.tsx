import {
  useRef,
  useState,
  type ReactNode,
  type PointerEvent,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  tiltLimit?: number;
  onClick?: () => void;
};

export default function TiltCard({
  children,
  className = '',
  tiltLimit = 8,
  onClick,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50 });
  const [hovered, setHovered] = useState(false);

  const reduceMotion = useReducedMotion();

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    if (event.pointerType !== 'mouse') return;

    const element = ref.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    setRotation({
      x: (0.5 - y) * tiltLimit * 2,
      y: (x - 0.5) * tiltLimit * 2,
    });

    setSpotlight({
      x: x * 100,
      y: y * 100,
    });
  }

  function resetCard() {
    setHovered(false);
    setRotation({ x: 0, y: 0 });
    setSpotlight({ x: 50, y: 50 });
  }

  return (
    <motion.div
      ref={ref}
      className={`tilt-card ${className}`}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetCard}
      animate={{
        rotateX: reduceMotion ? 0 : rotation.x,
        rotateY: reduceMotion ? 0 : rotation.y,
        scale: hovered && !reduceMotion ? 1.02 : 1,
      }}
      transition={{
        type: 'spring',
        stiffness: 220,
        damping: 22,
        mass: 0.6,
      }}
      style={{
        transformPerspective: 900,
        transformStyle: 'preserve-3d',
      }}
    >
      <div
        className="tilt-card__spotlight"
        style={{
          opacity: hovered ? 1 : 0.45,
          transition: 'opacity 250ms ease',
          background: `radial-gradient(
            circle at ${spotlight.x}% ${spotlight.y}%,
            rgba(168, 85, 247, 0.2),
            rgba(236, 72, 153, 0.08) 22%,
            rgba(6, 182, 212, 0.08) 42%,
            transparent 68%
          )`,
        }}
      />

      <div className="tilt-card__content h-full">{children}</div>
    </motion.div>
  );
}
