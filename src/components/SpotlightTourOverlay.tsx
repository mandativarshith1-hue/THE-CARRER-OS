import React, { useCallback, useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useCareerOS } from '../context/CareerOSContext';
import { GUIDED_TOUR_STEPS } from '../lib/guidedTour';

interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Full-screen interactive spotlight overlay using an SVG cutout mask over the
 * actual CareerOS navigation item being explained by Orbit AI.
 */
export const SpotlightTourOverlay: React.FC = () => {
  const { tourPhase, tourStep, navMenuOpen, skipGuidedTour } = useCareerOS();
  const reduceMotion = Boolean(useReducedMotion());
  const maskId = useId().replace(/:/g, '');
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  const isTourOpen = tourPhase !== 'idle';
  const currentStep = tourPhase === 'active' ? GUIDED_TOUR_STEPS[tourStep] : null;
  const targetNavId = currentStep?.id;

  const measureTarget = useCallback(() => {
    if (!targetNavId) {
      setTargetRect(null);
      return;
    }

    const candidates = document.querySelectorAll<HTMLElement>(
      `[data-tour-nav-id="${targetNavId}"]`
    );
    const visibleEl = Array.from(candidates).find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    if (!visibleEl) {
      setTargetRect(null);
      return;
    }

    const r = visibleEl.getBoundingClientRect();
    setTargetRect({
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    });
  }, [targetNavId]);

  useEffect(() => {
    if (!targetNavId) {
      setTargetRect(null);
      return undefined;
    }

    const candidates = document.querySelectorAll<HTMLElement>(
      `[data-tour-nav-id="${targetNavId}"]`
    );
    const visibleEl = Array.from(candidates).find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    if (visibleEl) {
      visibleEl.scrollIntoView({
        block: 'start',
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    }

    const rafId = window.requestAnimationFrame(measureTarget);
    const settleTimer = window.setTimeout(measureTarget, 220);

    let ro: ResizeObserver | null = null;
    if (visibleEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureTarget);
      ro.observe(visibleEl);
    }

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      ro?.disconnect();
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [targetNavId, navMenuOpen, measureTarget, reduceMotion]);

  if (!isTourOpen) return null;

  const pad = 4;
  const hasSpotlight = tourPhase === 'active' && targetRect !== null;

  return (
    <>
      {/* Full-screen dark overlay with true SVG cutout around highlighted nav item */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-40 pointer-events-auto"
      >
        <svg className="w-full h-full block">
          <defs>
            <mask id={`tour-mask-${maskId}`}>
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {hasSpotlight && targetRect && (
                <motion.rect
                  initial={false}
                  animate={{
                    x: Math.max(0, targetRect.left - pad),
                    y: Math.max(0, targetRect.top - pad),
                    width: targetRect.width + pad * 2,
                    height: targetRect.height + pad * 2,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 320, damping: 30, mass: 0.7 }
                  }
                  rx={14}
                  ry={14}
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={tourPhase === 'complete' ? 'rgba(3, 4, 12, 0.42)' : 'rgba(3, 4, 12, 0.62)'}
            mask={`url(#tour-mask-${maskId})`}
          />
        </svg>
      </div>

      {/* Smooth Neon Purple/Cyan Spotlight Glow Ring */}
      {hasSpotlight && targetRect && (
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            left: Math.max(0, targetRect.left - pad),
            top: Math.max(0, targetRect.top - pad),
            width: targetRect.width + pad * 2,
            height: targetRect.height + pad * 2,
          }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 320, damping: 30, mass: 0.7 }
          }
          className="fixed z-[41] pointer-events-none rounded-[14px] border border-cyan-300/90"
          style={{
            boxShadow:
              '0 0 0 1px rgba(168, 85, 247, 0.55), 0 0 22px 2px rgba(6, 182, 212, 0.45), 0 0 36px 4px rgba(168, 85, 247, 0.25)',
          }}
        />
      )}

      {/* Minimal Top-Right Skip Introduction Button Above Overlay */}
      <button
        type="button"
        onClick={skipGuidedTour}
        className="fixed top-4 right-4 sm:top-5 sm:right-6 z-[60] px-3.5 py-1.5 rounded-xl border border-white/15 bg-[#070711]/90 backdrop-blur-md shadow-lg text-xs sm:text-[13px] font-medium text-slate-200 hover:text-white hover:border-cyan-400/45 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        Skip Introduction
      </button>
    </>
  );
};
