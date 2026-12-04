import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { getAiSourceBadge } from '../lib/aiLabels';
import { requestSkillLesson } from '../lib/api';
import { VERIFIED_LEARNING_HUBS } from '../lib/defaults';
import type { SkillLevel, SkillLesson } from '../types/career';
import {
  AnimatedAccordion,
  AnimatedProgressBar,
  GradientBorder,
  LiquidNav,
  MagneticButton,
  SpotlightCard,
  TextReveal,
  TiltCard,
} from '../components/effects';

const LEVELS: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];

export const SkillsPage: React.FC = () => {
  const { state, upsertSkill, navigate, setOrbitOpen } = useCareerOS();

  const [newSkill, setNewSkill] = useState('');
  const [newCategory, setNewCategory] = useState(state.selectedCareer?.title || 'Core');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [activeSkillName, setActiveSkillName] = useState<string>(
    state.skills[0]?.name || state.selectedCareer?.skillsToDevelop[0] || ''
  );
  const [activeLevel, setActiveLevel] = useState<SkillLevel>(
    state.skills[0]?.level || 'beginner'
  );
  const [lesson, setLesson] = useState<SkillLesson | null>(null);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [exerciseCompletedKeys, setExerciseCompletedKeys] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const hubs = VERIFIED_LEARNING_HUBS[state.profile.stream] ?? VERIFIED_LEARNING_HUBS.engineering_tech;

  const categories = useMemo(() => {
    const set = new Set<string>();
    state.skills.forEach((s) => set.add(s.category || 'Core'));
    return ['all', ...Array.from(set)];
  }, [state.skills]);

  const filteredSkills = useMemo(() => {
    if (selectedCategory === 'all') return state.skills;
    return state.skills.filter((s) => (s.category || 'Core') === selectedCategory);
  }, [selectedCategory, state.skills]);

  const recommendedToAdd = useMemo(() => {
    const existingNames = new Set(state.skills.map((s) => s.name.toLowerCase()));
    const pool = [
      ...(state.selectedCareer?.skillsToDevelop ?? []),
      ...state.profile.interests,
    ];
    return Array.from(new Set(pool)).filter((name) => !existingNames.has(name.toLowerCase()));
  }, [state.skills, state.selectedCareer, state.profile.interests]);

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    const trimmed = newSkill.trim();
    upsertSkill(trimmed, newCategory.trim() || 'Core', 'beginner', 10, false);
    setActiveSkillName(trimmed);
    setNewSkill('');
  };

  const loadLesson = async (skillName: string, level: SkillLevel) => {
    const target = skillName.trim();
    if (!target) return;
    setActiveSkillName(target);
    setActiveLevel(level);
    setLessonLoading(true);
    setLessonError(null);
    setAnswers({});
    setQuizSubmitted(false);
    try {
      const data = await requestSkillLesson({
        skillName: target,
        level,
        careerTitle: state.selectedCareer?.title,
      });
      setLesson(data);
    } catch (err) {
      setLessonError(err instanceof Error ? err.message : 'Unable to generate lesson right now.');
    } finally {
      setLessonLoading(false);
    }
  };

  const handleCompleteExercise = () => {
    if (!lesson) return;
    const key = `${lesson.skillName.toLowerCase()}__${lesson.level}`;
    if (exerciseCompletedKeys[key]) return;
    setExerciseCompletedKeys((prev) => ({ ...prev, [key]: true }));
    upsertSkill(
      lesson.skillName,
      state.selectedCareer?.title || 'Core',
      lesson.level,
      20,
      false
    );
  };

  const handleSubmitQuiz = () => {
    if (!lesson || lesson.quiz.length === 0) return;
    setQuizSubmitted(true);
    const correctCount = lesson.quiz.reduce(
      (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const passed = correctCount >= Math.ceil(lesson.quiz.length / 2);
    if (passed) {
      upsertSkill(
        lesson.skillName,
        state.selectedCareer?.title || 'Core',
        lesson.level,
        25,
        true
      );
    }
  };

  const currentExerciseKey = lesson ? `${lesson.skillName.toLowerCase()}__${lesson.level}` : '';
  const exerciseDone = Boolean(currentExerciseKey && exerciseCompletedKeys[currentExerciseKey]);
  const quizCorrectCount =
    lesson && quizSubmitted
      ? lesson.quiz.reduce((acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc), 0)
      : 0;
  const quizPassed = Boolean(
    lesson && quizSubmitted && quizCorrectCount >= Math.ceil(lesson.quiz.length / 2)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <GradientBorder innerClassName="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#06B6D4]">
            <GraduationCap className="w-4 h-4" />
            Module 03 · Skill Development
          </div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-semibold text-white leading-tight">
            <TextReveal text="Adaptive Lessons, Practice & Mastery" />
          </h1>
          <p className="text-[13.5px] sm:text-sm text-[#A1A1AA] max-w-2xl">
            Build skills at your level with AI-tailored explanations, practice exercises, mastery
            quizzes, and verified external learning resources.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!state.selectedCareer && (
            <button
              type="button"
              onClick={() => navigate('discovery')}
              className="rounded-xl border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/10 cursor-pointer"
            >
              Pick a Career Goal →
            </button>
          )}
          <button
            type="button"
            onClick={() => setOrbitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101020] px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#06B6D4]" />
            Ask Orbit AI
          </button>
        </div>
      </GradientBorder>

      {/* Recommended Skills from Career Goal */}
      {recommendedToAdd.length > 0 && (
        <SpotlightCard className="p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            <Target className="w-3.5 h-3.5" />
            Recommended Skills {state.selectedCareer ? `for ${state.selectedCareer.title}` : 'from Your Interests'}
          </div>
          <div className="flex flex-wrap gap-2">
            {recommendedToAdd.map((skillName) => (
              <button
                key={skillName}
                type="button"
                onClick={() => {
                  upsertSkill(skillName, state.selectedCareer?.title || 'Recommended', 'beginner', 10, false);
                  void loadLesson(skillName, 'beginner');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-1.5 text-xs font-medium text-cyan-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-cyan-300" />
                {skillName}
              </button>
            ))}
          </div>
        </SpotlightCard>
      )}

      {/* Add Skill Form */}
      <form
        onSubmit={handleAddSkill}
        className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          placeholder="Add a skill (e.g., SQL, Clinical Communication, Financial Modeling)..."
          className="input-cosmic flex-1 px-4 py-2.5 text-sm"
        />
        <input
          type="text"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          placeholder="Category"
          className="input-cosmic sm:w-44 px-3.5 py-2.5 text-sm"
        />
        <MagneticButton
          type="submit"
          className="rounded-xl px-5 py-2.5 text-xs sm:text-sm"
        >
          <Plus className="w-4 h-4" /> Track Skill
        </MagneticButton>
      </form>

      {/* Main Two-Column Workspace */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Tracked Skills List */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#06B6D4]" />
              Your Skill Deck ({filteredSkills.length})
            </h2>
            {categories.length > 2 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="input-cosmic px-2.5 py-1 text-xs"
                aria-label="Filter skills by category"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            )}
          </div>

          {filteredSkills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-[#A1A1AA]">
              No skills tracked yet. Add a skill above or click a recommended skill to generate your
              first adaptive lesson.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSkills.map((s) => {
                const isActive = activeSkillName.toLowerCase() === s.name.toLowerCase();
                return (
                  <TiltCard
                    key={s.id}
                    tiltLimit={5}
                    className={
                      isActive
                        ? 'border-cyan-400/70 shadow-[0_0_24px_-8px_rgba(6,182,212,0.45)]'
                        : ''
                    }
                  >
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-white">{s.name}</div>
                          <div className="text-[11px] text-[#A1A1AA]">
                            {s.category} · <span className="capitalize">{s.level}</span> ·{' '}
                            {s.quizzesPassed} quiz{s.quizzesPassed === 1 ? '' : 'zes'} passed
                          </div>
                        </div>
                        <span className="text-xs font-mono text-cyan-300">{s.progress}%</span>
                      </div>

                      <AnimatedProgressBar value={s.progress} max={100} heightClassName="h-1.5" />

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-[#A1A1AA]">
                          {s.lessonsCompleted} lesson{s.lessonsCompleted === 1 ? '' : 's'} practiced
                        </span>
                        <button
                          type="button"
                          onClick={() => void loadLesson(s.name, s.level)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-1 text-xs font-semibold text-cyan-200 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Study Lesson
                        </button>
                      </div>
                    </div>
                  </TiltCard>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Adaptive AI Lesson & Quiz Workspace */}
        <div className="lg:col-span-7 space-y-5">
          <GradientBorder innerClassName="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-purple-300">
                  Adaptive Lesson Studio
                </span>
                <h2 className="font-display text-lg sm:text-[20px] font-semibold text-white mt-0.5">
                  {activeSkillName || 'Choose or enter a skill'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <LiquidNav
                  items={LEVELS.map((lvl) => ({
                    id: lvl,
                    label: lvl.charAt(0).toUpperCase() + lvl.slice(1),
                  }))}
                  activeId={activeLevel}
                  onSelect={(id) => setActiveLevel(id as SkillLevel)}
                  ariaLabel="Skill difficulty level"
                />

                <MagneticButton
                  variant="primary"
                  disabled={!activeSkillName.trim() || lessonLoading}
                  onClick={() => void loadLesson(activeSkillName, activeLevel)}
                  className="rounded-xl px-4 py-2 text-xs"
                >
                  {lessonLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate Lesson
                    </>
                  )}
                </MagneticButton>
              </div>
            </div>

            {lessonError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{lessonError}</span>
              </div>
            )}

            {!lesson && !lessonLoading && (
              <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center space-y-2">
                <BookOpen className="w-8 h-8 text-[#06B6D4] mx-auto" />
                <p className="text-sm text-slate-300">
                  Select a skill from your deck (or add one) and click{' '}
                  <strong className="text-white">Generate Lesson</strong> to study key concepts,
                  complete a practice exercise, and test yourself with a quiz.
                </p>
              </div>
            )}

            {lesson && (
              <div className="space-y-5 pt-2">
                {/* Source Distinction Banner */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#A1A1AA]">
                    AI-Generated Learning Material · <span className="capitalize">{lesson.level}</span> level
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border ${
                      getAiSourceBadge(lesson.sourceMode).className
                    }`}
                  >
                    {getAiSourceBadge(lesson.sourceMode).label}
                  </span>
                </div>

                <p className="text-sm text-slate-200 leading-relaxed">{lesson.summary}</p>

                {/* Key Concepts Accordion */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    Key Concepts &amp; Practical Examples
                  </h3>
                  <AnimatedAccordion
                    allowMultiple
                    defaultOpenId={lesson.keyConcepts[0]?.title}
                    items={lesson.keyConcepts.map((concept, idx) => ({
                      id: concept.title,
                      badge: `CONCEPT 0${idx + 1}`,
                      title: concept.title,
                      content: (
                        <div className="space-y-2 pt-2">
                          <p className="text-slate-300 leading-relaxed">{concept.explanation}</p>
                          <div className="rounded-xl bg-[#070711]/85 border border-white/10 p-2.5 text-xs text-cyan-200">
                            <strong className="text-cyan-400">Example:</strong> {concept.example}
                          </div>
                        </div>
                      ),
                    }))}
                  />
                </div>

                {/* Practice Exercise */}
                <div className="rounded-2xl border border-purple-500/35 bg-[#A855F7]/10 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                      Hands-on Practice Exercise
                    </span>
                    <button
                      type="button"
                      onClick={handleCompleteExercise}
                      disabled={exerciseDone}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        exerciseDone
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                          : 'bg-purple-600 hover:bg-purple-500 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {exerciseDone ? 'Exercise Logged (+20%)' : 'Mark Exercise Done'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{lesson.practiceExercise}</p>
                </div>

                {/* Interactive Mastery Quiz */}
                <div className="rounded-2xl border border-white/10 bg-[#070711]/80 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4" />
                      Knowledge Check Quiz
                    </h3>
                    {quizSubmitted && (
                      <span
                        className={`text-xs font-semibold ${
                          quizPassed ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        Score: {quizCorrectCount}/{lesson.quiz.length}{' '}
                        {quizPassed ? '· Passed (+35 XP)' : '· Review explanations & retry'}
                      </span>
                    )}
                  </div>

                  {lesson.quiz.map((q, qIdx) => {
                    const chosen = answers[qIdx];
                    return (
                      <div key={q.question} className="space-y-2 pb-3 border-b border-white/10 last:border-b-0 last:pb-0">
                        <p className="text-xs font-medium text-white">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = chosen === optIdx;
                            const isCorrect = optIdx === q.correctIndex;
                            let style =
                              'border-white/10 bg-[#101020]/70 text-slate-300 hover:border-purple-400/40';
                            if (quizSubmitted) {
                              if (isCorrect) {
                                style = 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100';
                              } else if (isSelected) {
                                style = 'border-rose-400/50 bg-rose-500/15 text-rose-100';
                              }
                            } else if (isSelected) {
                              style = 'border-cyan-400 bg-cyan-500/20 text-white';
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={quizSubmitted}
                                onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                                className={`w-full text-left rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${style}`}
                              >
                                <span>{opt}</span>
                                {quizSubmitted && isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                )}
                                {quizSubmitted && isSelected && !isCorrect && (
                                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className="text-[11px] text-[#A1A1AA] pt-1">
                            <strong className="text-slate-200">Explanation:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between pt-1">
                    {!quizSubmitted ? (
                      <MagneticButton
                        variant="primary"
                        disabled={Object.keys(answers).length < lesson.quiz.length}
                        onClick={handleSubmitQuiz}
                        className="rounded-xl px-4 py-2 text-xs"
                      >
                        Check Answers
                      </MagneticButton>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAnswers({});
                          setQuizSubmitted(false);
                        }}
                        className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        Retry Quiz
                      </button>
                    )}
                  </div>
                </div>

                {/* Verified External Resources */}
                <div className="rounded-2xl border border-white/10 bg-[#070711]/75 p-4 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Third-Party Reference Platforms (External)
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(lesson.verifiedResources.length
                      ? lesson.verifiedResources
                      : hubs.map((h) => ({ ...h, note: 'Verified external hub' }))
                    ).map((res) => (
                      <a
                        key={res.url + res.title}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-white/10 bg-[#101020]/75 hover:border-cyan-400/45 p-3 flex items-center justify-between gap-2 text-xs transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{res.title}</div>
                          <div className="text-[11px] text-[#A1A1AA] truncate">
                            {res.provider} · {res.note}
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </GradientBorder>

          {/* Stream-matched Learning Hubs */}
          <SpotlightCard className="p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white">
              Verified Learning Hubs for Your Stream ({state.profile.stream.replace(/_/g, ' ')})
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {hubs.map((hub) => (
                <a
                  key={hub.url}
                  href={hub.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-white/10 bg-[#070711]/75 hover:border-cyan-400/45 p-3 flex items-center justify-between gap-2 text-xs transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{hub.title}</div>
                    <div className="text-[#A1A1AA]">{hub.provider}</div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#06B6D4] shrink-0" />
                </a>
              ))}
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
};
