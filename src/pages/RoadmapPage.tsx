import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Map,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { getAiSourceBadge } from '../lib/aiLabels';
import { requestCareerRoadmap } from '../lib/api';
import { RoadmapTopicPanel, type SelectedRoadmapTopic } from '../components/RoadmapTopicPanel';
import type { TaskFrequency } from '../types/career';
import {
  AnimatedAccordion,
  AnimatedProgressBar,
  GradientBorder,
  LiquidNav,
  MagneticButton,
  SpotlightCard,
  TextReveal,
} from '../components/effects';

export const RoadmapPage: React.FC = () => {
  const {
    state,
    navigate,
    setCareerRoadmap,
    toggleRoadmapTask,
    addCustomRoadmapTask,
    setOrbitOpen,
  } = useCareerOS();

  const [hours, setHours] = useState<number>(state.profile.hoursPerWeek || 8);
  const [filter, setFilter] = useState<'all' | TaskFrequency>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<SelectedRoadmapTopic | null>(null);

  const targetCareer = state.selectedCareer?.title || '';

  const skillLevelForCareer = useMemo(() => {
    const firstSkill = state.skills[0];
    return firstSkill?.level || 'beginner';
  }, [state.skills]);

  const liveSelectedTopic = useMemo<SelectedRoadmapTopic | null>(() => {
    if (!selectedTopic) return null;
    if (selectedTopic.kind === 'task') {
      const task = state.roadmap?.tasks.find((t) => t.id === selectedTopic.id);
      if (task) {
        return {
          ...selectedTopic,
          completed: task.completed,
        };
      }
    }
    if (selectedTopic.kind === 'milestone') {
      const linked = (state.roadmap?.tasks || []).filter(
        (t) =>
          t.phase.toLowerCase().includes(selectedTopic.title.toLowerCase()) ||
          t.title.toLowerCase().includes(selectedTopic.title.toLowerCase())
      );
      if (linked.length > 0) {
        return {
          ...selectedTopic,
          completed: linked.every((t) => t.completed),
        };
      }
    }
    return selectedTopic;
  }, [selectedTopic, state.roadmap?.tasks]);

  const handleToggleTopicCompleted = () => {
    if (!liveSelectedTopic) return;
    if (liveSelectedTopic.kind === 'task') {
      toggleRoadmapTask(liveSelectedTopic.id);
      return;
    }

    const tasks = state.roadmap?.tasks || [];
    const linked = tasks.filter(
      (t) =>
        t.phase.toLowerCase().includes(liveSelectedTopic.title.toLowerCase()) ||
        t.title.toLowerCase().includes(liveSelectedTopic.title.toLowerCase())
    );

    if (linked.length > 0) {
      const targetCompleted = !linked.every((t) => t.completed);
      for (const task of linked) {
        if (task.completed !== targetCompleted) {
          toggleRoadmapTask(task.id);
        }
      }
    } else if (!liveSelectedTopic.completed) {
      addCustomRoadmapTask({
        title: `Complete Milestone: ${liveSelectedTopic.title}`,
        description: liveSelectedTopic.description || 'Milestone learning study completed',
        frequency: 'weekly',
        estimatedMinutes: 45,
        skillTag: liveSelectedTopic.skillTag || 'Milestone',
      });
      setSelectedTopic((prev) => (prev ? { ...prev, completed: true } : prev));
    }
  };

  const handleGenerate = async () => {
    if (!targetCareer) return;
    setLoading(true);
    setError(null);
    try {
      const roadmap = await requestCareerRoadmap({
        careerTitle: targetCareer,
        hoursPerWeek: hours,
        profile: state.profile,
      });
      setCareerRoadmap(roadmap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate roadmap right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    addCustomRoadmapTask({
      title: customTitle.trim(),
      description: 'Custom focus action added from your roadmap.',
      frequency: 'weekly',
      estimatedMinutes: 30,
      skillTag: targetCareer || 'Focus',
    });
    setCustomTitle('');
  };

  const tasks = state.roadmap?.tasks ?? [];
  const filteredTasks = filter === 'all' ? tasks : tasks.filter((t) => t.frequency === filter);
  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  if (!state.selectedCareer) {
    return (
      <SpotlightCard className="p-8 sm:p-12 text-center space-y-4">
        <Map className="w-10 h-10 text-[#06B6D4] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          <TextReveal text="Select a Primary Career Goal First" />
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
          Head to Career Discovery to review your top 5 matches and pick the career path you want a
          personalized roadmap for.
        </p>
        <MagneticButton
          variant="primary"
          onClick={() => navigate('discovery')}
          className="rounded-xl px-5 py-2.5 text-sm"
        >
          Open Career Discovery
        </MagneticButton>
      </SpotlightCard>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <GradientBorder innerClassName="p-6 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#06B6D4]">
              <Map className="w-4 h-4" />
              Module 02 · Smart Career Roadmap
            </div>
            <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white mt-1 leading-tight">
              <TextReveal text={state.selectedCareer.title} />
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#101020]/80 px-3 py-2 text-xs text-slate-200">
              <Clock className="w-3.5 h-3.5 text-[#06B6D4]" />
              <span>Hours/wk:</span>
              <input
                type="number"
                min={2}
                max={45}
                value={hours}
                onChange={(e) => setHours(Math.min(45, Math.max(2, Number(e.target.value) || 8)))}
                className="w-12 bg-transparent font-mono text-cyan-300 focus:outline-none text-right"
              />
            </label>

            <MagneticButton
              variant="primary"
              onClick={() => void handleGenerate()}
              disabled={loading}
              className="rounded-xl px-4 py-2.5 text-xs sm:text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Building Roadmap...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  {state.roadmap ? 'Regenerate / Adapt' : 'Generate Roadmap'}
                </>
              )}
            </MagneticButton>
          </div>
        </div>

        {state.roadmap && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">
                {completedCount} of {tasks.length} tasks complete · Est.{' '}
                {state.roadmap.estimatedDuration}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border ${
                  getAiSourceBadge(state.roadmap.sourceMode).className
                }`}
              >
                {getAiSourceBadge(state.roadmap.sourceMode).label}
              </span>
            </div>
            <AnimatedProgressBar value={pct} max={100} showPercentage />
            <p className="text-sm text-slate-300 pt-1">{state.roadmap.overview}</p>
          </div>
        )}
      </GradientBorder>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {!state.roadmap ? (
        <SpotlightCard className="p-8 text-center space-y-4">
          <Sparkles className="w-9 h-9 text-[#06B6D4] mx-auto" />
          <h2 className="font-display text-xl font-semibold text-white">
            Generate Your Personalized Roadmap
          </h2>
          <p className="text-sm text-[#A1A1AA] max-w-lg mx-auto">
            CareerOS will structure realistic daily, weekly, and monthly milestones around your{' '}
            {hours} hours/week availability.
          </p>
        </SpotlightCard>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Milestones Timeline using AnimatedAccordion */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Milestones Timeline</h2>
            {state.roadmap.milestones.length > 0 ? (
              <AnimatedAccordion
                allowMultiple
                defaultOpenId={state.roadmap.milestones[0]?.id}
                items={state.roadmap.milestones.map((ms, i) => ({
                  id: ms.id,
                  badge: `PHASE 0${i + 1}`,
                  title: ms.title,
                  subtitle: ms.timeframe,
                  content: (
                    <div className="space-y-3 pt-2">
                      <ul className="list-disc list-inside text-xs text-slate-300 space-y-1.5">
                        {ms.objectives.map((obj) => (
                          <li key={obj}>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedTopic({
                                  kind: 'milestone',
                                  id: `${ms.id}-${obj}`,
                                  title: obj,
                                  description: `Part of milestone: ${ms.title} (${ms.timeframe})`,
                                  phase: ms.title,
                                  skillTag: ms.requiredSkills[0] || ms.title,
                                  objectives: ms.objectives,
                                  suggestedProject: ms.suggestedProject,
                                  completed: false,
                                })
                              }
                              className="text-left hover:text-cyan-300 transition-colors cursor-pointer underline-offset-2 hover:underline"
                            >
                              {obj}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-2 border-t border-white/10 text-xs text-[#A1A1AA] space-y-2">
                        <div>
                          <strong className="text-slate-200">Checkpoint:</strong> {ms.assessment}
                        </div>
                        {ms.suggestedProject && (
                          <div>
                            <strong className="text-cyan-300">Suggested Build:</strong>{' '}
                            {ms.suggestedProject}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const linked = (state.roadmap?.tasks || []).filter(
                              (t) =>
                                t.phase.toLowerCase().includes(ms.title.toLowerCase()) ||
                                t.title.toLowerCase().includes(ms.title.toLowerCase())
                            );
                            setSelectedTopic({
                              kind: 'milestone',
                              id: ms.id,
                              title: ms.title,
                              description: ms.assessment,
                              phase: ms.timeframe,
                              skillTag: ms.requiredSkills[0] || ms.title,
                              objectives: ms.objectives,
                              suggestedProject: ms.suggestedProject,
                              completed:
                                linked.length > 0 ? linked.every((t) => t.completed) : false,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1.5 text-[11.5px] font-medium text-cyan-200 transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Open Topic Guide &amp; Videos
                        </button>
                      </div>
                    </div>
                  ),
                }))}
              />
            ) : (
              <SpotlightCard className="p-5 text-xs text-[#A1A1AA]">
                No phased milestones yet. Click Regenerate / Adapt above to generate a structured
                milestone timeline.
              </SpotlightCard>
            )}
          </div>

          {/* Tasks Checklist */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-white">Action Tasks</h2>
              <LiquidNav
                items={[
                  { id: 'all', label: 'All' },
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ]}
                activeId={filter}
                onSelect={(id) => setFilter(id as 'all' | TaskFrequency)}
                ariaLabel="Filter roadmap tasks by frequency"
              />
            </div>

            <form onSubmit={handleAddCustom} className="flex gap-2">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Add a custom study task..."
                className="input-cosmic flex-1 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </form>

            <div className="space-y-2.5">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`w-full flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                    task.completed
                      ? 'border-emerald-500/35 bg-emerald-950/20'
                      : 'border-white/10 bg-[#101020]/75 hover:border-cyan-400/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleRoadmapTask(task.id)}
                    className="shrink-0 mt-0.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
                    aria-label={
                      task.completed
                        ? `Mark "${task.title}" incomplete`
                        : `Mark "${task.title}" completed`
                    }
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-500 hover:text-cyan-300 transition-colors" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTopic({
                        kind: 'task',
                        id: task.id,
                        title: task.title,
                        description: task.description,
                        phase: task.phase,
                        skillTag: task.skillTag,
                        estimatedMinutes: task.estimatedMinutes,
                        completed: task.completed,
                      })
                    }
                    className="flex-1 min-w-0 text-left cursor-pointer focus:outline-none"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          task.completed ? 'line-through text-slate-400' : 'text-white'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span className="text-[11px] font-mono text-cyan-300">+{task.xpReward} XP</span>
                    </div>
                    {task.description && (
                      <p className="text-xs text-[#A1A1AA] mt-1">{task.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#A1A1AA]">
                      <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 capitalize">
                        {task.frequency}
                      </span>
                      <span>{task.estimatedMinutes} min</span>
                      <span>{task.phase}</span>
                      <span className="ml-auto inline-flex items-center gap-1 text-cyan-300 font-medium">
                        <BookOpen className="w-3 h-3" />
                        Study Resources →
                      </span>
                    </div>
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setOrbitOpen(true)}
                className="text-xs text-cyan-300 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Need help breaking down a task? Ask Orbit AI →
              </button>
            </div>
          </div>
        </div>
      )}

      <RoadmapTopicPanel
        topic={liveSelectedTopic}
        careerTitle={targetCareer || undefined}
        skillLevel={skillLevelForCareer}
        onClose={() => setSelectedTopic(null)}
        onToggleCompleted={handleToggleTopicCompleted}
        onAskOrbit={() => {
          setSelectedTopic(null);
          setOrbitOpen(true);
        }}
      />
    </div>
  );
};
