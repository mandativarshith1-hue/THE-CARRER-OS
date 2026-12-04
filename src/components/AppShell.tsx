import React, { Suspense, lazy, useEffect } from 'react';
import {
  Briefcase,
  LogOut,
  MoreVertical,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { GUIDED_TOUR_STEPS } from '../lib/guidedTour';
import { PRIMARY_NAV_ITEMS } from '../lib/navItems';
import type { AppRoute } from '../types/career';
import { BrandLogo } from './BrandLogo';
import { StatusBanners } from './StatusBanners';
import { computeLevelFromXP } from '../lib/readiness';
import {
  AnimatedProgressBar,
  LiquidNav,
  MagneticButton,
} from './effects';

const NeonTubesBackground = lazy(() => import('./effects/NeonTubesBackground'));

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    authUser,
    state,
    logout,
    setOrbitOpen,
    navMenuOpen,
    setNavMenuOpen,
    tourPhase,
    tourStep,
  } = useCareerOS();

  const levelInfo = computeLevelFromXP(state.progress.xp);
  const highlightedTourId =
    tourPhase === 'active' ? GUIDED_TOUR_STEPS[tourStep]?.id : undefined;

  useEffect(() => {
    if (!navMenuOpen || tourPhase !== 'idle') return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [navMenuOpen, tourPhase, setNavMenuOpen]);

  const handleNav = (id: AppRoute) => {
    if (tourPhase !== 'idle') return;
    navigate(id);
    setNavMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg cursor-pointer"
        >
          <BrandLogo size="md" />
        </button>
        <button
          type="button"
          onClick={() => setNavMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Career Goal Pill */}
      <div className="px-4 pt-4">
        <div className="rounded-2xl border border-purple-500/25 bg-[#101020]/80 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="text-[11px] font-medium tracking-wide text-[#A1A1AA] flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-[#06B6D4]" />
            Active Career Goal
          </div>
          {state.selectedCareer ? (
            <div className="mt-1 text-[13.5px] font-semibold text-white truncate">
              {state.selectedCareer.title}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('discovery')}
              className="mt-1.5 text-xs text-cyan-300 hover:text-cyan-200 underline text-left cursor-pointer"
            >
              Discover &amp; select a career →
            </button>
          )}
        </div>
      </div>

      {/* Liquid Gooey Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
        <LiquidNav
          items={PRIMARY_NAV_ITEMS}
          activeId={route}
          highlightedId={highlightedTourId}
          onSelect={handleNav}
          orientation="vertical"
          ariaLabel="Primary Navigation"
        />

        {!state.profile.onboardingCompleted && (
          <button
            type="button"
            onClick={() => handleNav('onboarding')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium mt-2 border transition-colors cursor-pointer ${
              route === 'onboarding'
                ? 'bg-[#A855F7]/25 text-white border-purple-400/50'
                : 'text-purple-200 bg-[#A855F7]/10 border-purple-500/30 hover:bg-[#A855F7]/20'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0 text-purple-300" />
            <span>Complete Onboarding</span>
          </button>
        )}
      </div>

      {/* Bottom User & XP Card */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="rounded-2xl bg-[#101020]/85 border border-white/10 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-200 font-medium">
              Lv.{levelInfo.level} · {levelInfo.title}
            </span>
            <span className="font-mono text-cyan-300">{state.progress.xp} XP</span>
          </div>
          <AnimatedProgressBar
            value={levelInfo.progressPercent}
            max={100}
            heightClassName="h-1.5"
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {state.profile.displayName || authUser?.displayName || 'Explorer'}
            </p>
            <p className="text-xs text-[#A1A1AA] truncate">
              {authUser?.mode === 'guest'
                ? 'Guest Session'
                : authUser?.email || 'CareerOS Member'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="p-2 rounded-lg text-[#A1A1AA] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-[#070711] text-[#F8FAFC] flex overflow-x-hidden">
      {/* Subtle Dashboard Neon Tubes Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Suspense fallback={<div className="w-full h-full bg-[#070711]" />}>
          <NeonTubesBackground variant="ambient" />
        </Suspense>
        <div className="absolute inset-0 bg-cosmic-mesh opacity-80" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-white/10 bg-[#070711]/80 backdrop-blur-2xl sticky top-0 h-screen z-20">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {navMenuOpen && (
        <div
          className={`fixed inset-0 lg:hidden flex ${
            tourPhase !== 'idle' ? 'z-[35]' : 'z-50'
          }`}
        >
          {tourPhase === 'idle' && (
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setNavMenuOpen(false)}
            />
          )}
          <aside className="relative w-72 max-w-[85vw] bg-[#070711]/95 backdrop-blur-2xl border-r border-white/10 h-full z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070711]/75 backdrop-blur-xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setNavMenuOpen(!navMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-white/10 bg-[#101020]/80 text-slate-200 hover:text-white cursor-pointer"
              aria-label="Open navigation menu"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[13px] font-medium text-[#A1A1AA]">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#A855F7] to-[#06B6D4]" />
              <span>{PRIMARY_NAV_ITEMS.find((n) => n.id === route)?.label || 'Onboarding'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {authUser?.mode === 'guest' && (
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-purple-400/35 bg-[#A855F7]/15 px-3 py-1.5 text-xs font-medium text-purple-200 hover:bg-[#A855F7]/25 transition-colors cursor-pointer"
              >
                Save &amp; Sync Account
              </button>
            )}
            <MagneticButton
              variant="primary"
              onClick={() => setOrbitOpen(true)}
              className="rounded-xl px-3.5 py-2 text-xs sm:text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>Ask Orbit AI</span>
            </MagneticButton>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto pb-28">
          <StatusBanners />
          {children}
        </main>
      </div>
    </div>
  );
};
