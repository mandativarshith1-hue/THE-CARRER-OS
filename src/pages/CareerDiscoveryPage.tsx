import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Compass,
  Columns2,
  Loader2,
  Sparkles,
  Target,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { getAiSourceBadge } from '../lib/aiLabels';
import { requestCareerDiscovery } from '../lib/api';
import type { CareerMatch } from '../types/career';
import {
  AnimatedAccordion,
  AnimatedProgressBar,
  GradientBorder,
  MagneticButton,
  SpotlightCard,
  TextReveal,
  TiltCard,
} from '../components/effects';

export const CareerDiscoveryPage: React.FC = () => {
  const {
    state,
    setDiscoveryResult,
    toggleFavoriteCareer,
    selectPrimaryCareer,
    navigate,
  } = useCareerOS();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(
    state.selectedCareer?.id || state.discovery?.recommendations[0]?.id || null
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await requestCareerDiscovery(state.profile);
      setDiscoveryResult(result);
      if (result.recommendations[0]) {
        setActiveId(result.recommendations[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not run career discovery.');
    } finally {
      setLoading(false);
    }
  };

  const recommendations = state.discovery?.recommendations ?? [];
  const activeCareer: CareerMatch | undefined =
    recommendations.find((r) => r.id === activeId) ?? recommendations[0];

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 3
        ? [...prev, id]
        : [...prev.slice(1), id]
    );
  };

  const comparedCareers = recommendations.filter((r) => compareIds.includes(r.id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <GradientBorder innerClassName="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#06B6D4]">
            <Compass className="w-4 h-4" />
            Module 01 · Career Discovery
          </div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
            <TextReveal text="Discover Your Top 5 Career Paths" />
          </h1>
          <p className="text-[13.5px] sm:text-sm text-[#A1A1AA] max-w-2xl">
            Tailored to your background ({state.profile.stream.replace(/_/g, ' ')},{' '}
            {state.profile.hoursPerWeek} hrs/week). Recommendations explain why each role fits—not
            a personality diagnosis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!state.profile.onboardingCompleted && (
            <button
              type="button"
              onClick={() => navigate('onboarding')}
              className="rounded-xl border border-white/15 bg-[#101020] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-400/45 cursor-pointer"
            >
              Edit Profile First
            </button>
          )}
          <MagneticButton
            variant="primary"
            onClick={() => void handleAnalyze()}
            disabled={loading}
            className="rounded-xl px-5 py-3 text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing Profile...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {state.discovery ? 'Refresh Career Matches' : 'Generate Top 5 Matches'}
              </>
            )}
          </MagneticButton>
        </div>
      </GradientBorder>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {!state.discovery ? (
        <SpotlightCard className="p-8 sm:p-12 text-center space-y-4">
          <Compass className="w-10 h-10 text-[#06B6D4] mx-auto" />
          <h2 className="font-display text-xl font-semibold text-white">
            Ready to discover personalized career matches?
          </h2>
          <p className="text-sm text-[#A1A1AA] max-w-lg mx-auto">
            Click &ldquo;Generate Top 5 Matches&rdquo; to analyze your skills, interests, and goals
            {state.profile.interests.length > 0
              ? ` (${state.profile.interests.slice(0, 3).join(', ')})`
              : ''}.
          </p>
        </SpotlightCard>
      ) : (
        <>
          {/* Analysis Summary + Honest Source Mode Badge */}
          <SpotlightCard className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-300">
                Profile Synthesis
              </span>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full border ${
                  getAiSourceBadge(state.discovery.sourceMode).className
                }`}
              >
                {getAiSourceBadge(state.discovery.sourceMode).label}
              </span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{state.discovery.analysisSummary}</p>
            <p className="text-xs text-[#A1A1AA]">{state.discovery.disclaimer}</p>
          </SpotlightCard>

          {/* 5 Recommendations List + Selected Detail View */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {recommendations.map((rec, idx) => {
                const isSelectedGoal = state.selectedCareer?.id === rec.id;
                const isViewing = activeCareer?.id === rec.id;
                const isFav = state.favoriteCareerIds.includes(rec.id);
                const isComparing = compareIds.includes(rec.id);

                return (
                  <TiltCard
                    key={rec.id}
                    tiltLimit={5}
                    className={
                      isViewing
                        ? 'border-cyan-400/70 shadow-[0_0_26px_-8px_rgba(6,182,212,0.5)]'
                        : ''
                    }
                  >
                    <div className="p-4 space-y-3">
                      <button
                        type="button"
                        onClick={() => setActiveId(rec.id)}
                        className="w-full text-left cursor-pointer space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-mono text-cyan-300">
                              MATCH #{idx + 1} · {rec.matchScore}% FIT
                            </span>
                            <h3 className="font-display text-base font-semibold text-white mt-0.5">
                              {rec.title}
                            </h3>
                          </div>
                          {isSelectedGoal && (
                            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-0.5 text-[11px] text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> Active Goal
                            </span>
                          )}
                        </div>
                        <AnimatedProgressBar value={rec.matchScore} max={100} heightClassName="h-1" />
                        <p className="text-xs text-[#A1A1AA] line-clamp-2">{rec.tagline}</p>
                      </button>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleFavoriteCareer(rec.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            isFav ? 'text-amber-300' : 'text-[#A1A1AA] hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          {isFav ? 'Saved' : 'Save'}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCompare(rec.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            isComparing ? 'text-cyan-300' : 'text-[#A1A1AA] hover:text-white'
                          }`}
                        >
                          <Columns2 className="w-3.5 h-3.5" />
                          {isComparing ? 'Comparing' : 'Compare'}
                        </button>
                      </div>
                    </div>
                  </TiltCard>
                );
              })}
            </div>

            {/* Active Career Detail Panel */}
            {activeCareer && (
              <div className="lg:col-span-7">
                <GradientBorder innerClassName="p-6 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-mono text-cyan-300">
                        {activeCareer.matchScore}% PROFILE MATCH
                      </span>
                      <h2 className="font-display text-lg sm:text-[21px] font-semibold text-white mt-0.5">
                        {activeCareer.title}
                      </h2>
                      <p className="text-[13.5px] sm:text-sm text-slate-300 mt-1">{activeCareer.tagline}</p>
                    </div>

                    <MagneticButton
                      variant="primary"
                      onClick={() => {
                        selectPrimaryCareer(activeCareer);
                        navigate('roadmap');
                      }}
                      className="rounded-xl px-4 py-2.5 text-xs sm:text-sm"
                    >
                      <Target className="w-4 h-4" />
                      {state.selectedCareer?.id === activeCareer.id
                        ? 'Go to Roadmap'
                        : 'Select Career & Build Roadmap'}
                      <ArrowRight className="w-4 h-4" />
                    </MagneticButton>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-[#101020]/80 border border-white/10 p-4 space-y-2">
                      <div className="text-xs font-semibold text-emerald-300">
                        Skills You Already Bring
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(activeCareer.relevantSkillsUserHas.length
                          ? activeCareer.relevantSkillsUserHas
                          : ['Foundational curiosity']
                        ).map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#101020]/80 border border-white/10 p-4 space-y-2">
                      <div className="text-xs font-semibold text-cyan-300">Skills to Develop</div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeCareer.skillsToDevelop.map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-xs text-cyan-200"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <AnimatedAccordion
                    defaultOpenId="why-match"
                    allowMultiple
                    items={[
                      {
                        id: 'why-match',
                        badge: 'RATIONALE',
                        title: 'Why It Matches Your Background',
                        content: (
                          <p className="text-slate-200 leading-relaxed pt-2">
                            {activeCareer.whyItMatches}
                          </p>
                        ),
                      },
                      {
                        id: 'day-in-life',
                        badge: 'WORKFLOW',
                        title: 'Typical Responsibilities & Day-to-Day',
                        content: (
                          <div className="space-y-2 pt-2">
                            <p className="text-slate-300">{activeCareer.dayInLife}</p>
                            <ul className="list-disc list-inside space-y-1 text-slate-300">
                              {activeCareer.typicalResponsibilities.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        ),
                      },
                      {
                        id: 'progression',
                        badge: 'GROWTH',
                        title: 'Progression Path & Starter Projects',
                        content: (
                          <div className="grid sm:grid-cols-2 gap-3 pt-2">
                            <div className="rounded-xl bg-[#070711]/80 border border-white/10 p-3 space-y-1">
                              <div className="font-semibold text-white">Career Progression</div>
                              <p className="text-[#A1A1AA]">
                                {activeCareer.progressionPath.join(' → ')}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#070711]/80 border border-white/10 p-3 space-y-1">
                              <div className="font-semibold text-white">Suggested Starter Projects</div>
                              <p className="text-[#A1A1AA]">
                                {activeCareer.projectIdeas.join(' · ')}
                              </p>
                            </div>
                          </div>
                        ),
                      },
                    ]}
                  />

                  <p className="text-[11px] text-[#A1A1AA] border-t border-white/10 pt-3">
                    Note: {activeCareer.compensationNote}
                  </p>
                </GradientBorder>
              </div>
            )}
          </div>

          {/* Side-by-Side Comparison */}
          {comparedCareers.length >= 2 && (
            <SpotlightCard className="p-6 space-y-4 overflow-x-auto">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-white">
                  Career Comparison ({comparedCareers.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  Clear comparison
                </button>
              </div>
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-white/10 text-[#A1A1AA]">
                    <th className="py-2 pr-4">Dimension</th>
                    {comparedCareers.map((c) => (
                      <th key={c.id} className="py-2 pr-4 text-white font-semibold">
                        {c.title} ({c.matchScore}%)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-slate-300">
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-[#A1A1AA]">Key Skills Needed</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-2.5 pr-4">
                        {c.skillsToDevelop.join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-[#A1A1AA]">Learning Path</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-2.5 pr-4">
                        {c.learningRequirements}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-[#A1A1AA]">Progression</td>
                    {comparedCareers.map((c) => (
                      <td key={c.id} className="py-2.5 pr-4">
                        {c.progressionPath.join(' → ')}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </SpotlightCard>
          )}
        </>
      )}
    </div>
  );
};
