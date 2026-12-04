import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandLogo } from '../components/BrandLogo';
import { LiquidNav } from '../components/effects';
import { useCareerOS } from '../context/CareerOSContext';
import { PRIMARY_NAV_ITEMS } from '../lib/navItems';
import { CareerJourneyScroll, ScrollZoomHero } from '../components/effects';
import type { AppRoute } from '../types/career';

const NeonTubesBackground = lazy(() => import('../components/effects/NeonTubesBackground'));

const NAV_LINKS = [
  { id: 'journey-discovery', label: 'Features' },
  { id: 'journey-orbit-ai', label: 'About' },
  { id: 'journey-roadmap', label: 'Roadmap' },
  { id: 'contact', label: 'Contact' },
] as const;

export const LandingPage: React.FC = () => {
  const { authUser, route, navigate, enterAsGuest, setOrbitOpen, startGuidedTour } = useCareerOS();
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [arrowDismissed, setArrowDismissed] = useState(false);
  const [arrowHidden, setArrowHidden] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (arrowDismissed) return;
    const handleScroll = () => {
      if (window.scrollY > 24) {
        setArrowDismissed(true);
        if (reduceMotion) {
          setArrowHidden(true);
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [arrowDismissed, reduceMotion]);

  const handleStartJourney = () => {
    setMenuOpen(false);
    startGuidedTour(true);
  };

  const handleNavigateRoute = (targetRoute: AppRoute) => {
    setMenuOpen(false);
    if (authUser) {
      navigate(targetRoute);
    } else {
      enterAsGuest(targetRoute);
    }
  };

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#070711] text-[#F8FAFC] flex flex-col relative overflow-x-hidden">
      {/* Minimal Clean Top Header: Left Brand + Center Navigation Links ONLY */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#070711]/45 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 grid grid-cols-2 md:grid-cols-3 items-center">
          {/* Left: CareerOS Logo & Brand Name */}
          <div className="justify-self-start">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg cursor-pointer"
            >
              <span className="sm:hidden">
                <BrandLogo size="sm" />
              </span>
              <span className="hidden sm:inline-flex">
                <BrandLogo size="md" />
              </span>
            </button>
          </div>

          {/* Center: Features, About, Roadmap, Contact */}
          <nav
            aria-label="Primary Landing Navigation"
            className="hidden md:flex items-center justify-center gap-7 lg:gap-9"
          >
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="text-[13px] font-medium text-white/90 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: Three-Line Hamburger Menu Button (Desktop & Mobile) */}
          <div className="justify-self-end flex items-center">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="landing-hamburger-drawer"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="p-2 rounded-xl border border-white/10 bg-[#101020]/70 hover:border-cyan-400/45 text-white/90 hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-in Dark Glassmorphism Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <div
            id="landing-hamburger-drawer"
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="CareerOS Navigation Menu"
          >
            {/* Backdrop click closes menu */}
            <motion.div
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.aside
              initial={reduceMotion ? { opacity: 1 } : { x: '100%' }}
              animate={{ x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-80 max-w-[88vw] h-full bg-[#070711]/95 backdrop-blur-2xl border-l border-white/12 flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.75)]"
            >
              <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="p-2 rounded-xl border border-white/10 bg-[#101020]/75 text-[#A1A1AA] hover:text-white hover:border-cyan-400/40 transition-colors cursor-pointer"
                  aria-label="Close navigation menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                <div className="space-y-1.5">
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300/90">
                    CareerOS Workspace
                  </div>
                  <LiquidNav
                    items={PRIMARY_NAV_ITEMS}
                    activeId={route}
                    onSelect={handleNavigateRoute}
                    orientation="vertical"
                    ariaLabel="CareerOS Navigation"
                  />
                </div>

                <div className="pt-3 border-t border-white/10 space-y-1.5">
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                    Overview Sections
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 px-1">
                    {NAV_LINKS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => scrollToSection(item.id)}
                        className="text-left py-2 px-3 rounded-xl border border-white/10 bg-[#101020]/70 hover:border-purple-400/40 text-xs font-medium text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-white/10 flex flex-col gap-2 bg-[#101020]/50">
                <button
                  type="button"
                  onClick={handleStartJourney}
                  className="glow-cta w-full rounded-xl py-2.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Start My Journey
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('auth');
                  }}
                  className="w-full rounded-xl border border-white/15 bg-[#070711]/75 hover:border-cyan-400/45 py-2 text-xs font-medium text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  Sign In / Account
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 1. Minimal Full-Screen Neon Tubes Hero */}
      <ScrollZoomHero
        background={
          <Suspense fallback={<div className="w-full h-full bg-[#070711]" />}>
            <NeonTubesBackground variant="hero" />
          </Suspense>
        }
        bottomSlot={
          !arrowHidden ? (
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity: arrowDismissed ? 0 : 0.72,
                y: arrowDismissed || reduceMotion ? 0 : [0, 5, 0],
              }}
              transition={{
                opacity: { duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' },
                y:
                  arrowDismissed || reduceMotion
                    ? { duration: 0 }
                    : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
              }}
              onAnimationComplete={() => {
                if (arrowDismissed) {
                  setArrowHidden(true);
                }
              }}
              className="pointer-events-none select-none absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-sm text-slate-300/75"
            >
              ↓
            </motion.div>
          ) : null
        }
      >
        <div className="flex flex-col items-center justify-center">
          <h1 className="font-display font-bold tracking-tight text-white">
            <span className="block">YOUR FUTURE</span>
            <span className="block mt-1">
              <span className="bg-gradient-to-r from-[#A855F7] via-[#3B82F6] to-[#06B6D4] bg-clip-text text-transparent">
                STARTS
              </span>{' '}
              <span className="text-white">HERE.</span>
            </span>
          </h1>

          <p className="max-w-3xl mx-auto text-[14px] sm:text-[15.5px] md:text-base text-slate-300/90 md:whitespace-nowrap">
            Find your career path, build your skills, and plan your future with AI.
          </p>
        </div>
      </ScrollZoomHero>

      {/* 2 + 3 + 4. Skiper 19 Scroll-Driven Career Journey, Orbit AI Showcase & Final CTA */}
      <CareerJourneyScroll
        onStartJourney={handleStartJourney}
        onExploreGuest={enterAsGuest}
        onOpenOrbit={() => setOrbitOpen(true)}
      />

      {/* 5. Footer */}
      <footer id="contact" className="mt-auto border-t border-white/10 bg-[#05050d] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandLogo size="sm" />
            <p className="text-xs text-[#A1A1AA] mt-2">
              CareerOS — Your Personal AI Career Companion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#A1A1AA]">
            <button type="button" onClick={enterAsGuest} className="hover:text-white cursor-pointer">
              Guest Mode
            </button>
            <button type="button" onClick={() => navigate('auth')} className="hover:text-white cursor-pointer">
              Sign In / Register
            </button>
            <button type="button" onClick={() => setOrbitOpen(true)} className="hover:text-cyan-300 cursor-pointer">
              Orbit AI
            </button>
            <a
              href="https://github.com/mandativarshith1-hue/CareerOS"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              GitHub Repository
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
