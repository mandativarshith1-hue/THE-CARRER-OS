import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { getAiSourceBadge } from '../lib/aiLabels';
import { requestProjectIdeas } from '../lib/api';
import type { AISourceMode, CareerProject, ProjectStatus } from '../types/career';
import {
  AnimatedProgressBar,
  GradientBorder,
  LiquidNav,
  MagneticButton,
  SpotlightCard,
  TextReveal,
  TiltCard,
} from '../components/effects';

interface GeneratedIdea {
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedHours: number;
  requiredSkills: string[];
  techOrToolsStack: string[];
  steps: string[];
}

const DIFFICULTY_STYLES: Record<string, string> = {
  beginner: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200',
  intermediate: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-200',
  advanced: 'border-purple-500/35 bg-purple-500/15 text-purple-200',
};

export const ProjectsPage: React.FC = () => {
  const { state, addProject, updateProject, deleteProject, navigate, setOrbitOpen } = useCareerOS();

  const [viewMode, setViewMode] = useState<'workspace' | 'showcase'>('workspace');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    state.projects[0]?.id || null
  );

  // AI Idea Generator State
  const [ideas, setIdeas] = useState<GeneratedIdea[]>([]);
  const [ideasSource, setIdeasSource] = useState<AISourceMode | null>(null);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);

  // Create Custom Project State
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [newHours, setNewHours] = useState(8);
  const [newStackCsv, setNewStackCsv] = useState('');

  // Detail Studio Step Adder
  const [newStepTitle, setNewStepTitle] = useState('');

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'all') return state.projects;
    return state.projects.filter((p) => p.status === statusFilter);
  }, [state.projects, statusFilter]);

  const activeProject: CareerProject | undefined =
    state.projects.find((p) => p.id === selectedProjectId) ?? filteredProjects[0] ?? state.projects[0];

  const completedProjects = useMemo(
    () => state.projects.filter((p) => p.status === 'completed'),
    [state.projects]
  );

  const handleGenerateIdeas = async () => {
    setIdeasLoading(true);
    setIdeasError(null);
    try {
      const skillsPool = Array.from(
        new Set([
          ...state.skills.map((s) => s.name),
          ...state.profile.currentSkills,
          ...(state.selectedCareer?.skillsToDevelop ?? []),
        ])
      ).slice(0, 8);

      const res = await requestProjectIdeas({
        careerTitle: state.selectedCareer?.title || 'Career Explorer',
        skills: skillsPool,
        stream: state.profile.stream,
      });
      setIdeas(res.ideas);
      setIdeasSource(res.sourceMode);
    } catch (err) {
      setIdeasError(err instanceof Error ? err.message : 'Unable to generate project ideas right now.');
    } finally {
      setIdeasLoading(false);
    }
  };

  const handleSaveIdea = (idea: GeneratedIdea) => {
    addProject({
      title: idea.title,
      description: idea.description,
      difficulty: idea.difficulty,
      estimatedHours: idea.estimatedHours,
      requiredSkills: idea.requiredSkills,
      techOrToolsStack: idea.techOrToolsStack,
      steps: idea.steps.map((s, idx) => ({
        id: `step-${Date.now()}-${idx}`,
        title: s,
        done: false,
      })),
      status: 'planned',
      notes: '',
      portfolioSummary: '',
    });
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const stack = newStackCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    addProject({
      title: newTitle.trim(),
      description:
        newDesc.trim() ||
        `Practical portfolio build aligned with ${state.selectedCareer?.title || 'your career goals'}.`,
      difficulty: newDifficulty,
      estimatedHours: Math.max(1, Math.min(200, newHours || 8)),
      requiredSkills: state.selectedCareer?.skillsToDevelop.slice(0, 3) || [],
      techOrToolsStack: stack,
      steps: [
        { id: `step-${Date.now()}-1`, title: 'Define scope, success criteria, and deliverables', done: false },
        { id: `step-${Date.now()}-2`, title: 'Build initial working prototype / draft', done: false },
        { id: `step-${Date.now()}-3`, title: 'Test, document learnings, and write portfolio summary', done: false },
      ],
      status: 'planned',
      notes: '',
      portfolioSummary: '',
    });
    setNewTitle('');
    setNewDesc('');
    setNewStackCsv('');
    setShowCreateForm(false);
  };

  const handleToggleStep = (project: CareerProject, stepId: string) => {
    const updatedSteps = project.steps.map((s) =>
      s.id === stepId ? { ...s, done: !s.done } : s
    );
    updateProject(project.id, { steps: updatedSteps });
  };

  const handleAddStep = (e: React.FormEvent, project: CareerProject) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    updateProject(project.id, {
      steps: [
        ...project.steps,
        { id: `step-${Date.now()}`, title: newStepTitle.trim(), done: false },
      ],
    });
    setNewStepTitle('');
  };

  const handleRemoveStep = (project: CareerProject, stepId: string) => {
    updateProject(project.id, {
      steps: project.steps.filter((s) => s.id !== stepId),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <GradientBorder innerClassName="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#06B6D4]">
            <FolderKanban className="w-4 h-4" />
            Module 04 · Project Studio
          </div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
            <TextReveal text="Build Practical Portfolio Projects" />
          </h1>
          <p className="text-[13.5px] sm:text-sm text-[#A1A1AA] max-w-2xl">
            Generate career-aligned project ideas, break them into actionable steps, log notes,
            and showcase completed artifacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LiquidNav
            items={[
              { id: 'workspace', label: `Studio (${state.projects.length})` },
              { id: 'showcase', label: `Showcase (${completedProjects.length})` },
            ]}
            activeId={viewMode}
            onSelect={(id) => setViewMode(id as 'workspace' | 'showcase')}
            ariaLabel="Project studio view mode"
          />

          <MagneticButton
            variant="primary"
            onClick={() => void handleGenerateIdeas()}
            disabled={ideasLoading}
            className="rounded-xl px-4 py-2.5 text-xs sm:text-sm"
          >
            {ideasLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Ideas...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate AI Project Ideas
              </>
            )}
          </MagneticButton>
        </div>
      </GradientBorder>

      {ideasError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{ideasError}</span>
        </div>
      )}

      {/* AI Generated Ideas Shelf */}
      {ideas.length > 0 && (
        <GradientBorder innerClassName="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Suggested Projects {state.selectedCareer ? `for ${state.selectedCareer.title}` : ''}
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                Save any idea to your Studio Workspace as &ldquo;Planned&rdquo; to track real execution.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {ideasSource && (
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full border ${
                    getAiSourceBadge(ideasSource).className
                  }`}
                >
                  {getAiSourceBadge(ideasSource).label}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIdeas([])}
                className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {ideas.map((idea) => {
              const alreadySaved = state.projects.some(
                (p) => p.title.toLowerCase() === idea.title.toLowerCase()
              );
              return (
                <TiltCard key={idea.title} tiltLimit={6} className="h-full">
                  <div className="p-4 flex flex-col justify-between gap-3 h-full">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] uppercase px-2 py-0.5 rounded-full border ${
                            DIFFICULTY_STYLES[idea.difficulty] || DIFFICULTY_STYLES.beginner
                          }`}
                        >
                          {idea.difficulty}
                        </span>
                        <span className="text-[11px] font-mono text-[#A1A1AA] flex items-center gap-1">
                          <Clock className="w-3 h-3" /> ~{idea.estimatedHours}h
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-white">{idea.title}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{idea.description}</p>
                      <div className="flex flex-wrap gap-1">
                        {idea.techOrToolsStack.map((tool) => (
                          <span
                            key={tool}
                            className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-cyan-200"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={alreadySaved}
                      onClick={() => handleSaveIdea(idea)}
                      className={`w-full rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        alreadySaved
                          ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                          : 'border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100'
                      }`}
                    >
                      {alreadySaved ? 'Saved in Studio' : '+ Save to Studio'}
                    </button>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </GradientBorder>
      )}

      {viewMode === 'showcase' ? (
        /* Portfolio Showcase Tab */
        <SpotlightCard className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                Completed Portfolio Showcase
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Only projects you have genuinely marked &ldquo;Completed&rdquo; appear in your showcase.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('workspace')}
              className="text-xs text-cyan-300 hover:underline cursor-pointer"
            >
              Back to Workspace →
            </button>
          </div>

          {completedProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center space-y-2">
              <p className="text-sm text-slate-300">No completed projects yet.</p>
              <p className="text-xs text-[#A1A1AA]">
                Work through a project&apos;s step checklist and mark it Completed to feature it here.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {completedProjects.map((proj) => (
                <TiltCard key={proj.id} className="border-emerald-500/35">
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                          Completed Artifact
                        </span>
                        <h3 className="font-display text-lg font-bold text-white mt-1.5">
                          {proj.title}
                        </h3>
                      </div>
                      <span className="text-xs font-mono text-[#A1A1AA]">{proj.estimatedHours}h</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {proj.portfolioSummary.trim() || proj.description}
                    </p>
                    {proj.techOrToolsStack.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {proj.techOrToolsStack.map((t) => (
                          <span key={t} className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[11px] text-cyan-200">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="text-[11px] text-[#A1A1AA] pt-2 border-t border-white/10">
                      {proj.steps.filter((s) => s.done).length}/{proj.steps.length} steps completed
                    </div>
                  </div>
                </TiltCard>
              ))}
            </div>
          )}
        </SpotlightCard>
      ) : (
        /* Studio Workspace Tab */
        <div className="space-y-5">
          {/* Toolbar + Custom Project Creator */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LiquidNav
              items={[
                { id: 'all', label: 'All' },
                { id: 'planned', label: 'Planned' },
                { id: 'in_progress', label: 'In Progress' },
                { id: 'completed', label: 'Completed' },
              ]}
              activeId={statusFilter}
              onSelect={(id) => setStatusFilter(id as 'all' | ProjectStatus)}
              ariaLabel="Filter projects by status"
            />

            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101020]/85 hover:border-cyan-400/50 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#06B6D4]" />
              {showCreateForm ? 'Close Form' : 'New Custom Project'}
            </button>
          </div>

          {showCreateForm && (
            <SpotlightCard className="p-5">
              <form onSubmit={handleCreateCustom} className="space-y-4">
                <h2 className="font-display text-base font-semibold text-white">
                  Create Custom Project
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Project title *"
                    className="input-cosmic px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={newStackCsv}
                    onChange={(e) => setNewStackCsv(e.target.value)}
                    placeholder="Tools / stack (comma-separated)"
                    className="input-cosmic px-3.5 py-2 text-sm"
                  />
                  <select
                    value={newDifficulty}
                    onChange={(e) =>
                      setNewDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')
                    }
                    className="input-cosmic px-3.5 py-2 text-sm"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                  <label className="flex items-center gap-2 input-cosmic px-3.5 py-2 text-sm">
                    <span className="text-xs text-[#A1A1AA]">Est. Hours:</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={newHours}
                      onChange={(e) => setNewHours(Number(e.target.value) || 8)}
                      className="bg-transparent w-full focus:outline-none text-white"
                    />
                  </label>
                  <textarea
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Project problem statement and deliverable..."
                    className="input-cosmic sm:col-span-2 px-3.5 py-2 text-sm"
                  />
                </div>
                <MagneticButton type="submit" className="rounded-xl px-5 py-2 text-xs">
                  Create Project
                </MagneticButton>
              </form>
            </SpotlightCard>
          )}

          {state.projects.length === 0 ? (
            <SpotlightCard className="p-10 text-center space-y-3">
              <FolderKanban className="w-10 h-10 text-[#06B6D4] mx-auto" />
              <h2 className="font-display text-xl font-semibold text-white">
                Your Project Studio is Ready
              </h2>
              <p className="text-sm text-[#A1A1AA] max-w-lg mx-auto">
                Click &ldquo;Generate AI Project Ideas&rdquo; above for tailored project blueprints
                {state.selectedCareer ? ` for ${state.selectedCareer.title}` : ''}, or create a
                custom project to start building your portfolio.
              </p>
              {!state.selectedCareer && (
                <button
                  type="button"
                  onClick={() => navigate('discovery')}
                  className="text-xs font-semibold text-cyan-300 hover:underline cursor-pointer"
                >
                  Select a Career Goal first →
                </button>
              )}
            </SpotlightCard>
          ) : (
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Left Project List */}
              <div className="lg:col-span-5 space-y-3">
                {filteredProjects.map((proj) => {
                  const isSelected = activeProject?.id === proj.id;
                  const doneCount = proj.steps.filter((s) => s.done).length;
                  const stepPct =
                    proj.steps.length > 0 ? Math.round((doneCount / proj.steps.length) * 100) : 0;
                  return (
                    <TiltCard
                      key={proj.id}
                      tiltLimit={5}
                      className={
                        isSelected
                          ? 'border-cyan-400/70 shadow-[0_0_24px_-8px_rgba(6,182,212,0.45)]'
                          : ''
                      }
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProjectId(proj.id)}
                        className="w-full text-left p-4 space-y-2.5 cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-white">
                            {proj.title}
                          </span>
                          <span className="shrink-0 text-[10px] uppercase px-2 py-0.5 rounded-full bg-white/10 text-cyan-200">
                            {proj.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1A1AA] line-clamp-2">{proj.description}</p>
                        <AnimatedProgressBar value={stepPct} max={100} heightClassName="h-1" />
                        <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                          <span className="capitalize">
                            {proj.difficulty} · {proj.estimatedHours}h
                          </span>
                          <span className="font-mono text-cyan-300">
                            {doneCount}/{proj.steps.length} steps
                          </span>
                        </div>
                      </button>
                    </TiltCard>
                  );
                })}
              </div>

              {/* Right Project Detail Studio */}
              {activeProject && (
                <div className="lg:col-span-7">
                  <GradientBorder innerClassName="p-5 sm:p-7 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] uppercase px-2.5 py-0.5 rounded-full border ${
                              DIFFICULTY_STYLES[activeProject.difficulty] || DIFFICULTY_STYLES.beginner
                            }`}
                          >
                            {activeProject.difficulty}
                          </span>
                          <span className="text-xs font-mono text-[#A1A1AA]">
                            Est. {activeProject.estimatedHours} hrs
                          </span>
                        </div>
                        <h2 className="font-display text-lg sm:text-[20px] font-semibold text-white">
                          {activeProject.title}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOrbitOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Ask Orbit AI
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProject(activeProject.id)}
                          className="p-2 rounded-xl border border-white/10 text-[#A1A1AA] hover:text-rose-400 hover:border-rose-500/35 cursor-pointer"
                          aria-label="Delete project"
                          title="Delete project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {activeProject.description}
                    </p>

                    {/* Status Controls */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                        Project Status {activeProject.status === 'completed' ? '(+80 XP earned)' : ''}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(['planned', 'in_progress', 'completed'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateProject(activeProject.id, { status: st })}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                              activeProject.status === st
                                ? st === 'completed'
                                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                  : 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                                : 'border-white/10 bg-[#101020]/70 text-[#A1A1AA] hover:text-white'
                            }`}
                          >
                            {st.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Stack & Skills */}
                    {(activeProject.techOrToolsStack.length > 0 ||
                      activeProject.requiredSkills.length > 0) && (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {activeProject.techOrToolsStack.length > 0 && (
                          <div className="rounded-2xl bg-[#070711]/75 border border-white/10 p-3.5 space-y-1.5">
                            <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                              <Wrench className="w-3.5 h-3.5" /> Tools &amp; Stack
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {activeProject.techOrToolsStack.map((t) => (
                                <span key={t} className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[11px] text-slate-200">
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeProject.requiredSkills.length > 0 && (
                          <div className="rounded-2xl bg-[#070711]/75 border border-white/10 p-3.5 space-y-1.5">
                            <div className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5" /> Skills Practiced
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {activeProject.requiredSkills.map((s) => (
                                <span key={s} className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-400/25 text-[11px] text-purple-200">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Step-by-Step Guidance Checklist */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                          Step-by-Step Guidance ({activeProject.steps.filter((s) => s.done).length}/
                          {activeProject.steps.length})
                        </h3>
                      </div>

                      <AnimatedProgressBar
                        value={activeProject.steps.filter((s) => s.done).length}
                        max={Math.max(1, activeProject.steps.length)}
                        showPercentage
                        heightClassName="h-1.5"
                      />

                      <div className="space-y-2">
                        {activeProject.steps.map((step) => (
                          <div
                            key={step.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070711]/75 px-3.5 py-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleStep(activeProject, step.id)}
                              className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                            >
                              {step.done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                              )}
                              <span
                                className={`text-xs ${
                                  step.done ? 'line-through text-slate-400' : 'text-slate-200'
                                }`}
                              >
                                {step.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStep(activeProject, step.id)}
                              className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                              aria-label="Remove step"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={(e) => handleAddStep(e, activeProject)} className="flex gap-2">
                        <input
                          type="text"
                          value={newStepTitle}
                          onChange={(e) => setNewStepTitle(e.target.value)}
                          placeholder="Add a build or validation step..."
                          className="input-cosmic flex-1 px-3 py-2 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          + Step
                        </button>
                      </form>
                    </div>

                    {/* Notes & Portfolio Summary */}
                    <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Build Notes &amp; Learnings
                        </label>
                        <textarea
                          rows={3}
                          value={activeProject.notes}
                          onChange={(e) =>
                            updateProject(activeProject.id, { notes: e.target.value })
                          }
                          placeholder="Record challenges, decisions, or links to your work..."
                          className="input-cosmic w-full px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Portfolio Showcase Summary
                        </label>
                        <textarea
                          rows={3}
                          value={activeProject.portfolioSummary}
                          onChange={(e) =>
                            updateProject(activeProject.id, { portfolioSummary: e.target.value })
                          }
                          placeholder="Concise 2-sentence outcome for your resume or showcase..."
                          className="input-cosmic w-full px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </GradientBorder>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
