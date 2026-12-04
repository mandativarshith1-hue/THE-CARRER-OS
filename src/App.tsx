import React from 'react';
import { MotionConfig } from 'motion/react';
import { AppShell } from './components/AppShell';
import { OrbitAI } from './components/OrbitAI';
import { SpotlightTourOverlay } from './components/SpotlightTourOverlay';
import { CareerOSProvider, useCareerOS } from './context/CareerOSContext';
import { AuthPage } from './pages/AuthPage';
import { CareerDiscoveryPage } from './pages/CareerDiscoveryPage';
import { DashboardPage } from './pages/DashboardPage';
import { IdentityPage } from './pages/IdentityPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SkillsPage } from './pages/SkillsPage';
import {
  OpportunitiesPage,
  ProgressPage,
  SettingsPage,
} from './pages/SecondaryPages';

const CareerOSRouter: React.FC = () => {
  const { route, authLoading, authUser, state } = useCareerOS();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cosmic-mesh flex flex-col items-center justify-center gap-3 text-slate-300 text-sm">
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#A855F7] via-[#EC4899] to-[#06B6D4] animate-spin p-[2px]">
          <div className="w-full h-full rounded-full bg-[#070711]" />
        </div>
        <span>Initializing CareerOS...</span>
      </div>
    );
  }

  const renderPage = () => {
    if (route === 'landing') {
      return <LandingPage />;
    }

    if (route === 'auth' && !authUser) {
      return <AuthPage />;
    }

    const renderModule = () => {
      switch (route) {
        case 'onboarding':
          return <OnboardingPage />;
        case 'discovery':
          return <CareerDiscoveryPage />;
        case 'roadmap':
          return <RoadmapPage />;
        case 'skills':
          return <SkillsPage />;
        case 'projects':
          return <ProjectsPage />;
        case 'opportunities':
          return <OpportunitiesPage />;
        case 'identity':
          return <IdentityPage />;
        case 'progress':
          return <ProgressPage />;
        case 'settings':
          return <SettingsPage />;
        case 'dashboard':
        case 'auth':
        default:
          return <DashboardPage />;
      }
    };

    return <AppShell>{renderModule()}</AppShell>;
  };

  return (
    <MotionConfig reducedMotion={state.preferences.reducedMotionOverride ? 'always' : 'user'}>
      <div className={state.preferences.reducedMotionOverride ? 'reduced-motion' : ''}>
        {renderPage()}
        <SpotlightTourOverlay />
        <OrbitAI />
      </div>
    </MotionConfig>
  );
};

export function App() {
  return (
    <CareerOSProvider>
      <CareerOSRouter />
    </CareerOSProvider>
  );
}

export default App;
