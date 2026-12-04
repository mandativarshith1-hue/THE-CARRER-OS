import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Info,
  Radar,
  Settings,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { CURATED_OPPORTUNITIES } from '../lib/defaults';
import { computeCareerReadiness, computeLevelFromXP } from '../lib/readiness';
import type { ApplicationStatus } from '../types/career';
import {
  AnimatedProgressBar,
  GradientBorder,
  LiquidNav,
  SpotlightCard,
  TextReveal,
  TiltCard,
} from '../components/effects';

export const OpportunitiesPage: React.FC = () => {
  const { state, updateOpportunityStatus } = useCareerOS();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Show ONLY verified official portals in MVP (never fake job listings)
  const verifiedPortals = useMemo(
    () => CURATED_OPPORTUNITIES.filter((o) => !o.isExampleListing),
    []
  );

  const filteredPortals = useMemo(() => {
    if (categoryFilter === 'all') return verifiedPortals;
    return verifiedPortals.filter((o) => o.category === categoryFilter);
  }, [categoryFilter, verifiedPortals]);

  return (
    <div className="space-y-6">
      <GradientBorder innerClassName="p-6 sm:p-8 space-y-2.5">
        <span className="text-xs font-medium text-[#06B6D4] flex items-center gap-1.5">
          <Radar className="w-4 h-4" /> Module 05 · Opportunity Radar (Official Portals)
        </span>
        <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
          <TextReveal text="Verified Career & Learning Portals" />
        </h1>
        <p className="text-xs sm:text-[13.5px] text-[#A1A1AA] flex items-start gap-2">
          <Info className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
          <span>
            Live external job-feed integration is coming soon. Below are verified official portals—no
            fabricated listings or deadlines.
          </span>
        </p>
      </GradientBorder>

      <LiquidNav
        items={[
          { id: 'all', label: 'All Portals' },
          { id: 'internship', label: 'Internships' },
          { id: 'hackathon', label: 'Hackathons' },
          { id: 'scholarship', label: 'Scholarships' },
          { id: 'workshop', label: 'Workshops' },
          { id: 'competition', label: 'Competitions' },
        ]}
        activeId={categoryFilter}
        onSelect={setCategoryFilter}
        ariaLabel="Filter opportunities by category"
      />

      <div className="grid sm:grid-cols-2 gap-4">
        {filteredPortals.map((opp) => {
          const status = state.savedOpportunities[opp.id]?.status || 'none';
          return (
            <TiltCard key={opp.id} tiltLimit={5} className="h-full">
              <div className="p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                        {opp.category}
                      </span>
                      <h2 className="font-display text-base font-semibold text-white mt-2">
                        {opp.title}
                      </h2>
                      <div className="text-xs text-[#A1A1AA]">
                        {opp.organization} · {opp.location}
                      </div>
                    </div>
                    <a
                      href={opp.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg border border-white/15 text-cyan-300 hover:border-cyan-400/50 hover:bg-white/5"
                      title="Visit official portal"
                      aria-label={`Open ${opp.title}`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{opp.summary}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <span className="text-[11px] text-[#A1A1AA]">Source: {opp.sourceName}</span>
                  <select
                    value={status}
                    onChange={(e) =>
                      updateOpportunityStatus(opp.id, e.target.value as ApplicationStatus)
                    }
                    className="input-cosmic px-2.5 py-1 text-xs"
                    aria-label={`Application status for ${opp.title}`}
                  >
                    <option value="none">Not tracked</option>
                    <option value="interested">Interested</option>
                    <option value="applied">Applied</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            </TiltCard>
          );
        })}
      </div>
    </div>
  );
};

export const ProgressPage: React.FC = () => {
  const { state } = useCareerOS();
  const readiness = computeCareerReadiness(state);
  const levelInfo = computeLevelFromXP(state.progress.xp);

  return (
    <div className="space-y-6">
      <GradientBorder innerClassName="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <span className="text-xs font-medium text-[#06B6D4] flex items-center gap-1.5">
            <Award className="w-4 h-4" /> Module 07 · Progress &amp; Readiness
          </span>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
            <TextReveal text={`Readiness Index: ${readiness.totalScore}%`} />
          </h1>
          <p className="text-xs sm:text-[13.5px] text-[#A1A1AA]">
            Transparent score computed from your real CareerOS milestones—not a hiring guarantee.
          </p>
          <div className="pt-1 max-w-md">
            <AnimatedProgressBar value={readiness.totalScore} max={100} />
          </div>
        </div>
        <div className="rounded-2xl border border-purple-400/35 bg-[#101020]/85 px-5 py-4 text-right shrink-0 space-y-1">
          <div className="text-xs text-[#A1A1AA]">
            Level {levelInfo.level} · {levelInfo.title}
          </div>
          <div className="font-mono text-xl font-semibold neon-rainbow-text">
            {state.progress.xp} XP
          </div>
          <div className="text-[11px] text-cyan-300 font-mono">
            {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} to next level
          </div>
        </div>
      </GradientBorder>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {readiness.factors.map((f) => (
          <TiltCard key={f.label} tiltLimit={5}>
            <div className="p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{f.label}</span>
                <span className="font-mono text-cyan-300">
                  {f.score}/{f.maxScore}
                </span>
              </div>
              <AnimatedProgressBar value={f.score} max={f.maxScore} heightClassName="h-1.5" />
              <p className="text-[11px] text-[#A1A1AA]">{f.detail}</p>
            </div>
          </TiltCard>
        ))}
      </div>

      <SpotlightCard className="p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Milestone Badges</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          {state.progress.badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl border p-4 text-xs transition-all ${
                b.unlockedAt
                  ? 'border-amber-400/45 bg-amber-500/10 text-amber-100 shadow-[0_0_20px_-8px_rgba(251,191,36,0.4)]'
                  : 'border-white/10 bg-[#070711]/70 text-[#A1A1AA]'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {b.unlockedAt && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />}
                {b.title}
              </div>
              <p className="mt-1 opacity-85">{b.description}</p>
            </div>
          ))}
        </div>
      </SpotlightCard>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const {
    state,
    authUser,
    updatePreferences,
    resetAllUserData,
    logout,
    navigate,
    startGuidedTour,
  } = useCareerOS();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6 max-w-2xl">
      <GradientBorder innerClassName="p-6">
        <span className="text-xs font-medium text-[#06B6D4] flex items-center gap-1.5">
          <Settings className="w-4 h-4" /> Personalisation &amp; Account
        </span>
        <h1 className="font-display text-[24px] sm:text-[26px] font-semibold text-white mt-1">
          <TextReveal text="Settings" />
        </h1>
      </GradientBorder>

      <SpotlightCard className="p-6 space-y-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-medium text-white">Profile &amp; Onboarding</div>
            <div className="text-xs text-[#A1A1AA]">
              {state.profile.displayName || 'Explorer'} · {state.profile.hoursPerWeek} hrs/week
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('onboarding')}
            className="rounded-xl border border-white/15 bg-[#070711]/80 px-3.5 py-2 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            Edit Onboarding
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div>
            <div className="font-medium text-white">Orbit AI Guided Introduction</div>
            <div className="text-xs text-[#A1A1AA]">
              Status: {(state.preferences.guidedTourStatus || 'not_started').replace('_', ' ')}
            </div>
          </div>
          <button
            type="button"
            onClick={() => startGuidedTour(true)}
            className="rounded-xl border border-purple-400/35 bg-purple-500/15 px-3.5 py-2 text-xs font-medium text-purple-200 hover:bg-purple-500/25 cursor-pointer"
          >
            Replay Guided Tour
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-white/10 cursor-pointer">
          <div>
            <div className="font-medium text-white">Save Orbit AI Conversation History</div>
            <div className="text-xs text-[#A1A1AA]">Store chat messages in your workspace</div>
          </div>
          <input
            type="checkbox"
            checked={state.preferences.saveOrbitHistory}
            onChange={(e) => updatePreferences({ saveOrbitHistory: e.target.checked })}
            className="accent-cyan-400 w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-white/10 cursor-pointer">
          <div>
            <div className="font-medium text-white">Orbit AI Voice Output</div>
            <div className="text-xs text-[#A1A1AA]">Read Orbit AI replies aloud when supported</div>
          </div>
          <input
            type="checkbox"
            checked={state.preferences.voiceOutputEnabled}
            onChange={(e) => updatePreferences({ voiceOutputEnabled: e.target.checked })}
            className="accent-cyan-400 w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-white/10 cursor-pointer">
          <div>
            <div className="font-medium text-white">Reduce Motion</div>
            <div className="text-xs text-[#A1A1AA]">Minimize animations across the interface</div>
          </div>
          <input
            type="checkbox"
            checked={state.preferences.reducedMotionOverride}
            onChange={(e) => updatePreferences({ reducedMotionOverride: e.target.checked })}
            className="accent-cyan-400 w-4 h-4"
          />
        </label>
      </SpotlightCard>

      <SpotlightCard className="p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-white">
            Session: {authUser?.mode === 'guest' ? 'Guest Browser Session' : authUser?.email || 'Local Account'}
          </div>
          <div className="text-xs text-[#A1A1AA]">Reset local data or sign out cleanly.</div>
        </div>
        <div className="flex items-center gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="rounded-xl border border-rose-500/40 px-3.5 py-2 text-xs text-rose-300 hover:bg-rose-500/10 cursor-pointer"
            >
              Reset Data
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                void resetAllUserData();
                setConfirmReset(false);
              }}
              className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Confirm Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-xl border border-white/15 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </SpotlightCard>
    </div>
  );
};
