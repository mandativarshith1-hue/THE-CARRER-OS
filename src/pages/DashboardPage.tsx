import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  FolderKanban,
  GraduationCap,
  Map,
  Radar,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { CURATED_OPPORTUNITIES } from '../lib/defaults';
import { computeCareerReadiness, computeLevelFromXP } from '../lib/readiness';
import type { AppRoute } from '../types/career';
import {
  AnimatedProgressBar,
  GradientBorder,
  MagneticButton,
  SpotlightCard,
  TextReveal,
  TiltCard,
} from '../components/effects';

export const DashboardPage: React.FC = () => {
  const { state, navigate, toggleRoadmapTask, setOrbitOpen } = useCareerOS();

  const readiness = computeCareerReadiness(state);
  const levelInfo = computeLevelFromXP(state.progress.xp);
  const tasks = state.roadmap?.tasks ?? [];
  const completedTasks = tasks.filter((t) => t.completed).length;
  const roadmapPct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 4);
  const unlockedBadges = state.progress.badges.filter((b) => Boolean(b.unlockedAt));
  const activeProjects = state.projects.filter((p) => p.status !== 'completed');

  const avgSkillProgress =
    state.skills.length > 0
      ? Math.round(state.skills.reduce((sum, s) => sum + s.progress, 0) / state.skills.length)
      : 0;

  const recommendedOpps = CURATED_OPPORTUNITIES.filter(
    (opp) => !opp.isExampleListing && opp.streams.includes(state.profile.stream)
  ).slice(0, 3);

  let nextAction: { title: string; desc: string; cta: string; route: AppRoute } = {
    title: 'Complete Guided Onboarding',
    desc: 'Tell CareerOS about your education, interests, and weekly hours so Orbit AI can tailor everything.',
    cta: 'Start Onboarding',
    route: 'onboarding',
  };
  if (state.profile.onboardingCompleted && !state.selectedCareer) {
    nextAction = {
      title: 'Discover & Choose Your Career Goal',
      desc: 'Run AI Career Discovery to compare your top 5 personalized career matches.',
      cta: 'Open Career Discovery',
      route: 'discovery',
    };
  } else if (state.selectedCareer && !state.roadmap) {
    nextAction = {
      title: `Generate Roadmap for ${state.selectedCareer.title}`,
      desc: 'Turn your selected goal into realistic daily, weekly, and monthly milestones.',
      cta: 'Build Smart Roadmap',
      route: 'roadmap',
    };
  } else if (pendingTasks.length > 0) {
    nextAction = {
      title: `Next Task: ${pendingTasks[0].title}`,
      desc: `${pendingTasks[0].estimatedMinutes} min · ${pendingTasks[0].phase}`,
      cta: 'View Roadmap',
      route: 'roadmap',
    };
  }

  return (
    <div className="space-y-6">
      {/* Personalised Greeting & Next Recommended Action */}
      <GradientBorder innerClassName="p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#A855F7]/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs font-medium text-[#06B6D4]">
              <span>Career Command Center</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Flame className="w-3.5 h-3.5" /> {state.progress.streakDays}d streak
              </span>
              <span>·</span>
              <span className="text-purple-300">Lv.{levelInfo.level} {levelInfo.title}</span>
            </div>
            <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
              <TextReveal text={`Welcome, ${state.profile.displayName || 'Explorer'}`} />
            </h1>
            <p className="text-[13.5px] sm:text-sm text-slate-300 max-w-2xl">
              {state.selectedCareer
                ? `Active target: ${state.selectedCareer.title} · Calibrated for ${state.profile.hoursPerWeek} hrs/week.`
                : 'Your personal career workspace is ready. Follow the next recommended step below to unlock your roadmap.'}
            </p>
          </div>

          <div className="rounded-2xl border border-cyan-400/35 bg-[#070711]/85 p-4 lg:max-w-sm w-full space-y-2.5 shadow-[0_0_28px_-10px_rgba(6,182,212,0.4)]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-semibold">
              Next Recommended Action
            </div>
            <div className="text-sm font-semibold text-white">{nextAction.title}</div>
            <p className="text-xs text-[#A1A1AA]">{nextAction.desc}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <MagneticButton
                variant="primary"
                onClick={() => navigate(nextAction.route)}
                className="rounded-xl px-3.5 py-2 text-xs"
              >
                <span>{nextAction.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </MagneticButton>
              <button
                type="button"
                onClick={() => setOrbitOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101020] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Ask Orbit
              </button>
            </div>
          </div>
        </div>
      </GradientBorder>

      {/* Onboarding Prompt if incomplete */}
      {!state.profile.onboardingCompleted && (
        <SpotlightCard className="p-5 border-purple-500/40 bg-[#A855F7]/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Compass className="w-6 h-6 text-purple-300 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Start with 2-minute Guided Onboarding
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Calibrate your academic background, weekly schedule, and interests so Career
                  Discovery and Orbit AI tailor everything to you.
                </p>
              </div>
            </div>
            <MagneticButton
              variant="primary"
              onClick={() => navigate('onboarding')}
              className="shrink-0 rounded-xl px-4 py-2 text-xs"
            >
              Launch Onboarding
            </MagneticButton>
          </div>
        </SpotlightCard>
      )}

      {/* Profile Overview & Career Goal Row */}
      <div className="grid md:grid-cols-2 gap-4">
        <TiltCard className="h-full">
          <div className="p-5 flex flex-col justify-between gap-3 h-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Profile Overview
                </span>
                <h2 className="font-display text-[16px] sm:text-[17px] font-semibold text-white mt-1">
                  {state.profile.displayName || 'Explorer'}
                </h2>
                <p className="text-xs text-[#A1A1AA] capitalize mt-0.5">
                  {state.profile.educationLevel.replace(/_/g, ' ')} ·{' '}
                  {state.profile.stream.replace(/_/g, ' ')} · {state.profile.hoursPerWeek} hrs/wk
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('onboarding')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                Edit Profile →
              </button>
            </div>
            {state.profile.interests.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {state.profile.interests.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full border border-purple-400/30 bg-purple-500/10 text-[11px] text-purple-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </TiltCard>

        <TiltCard className="h-full">
          <div className="p-5 flex flex-col justify-between gap-3 h-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" /> Career Goal
                </span>
                <h2 className="font-display text-[16px] sm:text-[17px] font-semibold text-white mt-1">
                  {state.selectedCareer ? state.selectedCareer.title : 'No Primary Goal Selected'}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5 line-clamp-2">
                  {state.selectedCareer
                    ? state.selectedCareer.tagline
                    : 'Run Career Discovery to compare your top 5 personalized tracks.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('discovery')}
                className="text-xs text-cyan-300 hover:underline shrink-0 cursor-pointer"
              >
                {state.selectedCareer ? 'Explore Paths →' : 'Discover →'}
              </button>
            </div>
            {state.selectedCareer && (
              <div className="flex items-center gap-2 text-xs text-emerald-300 font-mono">
                <span>{state.selectedCareer.matchScore}% Profile Match</span>
              </div>
            )}
          </div>
        </TiltCard>
      </div>

      {/* Top 4 KPI TiltCards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <TiltCard className="cursor-pointer" onClick={() => navigate('progress')}>
          <div className="p-5 space-y-2.5">
            <div className="text-xs text-[#A1A1AA]">Career Readiness Index</div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl sm:text-[26px] font-semibold text-white">
                {readiness.totalScore}%
              </span>
              <span className="text-xs text-cyan-300">transparent score</span>
            </div>
            <AnimatedProgressBar value={readiness.totalScore} max={100} heightClassName="h-1.5" />
          </div>
        </TiltCard>

        <TiltCard className="cursor-pointer" onClick={() => navigate('roadmap')}>
          <div className="p-5 space-y-2">
            <div className="text-xs text-[#A1A1AA] flex items-center justify-between">
              <span>Roadmap Progress</span>
              <Map className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <div className="font-display text-2xl sm:text-[26px] font-semibold text-white">
              {tasks.length > 0 ? `${completedTasks}/${tasks.length}` : '—'}
            </div>
            <AnimatedProgressBar value={roadmapPct} max={100} heightClassName="h-1.5" />
            <div className="text-[11px] text-[#A1A1AA]">
              {tasks.length > 0 ? `${roadmapPct}% tasks complete` : 'Generate your roadmap'}
            </div>
          </div>
        </TiltCard>

        <TiltCard className="cursor-pointer" onClick={() => navigate('skills')}>
          <div className="p-5 space-y-2">
            <div className="text-xs text-[#A1A1AA] flex items-center justify-between">
              <span>Skill Progress</span>
              <GraduationCap className="w-4 h-4 text-[#A855F7]" />
            </div>
            <div className="font-display text-2xl sm:text-[26px] font-semibold text-white">
              {state.skills.length}
            </div>
            <AnimatedProgressBar value={avgSkillProgress} max={100} heightClassName="h-1.5" />
            <div className="text-[11px] text-[#A1A1AA]">
              {state.skills.length > 0
                ? `${avgSkillProgress}% avg · ${state.skills.filter((s) => s.lessonsCompleted > 0).length} practiced`
                : 'Add skills in Skill Studio'}
            </div>
          </div>
        </TiltCard>

        <TiltCard className="cursor-pointer" onClick={() => navigate('progress')}>
          <div className="p-5 space-y-2">
            <div className="text-xs text-[#A1A1AA] flex items-center justify-between">
              <span>Level &amp; XP</span>
              <Award className="w-4 h-4 text-amber-400" />
            </div>
            <div className="font-display text-2xl sm:text-[26px] font-semibold text-white">
              Lv.{levelInfo.level}
            </div>
            <AnimatedProgressBar value={levelInfo.progressPercent} max={100} heightClassName="h-1.5" />
            <div className="text-[11px] text-cyan-300">
              {state.progress.xp} XP · {unlockedBadges.length} badges
            </div>
          </div>
        </TiltCard>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Upcoming Tasks & Active Projects */}
        <div className="lg:col-span-7 space-y-6">
          <SpotlightCard className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-white">
                Upcoming Focus Tasks
              </h2>
              <button
                type="button"
                onClick={() => navigate('roadmap')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                Open full roadmap →
              </button>
            </div>

            {pendingTasks.length > 0 ? (
              <div className="space-y-2.5">
                {pendingTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleRoadmapTask(task.id)}
                    className="w-full flex items-start gap-3 rounded-xl border border-white/10 bg-[#070711]/75 hover:border-cyan-400/50 p-3.5 text-left transition-colors cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white">{task.title}</div>
                      <div className="text-xs text-[#A1A1AA] mt-0.5">
                        {task.frequency} · {task.estimatedMinutes} min ·{' '}
                        <span className="text-cyan-300 font-mono">+{task.xpReward} XP</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 p-6 text-center space-y-2">
                <p className="text-sm text-slate-300">No pending roadmap tasks yet.</p>
                <button
                  type="button"
                  onClick={() => navigate(state.selectedCareer ? 'roadmap' : 'discovery')}
                  className="text-xs font-semibold text-cyan-300 hover:underline cursor-pointer"
                >
                  {state.selectedCareer ? 'Generate your roadmap →' : 'Choose a career goal first →'}
                </button>
              </div>
            )}
          </SpotlightCard>

          {/* Active Projects */}
          <SpotlightCard className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-[#A855F7]" />
                Active Projects
              </h2>
              <button
                type="button"
                onClick={() => navigate('projects')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                Open Project Studio →
              </button>
            </div>
            {activeProjects.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {activeProjects.slice(0, 2).map((proj) => {
                  const doneCount = proj.steps.filter((s) => s.done).length;
                  const projPct =
                    proj.steps.length > 0 ? Math.round((doneCount / proj.steps.length) * 100) : 0;
                  return (
                    <div
                      key={proj.id}
                      className="rounded-xl border border-white/10 bg-[#070711]/75 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {proj.title}
                        </span>
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#A855F7]/20 text-purple-200 border border-purple-400/30">
                          {proj.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA] line-clamp-2">{proj.description}</p>
                      <AnimatedProgressBar value={projPct} max={100} heightClassName="h-1.5" />
                      <div className="text-[11px] text-cyan-300 font-mono">
                        {doneCount}/{proj.steps.length} steps complete
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 p-5 text-center space-y-2">
                <p className="text-sm text-slate-300">No active portfolio projects yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('projects')}
                  className="text-xs font-semibold text-cyan-300 hover:underline cursor-pointer"
                >
                  Generate AI project ideas →
                </button>
              </div>
            )}
          </SpotlightCard>
        </div>

        {/* Right: Weekly Activity, Opportunities, Achievements, Orbit AI */}
        <div className="lg:col-span-5 space-y-6">
          <SpotlightCard className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-white mb-4">
              Weekly Activity
            </h2>
            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {state.progress.weeklyActivity.map((item) => {
                const heightPct = Math.min(100, Math.max(12, item.actions * 25));
                return (
                  <div key={item.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full max-w-[26px] rounded-t-lg bg-gradient-to-t from-[#A855F7] via-[#3B82F6] to-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.35)] transition-all"
                      style={{ height: `${item.actions === 0 ? 10 : heightPct}%` }}
                      title={`${item.day}: ${item.actions} tracked actions`}
                    />
                    <span className="text-[11px] font-mono text-[#A1A1AA]">{item.day}</span>
                  </div>
                );
              })}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Radar className="w-4 h-4 text-[#06B6D4]" />
                Recommended Opportunities
              </h2>
              <button
                type="button"
                onClick={() => navigate('opportunities')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                Explore all →
              </button>
            </div>
            <div className="space-y-2.5">
              {recommendedOpps.map((opp) => (
                <div
                  key={opp.id}
                  className="rounded-xl border border-white/10 bg-[#070711]/75 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{opp.title}</span>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                      {opp.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {opp.organization} · {opp.location}
                  </p>
                </div>
              ))}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-semibold text-white">
                Achievements &amp; Orbit AI
              </h2>
              <button
                type="button"
                onClick={() => navigate('progress')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                All badges →
              </button>
            </div>
            {unlockedBadges.length > 0 ? (
              <div className="flex flex-wrap gap-2 mb-4">
                {unlockedBadges.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-xs text-amber-200"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    {b.title}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#A1A1AA] mb-4">
                Complete onboarding, select a career, or finish a task to unlock your first badge.
              </p>
            )}

            <button
              type="button"
              onClick={() => setOrbitOpen(true)}
              className="w-full rounded-xl border border-purple-400/35 bg-gradient-to-r from-[#A855F7]/15 via-[#EC4899]/10 to-[#06B6D4]/15 hover:border-cyan-400/60 px-4 py-2.5 text-xs font-semibold text-white flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#06B6D4]" />
                Chat with Orbit AI Mentor
              </span>
              <span className="font-mono text-cyan-300">Open →</span>
            </button>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
};
