import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileBadge2,
  GraduationCap,
  Info,
  Linkedin,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { getAiSourceBadge } from '../lib/aiLabels';
import {
  requestInterviewEvaluation,
  requestInterviewQuestions,
  requestResumeAssist,
} from '../lib/api';
import { exportResumeToPdf } from '../lib/resumePdf';
import type {
  AISourceMode,
  InterviewFeedback,
  InterviewQuestion,
  ResumeEducation,
  ResumeExperience,
} from '../types/career';
import {
  AnimatedProgressBar,
  GradientBorder,
  LiquidNav,
  MagneticButton,
  SpotlightCard,
  TextReveal,
} from '../components/effects';

type IdentityTab = 'resume' | 'linkedin' | 'interview';

export const IdentityPage: React.FC = () => {
  const { state, updateResume, navigate, setOrbitOpen } = useCareerOS();
  const [activeTab, setActiveTab] = useState<IdentityTab>('resume');

  // Resume Assist State
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [assistResult, setAssistResult] = useState<{
    sourceMode: AISourceMode;
    improvedSummary: string;
    linkedinHeadline: string;
    linkedinAbout: string;
    bulletTips: string[];
  } | null>(null);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Resume Editor Temp Inputs
  const [skillsInput, setSkillsInput] = useState(state.resume.skills.join(', '));
  const [newAchievement, setNewAchievement] = useState('');

  // Mock Interview State
  const [interviewRole, setInterviewRole] = useState(
    state.selectedCareer?.title || 'Early Career Candidate'
  );
  const [interviewLevel, setInterviewLevel] = useState<string>(
    state.profile.educationLevel === 'working_professional' ? 'intermediate' : 'entry-level'
  );
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [questionsSource, setQuestionsSource] = useState<AISourceMode | null>(null);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answersByQ, setAnswersByQ] = useState<Record<string, string>>({});
  const [feedbackByQ, setFeedbackByQ] = useState<Record<string, InterviewFeedback>>({});
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const resume = state.resume;
  const completedTasksCount = useMemo(
    () => state.roadmap?.tasks.filter((t) => t.completed).length ?? 0,
    [state.roadmap]
  );

  // Sync profile, skills, projects, and badges into resume without inventing anything
  const handleSyncFromWorkspace = () => {
    const mergedSkills = Array.from(
      new Set([
        ...resume.skills,
        ...state.profile.currentSkills,
        ...state.skills.filter((s) => s.progress >= 25 || s.lessonsCompleted > 0).map((s) => s.name),
      ])
    ).filter(Boolean);

    const existingEdu = [...resume.education];
    if (
      existingEdu.length === 0 &&
      (state.profile.degreeOrQualification || state.profile.institution)
    ) {
      existingEdu.push({
        id: `edu-${Date.now()}`,
        degree: state.profile.degreeOrQualification || state.profile.educationLevel.replace(/_/g, ' '),
        institution: state.profile.institution || 'Academic Institution',
        year: state.profile.yearOrExperience || '',
        details: `Stream: ${state.profile.stream.replace(/_/g, ' ')}`,
      });
    }

    const existingProjectNames = new Set(resume.projects.map((p) => p.name.toLowerCase()));
    const syncedProjects = [
      ...resume.projects,
      ...state.projects
        .filter((p) => p.status !== 'planned' || p.portfolioSummary.trim())
        .filter((p) => !existingProjectNames.has(p.title.toLowerCase()))
        .map((p) => ({
          id: `rproj-${p.id}`,
          name: p.title,
          description: p.portfolioSummary.trim() || p.description,
          tools: p.techOrToolsStack.join(', '),
        })),
    ];

    const unlockedBadges = state.progress.badges
      .filter((b) => Boolean(b.unlockedAt))
      .map((b) => `CareerOS Milestone: ${b.title} — ${b.description}`);
    const mergedAchievements = Array.from(new Set([...resume.achievements, ...unlockedBadges]));

    setSkillsInput(mergedSkills.join(', '));
    updateResume({
      fullName: resume.fullName || state.profile.displayName,
      headline:
        resume.headline ||
        (state.selectedCareer ? `Aspiring ${state.selectedCareer.title}` : ''),
      location: resume.location || state.profile.preferredRegion,
      education: existingEdu,
      projects: syncedProjects,
      skills: mergedSkills,
      achievements: mergedAchievements,
    });

    setSyncNotice('Synced your real profile, skills, and active/completed projects.');
    setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleRunResumeAssist = async () => {
    setAssistLoading(true);
    setAssistError(null);
    try {
      const res = await requestResumeAssist({
        careerGoal: state.selectedCareer?.title || state.profile.ambitions || 'Target Career',
        resume: {
          ...resume,
          roadmapCompletedTasks: completedTasksCount,
          stream: state.profile.stream,
        },
      });
      setAssistResult(res);
    } catch (err) {
      setAssistError(err instanceof Error ? err.message : 'Unable to run AI resume assist.');
    } finally {
      setAssistLoading(false);
    }
  };

  const handleExportPdf = () => {
    const filename = exportResumeToPdf(resume);
    setPdfNotice(`Exported ${filename}`);
    setTimeout(() => setPdfNotice(null), 3500);
  };

  const copyText = async (key: string, value: string) => {
    if (!value.trim()) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  // Education CRUD
  const addEducation = () => {
    const next: ResumeEducation = {
      id: `edu-${Date.now()}`,
      degree: '',
      institution: '',
      year: '',
      details: '',
    };
    updateResume({ education: [...resume.education, next] });
  };

  const updateEducationItem = (id: string, patch: Partial<ResumeEducation>) => {
    updateResume({
      education: resume.education.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  const removeEducation = (id: string) => {
    updateResume({ education: resume.education.filter((e) => e.id !== id) });
  };

  // Experience CRUD
  const addExperience = () => {
    const next: ResumeExperience = {
      id: `exp-${Date.now()}`,
      role: '',
      organization: '',
      duration: '',
      bullets: [''],
    };
    updateResume({ experience: [...resume.experience, next] });
  };

  const updateExperienceItem = (id: string, patch: Partial<ResumeExperience>) => {
    updateResume({
      experience: resume.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  const removeExperience = (id: string) => {
    updateResume({ experience: resume.experience.filter((e) => e.id !== id) });
  };

  // Projects CRUD on Resume
  const addResumeProject = () => {
    updateResume({
      projects: [
        ...resume.projects,
        { id: `rproj-${Date.now()}`, name: '', description: '', tools: '' },
      ],
    });
  };

  const updateResumeProject = (
    id: string,
    patch: Partial<{ name: string; description: string; tools: string }>
  ) => {
    updateResume({
      projects: resume.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const removeResumeProject = (id: string) => {
    updateResume({ projects: resume.projects.filter((p) => p.id !== id) });
  };

  // Interview Handlers
  const handleGenerateQuestions = async () => {
    setQuestionsLoading(true);
    setQuestionsError(null);
    setEvalError(null);
    try {
      const res = await requestInterviewQuestions({
        careerTitle: interviewRole.trim() || 'Early Career Candidate',
        level: interviewLevel,
      });
      setQuestions(res.questions);
      setQuestionsSource(res.sourceMode);
      setActiveQIndex(0);
    } catch (err) {
      setQuestionsError(
        err instanceof Error ? err.message : 'Unable to load interview questions right now.'
      );
    } finally {
      setQuestionsLoading(false);
    }
  };

  const activeQuestion = questions[activeQIndex];

  const handleEvaluateAnswer = async () => {
    if (!activeQuestion) return;
    const answerText = (answersByQ[activeQuestion.id] || '').trim();
    if (!answerText) return;
    setEvalLoading(true);
    setEvalError(null);
    try {
      const fb = await requestInterviewEvaluation({
        careerTitle: interviewRole.trim() || 'Candidate',
        question: activeQuestion.question,
        answer: answerText,
      });
      setFeedbackByQ((prev) => ({ ...prev, [activeQuestion.id]: fb }));
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Unable to evaluate your answer.');
    } finally {
      setEvalLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <GradientBorder innerClassName="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#06B6D4]">
            <FileBadge2 className="w-4 h-4" />
            Module 06 · Professional Identity
          </div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
            <TextReveal text="Resume Builder, LinkedIn & Mock Interviews" />
          </h1>
          <p className="text-[13.5px] sm:text-sm text-[#A1A1AA] max-w-2xl">
            Present your real skills, projects, and roadmap progress cleanly—without ever inventing
            qualifications or fake credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncFromWorkspace}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-3.5 py-2 text-xs font-semibold text-cyan-100 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync CareerOS Workspace
          </button>
          <button
            type="button"
            onClick={() => setOrbitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101020] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#06B6D4]" />
            Ask Orbit AI
          </button>
        </div>
      </GradientBorder>

      {syncNotice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <LiquidNav
        items={[
          { id: 'resume', label: 'Resume Builder & PDF', icon: FileBadge2 },
          { id: 'linkedin', label: 'LinkedIn Optimizer', icon: Linkedin },
          { id: 'interview', label: 'Mock Interview Studio', icon: MessageSquare },
        ]}
        activeId={activeTab}
        onSelect={(id) => setActiveTab(id as IdentityTab)}
        ariaLabel="Professional Identity sections"
      />

      {/* TAB 1: RESUME BUILDER & PDF EXPORT */}
      {activeTab === 'resume' && (
        <div className="grid xl:grid-cols-12 gap-6">
          {/* Left: Structured Resume Editor */}
          <div className="xl:col-span-7 space-y-5">
            {/* AI Resume Assist Card */}
            <SpotlightCard className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    AI Resume &amp; Bullet Polish
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Grounded strictly in the education, projects, and experience you enter.
                  </p>
                </div>
                <MagneticButton
                  variant="primary"
                  onClick={() => void handleRunResumeAssist()}
                  disabled={assistLoading}
                  className="rounded-xl px-4 py-2 text-xs"
                >
                  {assistLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Polishing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate AI Suggestions
                    </>
                  )}
                </MagneticButton>
              </div>

              {assistError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{assistError}</span>
                </div>
              )}

              {assistResult && (
                <div className="rounded-2xl border border-cyan-500/35 bg-[#070711]/85 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-300">
                      Suggested Professional Summary
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        getAiSourceBadge(assistResult.sourceMode).className
                      }`}
                    >
                      {getAiSourceBadge(assistResult.sourceMode).label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {assistResult.improvedSummary}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateResume({ summary: assistResult.improvedSummary })}
                      className="rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-3 py-1 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
                    >
                      Apply Summary to Resume
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume({
                          linkedinHeadline: assistResult.linkedinHeadline,
                          linkedinAbout: assistResult.linkedinAbout,
                        })
                      }
                      className="rounded-lg border border-white/15 px-3 py-1 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      Save LinkedIn Drafts Too
                    </button>
                  </div>
                  {assistResult.bulletTips.length > 0 && (
                    <ul className="list-disc list-inside text-[11px] text-[#A1A1AA] space-y-1 pt-1 border-t border-white/10">
                      {assistResult.bulletTips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </SpotlightCard>

            {/* Contact & Summary */}
            <SpotlightCard className="p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-white">
                Header &amp; Summary
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={resume.fullName}
                  onChange={(e) => updateResume({ fullName: e.target.value })}
                  placeholder="Full Name"
                  className="input-cosmic px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  value={resume.headline}
                  onChange={(e) => updateResume({ headline: e.target.value })}
                  placeholder={
                    state.selectedCareer
                      ? `Aspiring ${state.selectedCareer.title}`
                      : 'Target Role Headline'
                  }
                  className="input-cosmic px-3.5 py-2 text-sm"
                />
                <input
                  type="email"
                  value={resume.email}
                  onChange={(e) => updateResume({ email: e.target.value })}
                  placeholder="Email address"
                  className="input-cosmic px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  value={resume.location}
                  onChange={(e) => updateResume({ location: e.target.value })}
                  placeholder="City / Region"
                  className="input-cosmic px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  value={resume.links}
                  onChange={(e) => updateResume({ links: e.target.value })}
                  placeholder="Portfolio / GitHub / LinkedIn URLs"
                  className="input-cosmic sm:col-span-2 px-3.5 py-2 text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={resume.summary}
                onChange={(e) => updateResume({ summary: e.target.value })}
                placeholder="Concise 2–3 sentence summary grounded in your real background and career goal..."
                className="input-cosmic w-full px-3.5 py-2 text-sm"
              />
            </SpotlightCard>

            {/* Education */}
            <SpotlightCard className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#06B6D4]" /> Education
                </h2>
                <button
                  type="button"
                  onClick={addEducation}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Education
                </button>
              </div>
              {resume.education.length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">
                  No education entries yet. Click &ldquo;Add Education&rdquo; or &ldquo;Sync CareerOS Workspace&rdquo;.
                </p>
              ) : (
                <div className="space-y-3">
                  {resume.education.map((edu) => (
                    <div
                      key={edu.id}
                      className="rounded-2xl border border-white/10 bg-[#070711]/75 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#A1A1AA]">Qualification</span>
                        <button
                          type="button"
                          onClick={() => removeEducation(edu.id)}
                          className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                          aria-label="Remove education"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={edu.degree}
                          onChange={(e) => updateEducationItem(edu.id, { degree: e.target.value })}
                          placeholder="Degree / Program"
                          className="input-cosmic px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={(e) =>
                            updateEducationItem(edu.id, { institution: e.target.value })
                          }
                          placeholder="Institution"
                          className="input-cosmic px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={edu.year}
                          onChange={(e) => updateEducationItem(edu.id, { year: e.target.value })}
                          placeholder="Year / Expected"
                          className="input-cosmic px-3 py-1.5 text-xs"
                        />
                      </div>
                      <input
                        type="text"
                        value={edu.details}
                        onChange={(e) => updateEducationItem(edu.id, { details: e.target.value })}
                        placeholder="Relevant coursework, honors, or focus"
                        className="input-cosmic w-full px-3 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </SpotlightCard>

            {/* Experience */}
            <SpotlightCard className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#A855F7]" /> Experience &amp; Internships
                </h2>
                <button
                  type="button"
                  onClick={addExperience}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </button>
              </div>
              {resume.experience.length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">
                  Optional: add internships, part-time roles, volunteering, or leadership experience.
                </p>
              ) : (
                <div className="space-y-3">
                  {resume.experience.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-2xl border border-white/10 bg-[#070711]/75 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#A1A1AA]">Role Details</span>
                        <button
                          type="button"
                          onClick={() => removeExperience(exp.id)}
                          className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                          aria-label="Remove experience"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => updateExperienceItem(exp.id, { role: e.target.value })}
                          placeholder="Role title"
                          className="input-cosmic px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={exp.organization}
                          onChange={(e) =>
                            updateExperienceItem(exp.id, { organization: e.target.value })
                          }
                          placeholder="Organization"
                          className="input-cosmic px-3 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={exp.duration}
                          onChange={(e) =>
                            updateExperienceItem(exp.id, { duration: e.target.value })
                          }
                          placeholder="Dates (e.g. Jun–Aug 2026)"
                          className="input-cosmic px-3 py-1.5 text-xs"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={exp.bullets.join('\n')}
                        onChange={(e) =>
                          updateExperienceItem(exp.id, {
                            bullets: e.target.value.split('\n'),
                          })
                        }
                        placeholder="Impact bullets (one per line)"
                        className="input-cosmic w-full px-3 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </SpotlightCard>

            {/* Projects, Skills & Achievements */}
            <SpotlightCard className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-white">
                  Projects, Skills &amp; Achievements
                </h2>
                <button
                  type="button"
                  onClick={addResumeProject}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              </div>

              {resume.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-2xl border border-white/10 bg-[#070711]/75 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={proj.name}
                      onChange={(e) => updateResumeProject(proj.id, { name: e.target.value })}
                      placeholder="Project name"
                      className="input-cosmic flex-1 px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={proj.tools}
                      onChange={(e) => updateResumeProject(proj.id, { tools: e.target.value })}
                      placeholder="Tools used"
                      className="input-cosmic sm:w-44 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeResumeProject(proj.id)}
                      className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                      aria-label="Remove project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={proj.description}
                    onChange={(e) => updateResumeProject(proj.id, { description: e.target.value })}
                    placeholder="What you built or analyzed and its outcome"
                    className="input-cosmic w-full px-3 py-1.5 text-xs"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => {
                    setSkillsInput(e.target.value);
                    updateResume({
                      skills: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    });
                  }}
                  placeholder="e.g. TypeScript, SQL, Research Writing, Financial Modeling"
                  className="input-cosmic w-full px-3.5 py-2 text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">Achievements</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newAchievement}
                    onChange={(e) => setNewAchievement(e.target.value)}
                    placeholder="Add an award, certification, or milestone..."
                    className="input-cosmic flex-1 px-3.5 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newAchievement.trim()) return;
                      updateResume({
                        achievements: [...resume.achievements, newAchievement.trim()],
                      });
                      setNewAchievement('');
                    }}
                    className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
                {resume.achievements.map((ach, idx) => (
                  <div
                    key={`${ach}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070711]/75 px-3 py-2 text-xs text-slate-200"
                  >
                    <span>{ach}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume({
                          achievements: resume.achievements.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      aria-label="Remove achievement"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>

          {/* Right: Live A4 Resume Preview & PDF Export */}
          <div className="xl:col-span-5 space-y-4">
            <div className="sticky top-20">
              <GradientBorder innerClassName="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-white">
                      Live A4 Resume Preview
                    </h2>
                    <p className="text-[11px] text-[#A1A1AA]">
                      Clean A4-ready formatting exported to PDF.
                    </p>
                  </div>
                  <MagneticButton
                    variant="primary"
                    onClick={handleExportPdf}
                    className="rounded-xl px-4 py-2 text-xs"
                  >
                    <Download className="w-4 h-4" />
                    Export PDF
                  </MagneticButton>
                </div>

                {pdfNotice && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{pdfNotice}</span>
                  </div>
                )}

                {/* Crisp Paper A4 Document Preview */}
                <div className="rounded-2xl bg-white text-slate-900 p-6 shadow-2xl space-y-4 max-h-[70vh] overflow-y-auto text-xs leading-relaxed">
                  <div className="border-b border-slate-200 pb-3">
                    <h3 className="text-lg font-bold text-slate-900">
                      {resume.fullName.trim() || 'Your Name'}
                    </h3>
                    {resume.headline.trim() && (
                      <div className="text-xs font-semibold text-blue-700 mt-0.5">
                        {resume.headline}
                      </div>
                    )}
                    {(resume.email || resume.location || resume.links) && (
                      <div className="text-[11px] text-slate-500 mt-1">
                        {[resume.email, resume.location, resume.links].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </div>

                  {resume.summary.trim() && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1">
                        Summary
                      </div>
                      <p className="text-slate-700">{resume.summary}</p>
                    </div>
                  )}

                  {resume.skills.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1">
                        Skills
                      </div>
                      <p className="text-slate-700">{resume.skills.join(' • ')}</p>
                    </div>
                  )}

                  {resume.education.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1">
                        Education
                      </div>
                      <div className="space-y-1.5">
                        {resume.education.map((edu) => (
                          <div key={edu.id}>
                            <div className="font-semibold text-slate-900">
                              {[edu.degree, edu.institution].filter(Boolean).join(' — ')}
                              {edu.year ? ` (${edu.year})` : ''}
                            </div>
                            {edu.details && <div className="text-slate-600">{edu.details}</div>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {resume.experience.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1">
                        Experience
                      </div>
                      <div className="space-y-2">
                        {resume.experience.map((exp) => (
                          <div key={exp.id}>
                            <div className="font-semibold text-slate-900">
                              {[exp.role, exp.organization].filter(Boolean).join(' — ')}
                              {exp.duration ? ` (${exp.duration})` : ''}
                            </div>
                            <ul className="list-disc list-inside text-slate-700">
                              {exp.bullets
                                .filter((b) => b.trim())
                                .map((b, idx) => (
                                  <li key={idx}>{b}</li>
                                ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {resume.projects.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1">
                        Projects
                      </div>
                      <div className="space-y-1.5">
                        {resume.projects.map((p) => (
                          <div key={p.id}>
                            <div className="font-semibold text-slate-900">
                              {p.name || 'Project'}
                              {p.tools ? ` (${p.tools})` : ''}
                            </div>
                            {p.description && <p className="text-slate-700">{p.description}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {resume.achievements.length > 0 && (
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1">
                        Achievements
                      </div>
                      <ul className="list-disc list-inside text-slate-700">
                        {resume.achievements.map((a, idx) => (
                          <li key={idx}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </GradientBorder>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LINKEDIN PROFILE OPTIMIZER */}
      {activeTab === 'linkedin' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <GradientBorder innerClassName="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    LinkedIn Profile Optimizer
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Craft an authentic headline &amp; About section reflecting your actual projects and
                    goals.
                  </p>
                </div>
                <MagneticButton
                  variant="primary"
                  onClick={() => void handleRunResumeAssist()}
                  disabled={assistLoading}
                  className="rounded-xl px-4 py-2 text-xs"
                >
                  {assistLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate LinkedIn Drafts
                    </>
                  )}
                </MagneticButton>
              </div>

              {assistResult && (
                <div className="rounded-2xl border border-cyan-500/35 bg-[#070711]/85 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-300">
                      AI Draft Suggestions
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        getAiSourceBadge(assistResult.sourceMode).className
                      }`}
                    >
                      {getAiSourceBadge(assistResult.sourceMode).label}
                    </span>
                  </div>
                  <div className="text-xs text-slate-200">
                    <strong className="text-[#A1A1AA]">Headline:</strong> {assistResult.linkedinHeadline}
                  </div>
                  <p className="text-xs text-slate-300 whitespace-pre-wrap">
                    {assistResult.linkedinAbout}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      updateResume({
                        linkedinHeadline: assistResult.linkedinHeadline,
                        linkedinAbout: assistResult.linkedinAbout,
                      })
                    }
                    className="rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
                  >
                    Apply Drafts Below
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-300">
                      LinkedIn Headline ({resume.linkedinHeadline.length}/220)
                    </label>
                    <button
                      type="button"
                      onClick={() => void copyText('headline', resume.linkedinHeadline)}
                      className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline cursor-pointer"
                    >
                      {copiedField === 'headline' ? (
                        <>
                          <Check className="w-3 h-3" /> Copied
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={220}
                    value={resume.linkedinHeadline}
                    onChange={(e) => updateResume({ linkedinHeadline: e.target.value })}
                    placeholder={
                      state.selectedCareer
                        ? `${state.profile.degreeOrQualification || 'Student'} | Aspiring ${state.selectedCareer.title}`
                        : 'Role focus + key skills + learning direction'
                    }
                    className="input-cosmic w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-slate-300">
                      LinkedIn About Section
                    </label>
                    <button
                      type="button"
                      onClick={() => void copyText('about', resume.linkedinAbout)}
                      className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline cursor-pointer"
                    >
                      {copiedField === 'about' ? (
                        <>
                          <Check className="w-3 h-3" /> Copied
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={resume.linkedinAbout}
                    onChange={(e) => updateResume({ linkedinAbout: e.target.value })}
                    placeholder="Share your background, current projects, skills you are developing, and what opportunities you are open to..."
                    className="input-cosmic w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </GradientBorder>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <SpotlightCard className="p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-white">
                Profile &amp; Skills Presentation Checklist
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li className="rounded-xl bg-[#070711]/75 border border-white/10 p-3">
                  <strong className="text-cyan-300 block mb-0.5">1. Lead with Target Direction</strong>
                  Mention {state.selectedCareer?.title || 'your target role'} and 2–3 real skills
                  ({(resume.skills.length ? resume.skills : state.profile.currentSkills).slice(0, 3).join(', ') || 'add skills in Resume Builder'}).
                </li>
                <li className="rounded-xl bg-[#070711]/75 border border-white/10 p-3">
                  <strong className="text-purple-300 block mb-0.5">2. Pin Real Project Outcomes</strong>
                  You have {state.projects.length} project(s) in Project Studio and{' '}
                  {completedTasksCount} completed roadmap task(s). Describe the problem, your role,
                  and what you built.
                </li>
                <li className="rounded-xl bg-[#070711]/75 border border-white/10 p-3">
                  <strong className="text-emerald-300 block mb-0.5">3. Keep Skills Honest &amp; Ordered</strong>
                  Put skills you have actively practiced ({state.skills.filter((s) => s.progress >= 30).length} practiced) at the top of your LinkedIn Skills section.
                </li>
              </ul>
              <button
                type="button"
                onClick={() => navigate('projects')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                Polish project summaries in Project Studio →
              </button>
            </SpotlightCard>
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE MOCK INTERVIEW STUDIO */}
      {activeTab === 'interview' && (
        <div className="space-y-6">
          <SpotlightCard className="p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="grid sm:grid-cols-2 gap-3 flex-1">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Target Interview Role
                  </label>
                  <input
                    type="text"
                    value={interviewRole}
                    onChange={(e) => setInterviewRole(e.target.value)}
                    placeholder="e.g. AI Product Engineer, Clinical Research Coordinator"
                    className="input-cosmic w-full px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Candidate Stage
                  </label>
                  <select
                    value={interviewLevel}
                    onChange={(e) => setInterviewLevel(e.target.value)}
                    className="input-cosmic w-full px-3.5 py-2 text-sm"
                  >
                    <option value="entry-level">Student / Entry-Level</option>
                    <option value="graduate">Recent Graduate</option>
                    <option value="career-switcher">Career Switcher</option>
                    <option value="intermediate">Intermediate / Experienced</option>
                  </select>
                </div>
              </div>

              <MagneticButton
                variant="primary"
                onClick={() => void handleGenerateQuestions()}
                disabled={questionsLoading}
                className="rounded-xl px-5 py-2.5 text-xs sm:text-sm"
              >
                {questionsLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Preparing Questions...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    {questions.length ? 'New Mock Interview Set' : 'Start Mock Interview'}
                  </>
                )}
              </MagneticButton>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#070711]/75 px-3.5 py-2.5 text-xs text-[#A1A1AA] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
              <span>
                AI interview coaching provides structured practice feedback to sharpen clarity and
                storytelling—it is guidance, not a guarantee of hiring outcomes.
              </span>
            </div>

            {questionsError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{questionsError}</span>
              </div>
            )}
          </SpotlightCard>

          {questions.length > 0 && activeQuestion && (
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Question Selector */}
              <div className="lg:col-span-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Questions ({questions.length})
                  </span>
                  {questionsSource && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        getAiSourceBadge(questionsSource, true).className
                      }`}
                    >
                      {getAiSourceBadge(questionsSource, true).label}
                    </span>
                  )}
                </div>

                {questions.map((q, idx) => {
                  const hasFeedback = Boolean(feedbackByQ[q.id]);
                  const active = idx === activeQIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setActiveQIndex(idx)}
                      className={`w-full text-left rounded-2xl p-3.5 border transition-all space-y-1 cursor-pointer ${
                        active
                          ? 'border-cyan-400/65 bg-[#101020]/95 shadow-[0_0_20px_-8px_rgba(6,182,212,0.45)]'
                          : 'border-white/10 bg-[#101020]/65 hover:border-purple-400/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider">
                        <span className="text-cyan-300">
                          Q{idx + 1} · {q.category.replace('_', ' ')}
                        </span>
                        {hasFeedback && (
                          <span className="text-emerald-300 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Reviewed
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-medium text-white line-clamp-2">
                        {q.question}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Practice & AI Feedback */}
              <div className="lg:col-span-8">
                <GradientBorder innerClassName="p-6 space-y-4">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-purple-300">
                      Question {activeQIndex + 1} · {activeQuestion.category.replace('_', ' ')}
                    </span>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                      {activeQuestion.question}
                    </h2>
                    <p className="text-xs text-[#A1A1AA]">
                      <strong className="text-slate-300">What interviewers look for:</strong>{' '}
                      {activeQuestion.whatInterviewersLookFor}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Your Practice Answer
                    </label>
                    <textarea
                      rows={5}
                      value={answersByQ[activeQuestion.id] || ''}
                      onChange={(e) =>
                        setAnswersByQ((prev) => ({
                          ...prev,
                          [activeQuestion.id]: e.target.value,
                        }))
                      }
                      placeholder="Draft your answer using concrete examples from your coursework, projects, or experience..."
                      className="input-cosmic w-full px-4 py-3 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <MagneticButton
                      variant="primary"
                      disabled={!(answersByQ[activeQuestion.id] || '').trim() || evalLoading}
                      onClick={() => void handleEvaluateAnswer()}
                      className="rounded-xl px-5 py-2.5 text-xs sm:text-sm"
                    >
                      {evalLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Evaluating Answer...
                        </>
                      ) : (
                        <>
                          <Award className="w-4 h-4" />
                          Get Feedback
                        </>
                      )}
                    </MagneticButton>

                    {activeQIndex < questions.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setActiveQIndex((i) => i + 1)}
                        className="text-xs text-cyan-300 hover:underline cursor-pointer"
                      >
                        Next Question →
                      </button>
                    )}
                  </div>

                  {evalError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                      {evalError}
                    </div>
                  )}

                  {feedbackByQ[activeQuestion.id] && (
                    <div className="rounded-2xl border border-cyan-500/35 bg-[#070711]/85 p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          Clarity Score: {feedbackByQ[activeQuestion.id].clarityScore}/10
                        </span>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full border ${
                            getAiSourceBadge(feedbackByQ[activeQuestion.id].sourceMode).className
                          }`}
                        >
                          {getAiSourceBadge(feedbackByQ[activeQuestion.id].sourceMode).label}
                        </span>
                      </div>

                      <AnimatedProgressBar
                        value={feedbackByQ[activeQuestion.id].clarityScore}
                        max={10}
                        heightClassName="h-1.5"
                      />

                      <div className="grid sm:grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 space-y-1">
                          <div className="font-semibold text-emerald-300">Strengths</div>
                          <ul className="list-disc list-inside text-slate-200 space-y-1">
                            {feedbackByQ[activeQuestion.id].strengths.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 space-y-1">
                          <div className="font-semibold text-amber-300">How to Improve</div>
                          <ul className="list-disc list-inside text-slate-200 space-y-1">
                            {feedbackByQ[activeQuestion.id].improvements.map((imp) => (
                              <li key={imp}>{imp}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#101020]/85 border border-white/10 p-3 text-xs text-slate-200">
                        <strong className="text-cyan-300 block mb-0.5">
                          Recommended Structure
                        </strong>
                        {feedbackByQ[activeQuestion.id].sampleStrongStructure}
                      </div>

                      <p className="text-[11px] text-[#A1A1AA]">
                        {feedbackByQ[activeQuestion.id].disclaimer}
                      </p>
                    </div>
                  )}
                </GradientBorder>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
