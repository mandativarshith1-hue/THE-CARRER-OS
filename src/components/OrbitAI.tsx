import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ExternalLink,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PlayCircle,
  RotateCcw,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCareerOS } from '../context/CareerOSContext';
import { requestOrbitChat } from '../lib/api';
import { CURATED_OPPORTUNITIES } from '../lib/defaults';
import {
  GUIDED_TOUR_STEPS,
  ORBIT_COMPLETION_MESSAGE,
  ORBIT_WELCOME_MESSAGE,
} from '../lib/guidedTour';
import { computeCareerReadiness } from '../lib/readiness';
import { loadOrbPosition, saveOrbPosition } from '../lib/storage';
import type { AppRoute, OrbitMessage } from '../types/career';
import { GradientBorder, OrbitOrb, type OrbitVisualState } from './effects';

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Safely renders inline **bold**, `code`, and https:// [markdown](url) links as React nodes.
 */
function renderOrbitRichText(text: string): React.ReactNode {
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
        >
          {linkMatch[1]}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-white/10 text-cyan-200 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const OrbitAI: React.FC = () => {
  const {
    state,
    orbitOpen,
    setOrbitOpen,
    appendOrbitMessage,
    markOrbitActionExecuted,
    clearOrbitHistory,
    addCustomRoadmapTask,
    addProject,
    updatePreferences,
    navigate,
    tourPhase,
    tourStep,
    beginTourSteps,
    nextTourStep,
    prevTourStep,
    skipGuidedTour,
    completeGuidedTour,
  } = useCareerOS();

  const reduceMotion = useReducedMotion();
  const [input, setInput] = useState('');
  const [orbState, setOrbState] = useState<OrbitVisualState>('idle');
  const [expanded, setExpanded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [failedMessageText, setFailedMessageText] = useState<string | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const saved = loadOrbPosition();
    if (saved) return saved;
    if (typeof window !== 'undefined') {
      return {
        x: Math.max(16, window.innerWidth - 88),
        y: Math.max(16, window.innerHeight - 92),
      };
    }
    return { x: 24, y: 24 };
  });

  const dragRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const inFlightRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    const clampToViewport = () => {
      setPos((prev) => ({
        x: Math.min(Math.max(12, prev.x), Math.max(12, window.innerWidth - 76)),
        y: Math.min(Math.max(12, prev.y), Math.max(12, window.innerHeight - 76)),
      }));
    };
    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, []);

  useEffect(() => {
    if (orbitOpen) {
      listEndRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }, [orbitOpen, state.orbitHistory.length, orbState, reduceMotion]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  const speakReply = (text: string) => {
    if (!ttsSupported || !state.preferences.voiceOutputEnabled) return;
    try {
      window.speechSynthesis.cancel();
      const cleaned = text.replace(/[*_`#]/g, '').slice(0, 600);
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = 1.02;
      utterance.onstart = () => setOrbState('speaking');
      utterance.onend = () => setOrbState('idle');
      utterance.onerror = () => setOrbState('idle');
      window.speechSynthesis.speak(utterance);
    } catch {
      setOrbState('idle');
    }
  };

  const toggleVoiceInput = () => {
    setVoiceNotice(null);
    if (!speechSupported) {
      setVoiceNotice('Voice recognition is not supported in this browser. You can type your message below.');
      return;
    }

    if (orbState === 'listening') {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setOrbState('idle');
      return;
    }

    const Win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!RecognitionCtor) return;

    const recognition = new RecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setInput((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
      }
    };
    recognition.onerror = (event) => {
      setOrbState('idle');
      if (event?.error === 'not-allowed' || event?.error === 'service-not-allowed') {
        setVoiceNotice('Microphone permission was denied. Enable mic access in your browser or use text chat.');
      } else if (event?.error === 'no-speech') {
        setVoiceNotice('No speech was detected. Try speaking again or type your message.');
      } else if (event?.error !== 'aborted') {
        setVoiceNotice('Voice input encountered an issue. Text chat remains ready.');
      }
    };
    recognition.onend = () => {
      setOrbState((curr) => (curr === 'listening' ? 'idle' : curr));
    };

    recognitionRef.current = recognition;
    setOrbState('listening');
    try {
      recognition.start();
    } catch {
      setOrbState('idle');
      setVoiceNotice('Could not start microphone input. Please use text chat.');
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    const nextX = Math.min(Math.max(12, dragRef.current.origX + dx), window.innerWidth - 76);
    const nextY = Math.min(Math.max(12, dragRef.current.origY + dy), window.innerHeight - 76);
    setPos({ x: nextX, y: nextY });
  };

  const onPointerUp = () => {
    if (!dragRef.current.dragging) return;
    dragRef.current.dragging = false;
    if (dragRef.current.moved) {
      saveOrbPosition(pos);
    } else {
      setOrbitOpen(!orbitOpen);
    }
  };

  const buildPersonalizedContext = () => {
    const tasks = state.roadmap?.tasks ?? [];
    const pendingTasks = tasks.filter((t) => !t.completed);
    const completedTasks = tasks.filter((t) => t.completed);
    const readiness = computeCareerReadiness(state);

    const trackedOpps = Object.values(state.savedOpportunities)
      .filter((o) => o.status !== 'none')
      .map((o) => {
        const meta = CURATED_OPPORTUNITIES.find((item) => item.id === o.opportunityId);
        return `${meta?.title || o.opportunityId} (${o.status})`;
      });

    return {
      displayName: state.profile.displayName || 'Explorer',
      educationLevel: state.profile.educationLevel,
      stream: state.profile.stream,
      degreeOrQualification: state.profile.degreeOrQualification,
      institution: state.profile.institution,
      yearOrExperience: state.profile.yearOrExperience,
      interests: state.profile.interests,
      currentSkills: state.profile.currentSkills,
      strengths: state.profile.strengths,
      improvementAreas: state.profile.improvementAreas,
      ambitions: state.profile.ambitions,
      learningStyle: state.profile.learningStyle,
      hoursPerWeek: state.profile.hoursPerWeek,
      preferredRegion: state.profile.preferredRegion,
      workPreference: state.profile.workPreference,
      careerGoal: state.selectedCareer?.title || undefined,
      careerTagline: state.selectedCareer?.tagline || undefined,
      roadmapOverview: state.roadmap?.overview || undefined,
      pendingTasksCount: pendingTasks.length,
      completedTasksCount: completedTasks.length,
      nextPendingTasks: pendingTasks.slice(0, 5).map((t) => t.title),
      completedTaskTitles: completedTasks.slice(0, 5).map((t) => t.title),
      skillsSummary: state.skills.slice(0, 10).map((s) => `${s.name} (${s.level}, ${s.progress}%)`),
      projectsCount: state.projects.length,
      projectsSummary: state.projects.slice(0, 6).map((p) => `${p.title} [${p.status}]`),
      readinessScore: readiness.totalScore,
      xp: state.progress.xp,
      streakDays: state.progress.streakDays,
      opportunitiesTracked: trackedOpps.slice(0, 6),
    };
  };

  const sendMessage = async (textOverride?: string, isRetry = false) => {
    const text = (textOverride ?? input).trim();
    if (!text || inFlightRef.current || orbState === 'thinking') return;

    inFlightRef.current = true;
    if (!textOverride && !isRetry) setInput('');
    setErrorMsg(null);
    setFailedMessageText(null);
    setVoiceNotice(null);

    const historySnapshot = state.orbitHistory.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (!isRetry) {
      const userMsg: OrbitMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };
      appendOrbitMessage(userMsg);
    }

    setOrbState('thinking');

    try {
      const res = await requestOrbitChat({
        message: text,
        history: historySnapshot,
        context: buildPersonalizedContext(),
      });

      const assistantMsg: OrbitMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
        sourceMode: res.sourceMode,
        model: res.model,
        wikipediaSources: res.wikipediaSources,
        youtubeResources: res.youtubeResources,
        proposedAction: res.proposedAction,
      };
      appendOrbitMessage(assistantMsg);
      setOrbState('idle');
      speakReply(res.reply);
    } catch (err) {
      setOrbState('error');
      setFailedMessageText(text);
      setErrorMsg(
        err instanceof Error ? err.message : 'Orbit AI is temporarily unavailable. Please retry.'
      );
    } finally {
      inFlightRef.current = false;
    }
  };

  const handleConfirmAction = (msg: OrbitMessage) => {
    if (!msg.proposedAction || msg.proposedAction.executed) return;
    const { type, payload } = msg.proposedAction;
    if (type === 'add_task') {
      addCustomRoadmapTask({
        title: String(payload.title || 'Orbit suggested task'),
        description: String(payload.description || ''),
        frequency:
          payload.frequency === 'daily' || payload.frequency === 'monthly'
            ? payload.frequency
            : 'weekly',
        estimatedMinutes: Number(payload.estimatedMinutes) || 30,
        skillTag: String(payload.skillTag || 'Focus'),
      });
    } else if (type === 'create_project') {
      addProject({
        title: String(payload.title || 'Orbit Suggested Project'),
        description: String(payload.description || 'Created with Orbit AI guidance.'),
        difficulty: 'beginner',
        estimatedHours: Number(payload.estimatedHours) || 8,
        requiredSkills: [],
        techOrToolsStack: [],
        steps: [{ id: 's1', title: 'Define scope and deliverables', done: false }],
        status: 'planned',
        notes: '',
        portfolioSummary: '',
      });
    } else if (type === 'navigate' && typeof payload.route === 'string') {
      navigate(payload.route as AppRoute);
    }
    markOrbitActionExecuted(msg.id);
  };

  const handleNewConversation = () => {
    clearOrbitHistory();
    setErrorMsg(null);
    setFailedMessageText(null);
    setVoiceNotice(null);
    setOrbState('idle');
    if (ttsSupported) window.speechSynthesis.cancel();
  };

  const isTourMode = tourPhase !== 'idle';
  const currentTourStep = tourPhase === 'active' ? GUIDED_TOUR_STEPS[tourStep] : null;
  const visualState: OrbitVisualState =
    orbState !== 'idle' ? orbState : orbitOpen ? 'open' : 'idle';

  const orbStatusLabel =
    visualState === 'thinking'
      ? 'Orbit AI is thinking'
      : visualState === 'listening'
      ? 'Orbit AI is listening'
      : visualState === 'speaking'
      ? 'Orbit AI is speaking'
      : visualState === 'error'
      ? 'Orbit AI error'
      : 'Orbit AI ready';

  return (
    <>
      {/* Draggable Floating Neon Rainbow Orb (Visible on Every Page) */}
      {!isTourMode && (
        <button
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
          aria-label={orbStatusLabel}
          title="Orbit AI — Click to open chat or drag to move"
          className="fixed z-50 w-14 h-14 rounded-full flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <OrbitOrb state={visualState} size="md" />
        </button>
      )}

      {/* Expandable Full / Compact Chat Interface */}
      <AnimatePresence>
        {orbitOpen && (
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.96 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed z-50 ${
              isTourMode
                ? 'bottom-3 inset-x-3 h-auto max-h-[38vh] sm:max-h-none sm:inset-x-auto sm:right-6 sm:bottom-6 sm:top-16 sm:h-auto sm:w-[430px] lg:right-8 lg:w-[500px]'
                : expanded
                ? 'inset-3 sm:inset-6 md:inset-10 lg:left-auto lg:right-8 lg:top-8 lg:bottom-8 lg:w-[560px]'
                : 'bottom-20 right-3 sm:right-6 w-[calc(100vw-1.5rem)] sm:w-[410px] max-h-[78vh]'
            }`}
            role="dialog"
            aria-label="Orbit AI Career Assistant"
          >
            <GradientBorder className="h-full shadow-2xl" innerClassName="h-full flex flex-col overflow-hidden">
              {/* Header */}
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-[#070711]/85">
                <div className="flex items-center gap-3 min-w-0">
                  <OrbitOrb state={visualState} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-sm font-semibold text-white">Orbit AI</h2>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 text-cyan-300">
                        {visualState}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A1A1AA] truncate">
                      {state.selectedCareer
                        ? `Context: ${state.selectedCareer.title}`
                        : 'Personal AI Career Companion'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !state.preferences.voiceOutputEnabled;
                        updatePreferences({ voiceOutputEnabled: next });
                        if (!next) {
                          window.speechSynthesis.cancel();
                          setOrbState((s) => (s === 'speaking' ? 'idle' : s));
                        }
                      }}
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        state.preferences.voiceOutputEnabled
                          ? 'text-cyan-300 bg-cyan-500/15'
                          : 'text-[#A1A1AA] hover:text-white hover:bg-white/10'
                      }`}
                      title={
                        state.preferences.voiceOutputEnabled
                          ? 'Mute Orbit AI voice output'
                          : 'Enable Orbit AI voice output'
                      }
                      aria-label="Toggle voice output"
                    >
                      {state.preferences.voiceOutputEnabled ? (
                        <Volume2 className="w-4 h-4" />
                      ) : (
                        <VolumeX className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
                    title={expanded ? 'Minimize chat' : 'Expand full chat'}
                    aria-label={expanded ? 'Minimize chat' : 'Expand full chat'}
                  >
                    {expanded ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>

                  {state.orbitHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={handleNewConversation}
                      className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
                      title="Start new conversation"
                      aria-label="Start new conversation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (ttsSupported) window.speechSynthesis.cancel();
                      if (isTourMode) {
                        skipGuidedTour();
                      } else {
                        setOrbitOpen(false);
                      }
                    }}
                    className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
                    aria-label={isTourMode ? 'Skip introduction and close' : 'Close Orbit AI'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Guided Tour Interactive Introduction Card */}
              {isTourMode && (
                <div className="px-4 py-3.5 border-b border-purple-500/25 bg-gradient-to-br from-[#A855F7]/12 via-[#101020]/95 to-[#06B6D4]/12 space-y-3 shrink-0">
                  {tourPhase === 'welcome' && (
                    <div className="space-y-3">
                      <div className="text-[11px] font-mono text-cyan-300">
                        Guided Workspace Introduction
                      </div>
                      <p className="text-[13px] text-slate-100 leading-relaxed">
                        {ORBIT_WELCOME_MESSAGE}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={beginTourSteps}
                          className="glow-cta rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Let&apos;s Explore
                        </button>
                        <button
                          type="button"
                          onClick={skipGuidedTour}
                          className="rounded-xl border border-white/15 bg-[#070711]/70 hover:border-white/30 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                        >
                          Maybe Later
                        </button>
                      </div>
                    </div>
                  )}

                  {tourPhase === 'active' && currentTourStep && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-cyan-300">
                          STEP {tourStep + 1} OF {GUIDED_TOUR_STEPS.length}
                        </span>
                        <span className="text-xs font-semibold text-purple-200">
                          {currentTourStep.title}
                        </span>
                      </div>

                      <motion.p
                        key={currentTourStep.id}
                        initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.22 }}
                        className="text-[13px] text-slate-100 leading-relaxed"
                      >
                        {currentTourStep.message}
                      </motion.p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={prevTourStep}
                            disabled={tourStep === 0}
                            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#070711]/75 hover:border-cyan-400/45 px-3 py-1.5 text-xs font-medium text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Previous
                          </button>
                          <button
                            type="button"
                            onClick={nextTourStep}
                            className="inline-flex items-center gap-1 glow-cta rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <span>
                              {tourStep === GUIDED_TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={skipGuidedTour}
                          className="text-[11.5px] font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
                        >
                          Skip Introduction
                        </button>
                      </div>
                    </div>
                  )}

                  {tourPhase === 'complete' && (
                    <div className="space-y-3">
                      <div className="text-[11px] font-mono text-emerald-300">
                        Tour Complete · Ready to Begin
                      </div>
                      <p className="text-[13px] text-slate-100 leading-relaxed">
                        {ORBIT_COMPLETION_MESSAGE}
                      </p>
                      <button
                        type="button"
                        onClick={completeGuidedTour}
                        className="inline-flex items-center gap-1.5 glow-cta rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        <span>Go to My Dashboard</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Messages */}
              <div
                className={`flex-1 overflow-y-auto p-4 space-y-3 bg-[#070711]/55 ${
                  isTourMode ? 'min-h-[110px]' : 'min-h-[250px]'
                }`}
              >
                {state.orbitHistory.length === 0 && (
                  <div className="space-y-3 text-xs text-slate-300">
                    <p className="leading-relaxed">
                      Hi {state.profile.displayName || 'there'}! I&apos;m Orbit AI. Ask me about
                      your career matches, roadmap tasks, skill drills, resume polish, or interview
                      prep.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'What should I work on first today?',
                        'Explain my career match options',
                        'Suggest a realistic goal for this week',
                      ].map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt)}
                          className="text-left px-3 py-1.5 rounded-xl border border-purple-400/25 bg-[#101020]/85 hover:border-cyan-400/60 text-[11px] text-cyan-200 transition-colors cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {state.orbitHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-3.5 text-[13px] leading-relaxed ${
                      msg.role === 'user'
                        ? 'ml-8 bg-gradient-to-br from-[#A855F7]/25 to-[#3B82F6]/20 border border-purple-400/35 text-white'
                        : 'mr-4 bg-[#101020]/90 border border-white/10 text-slate-200'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{renderOrbitRichText(msg.content)}</div>
                    {msg.role === 'assistant' && msg.wikipediaSources && msg.wikipediaSources.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-white/10 space-y-1.5">
                        <div className="text-[10.5px] font-medium text-cyan-300 flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          Verified Wikipedia Reference
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.wikipediaSources.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-2 py-1 text-[11px] font-medium text-cyan-200 transition-colors"
                            >
                              <span>Wikipedia: {src.title}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                    {msg.role === 'assistant' && msg.youtubeResources && (
                      <div className="mt-2 pt-2 border-t border-white/10 space-y-1.5">
                        <div className="text-[10.5px] font-medium text-purple-300 flex items-center gap-1">
                          <PlayCircle className="w-3 h-3" />
                          {msg.youtubeResources.mode === 'youtube_api' &&
                          msg.youtubeResources.videos.length > 0
                            ? 'YouTube Learning Videos'
                            : 'YouTube Study Search'}
                        </div>
                        {msg.youtubeResources.mode === 'youtube_api' &&
                        msg.youtubeResources.videos.length > 0 ? (
                          <div className="space-y-1">
                            {msg.youtubeResources.videos.slice(0, 2).map((vid) => (
                              <a
                                key={vid.videoId}
                                href={vid.watchUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between gap-2 rounded-lg border border-purple-400/25 bg-[#070711]/70 hover:border-purple-400/50 px-2.5 py-1.5 text-[11px] text-slate-200 transition-colors"
                              >
                                <span className="truncate font-medium">{vid.title}</span>
                                <span className="inline-flex items-center gap-1 text-purple-300 shrink-0">
                                  {vid.duration || 'Watch'}
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </span>
                              </a>
                            ))}
                          </div>
                        ) : (
                          <a
                            href={msg.youtubeResources.searchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/30 bg-[#A855F7]/12 hover:bg-[#A855F7]/22 px-2.5 py-1 text-[11px] font-medium text-purple-200 transition-colors"
                          >
                            <span>Search YouTube: {msg.youtubeResources.query}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    )}
                    {msg.role === 'assistant' && msg.sourceMode === 'offline_preview' && (
                      <div className="mt-1.5 text-[10px] text-amber-300">
                        Offline Preview Fallback (no live AI key configured)
                      </div>
                    )}
                    {msg.proposedAction && (
                      <div className="mt-2.5 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          disabled={msg.proposedAction.executed}
                          onClick={() => handleConfirmAction(msg)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/45 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-60 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          {msg.proposedAction.executed
                            ? 'Action Applied'
                            : `Confirm: ${msg.proposedAction.label}`}
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {orbState === 'thinking' && (
                  <div className="mr-8 rounded-2xl p-3 bg-[#101020]/85 border border-cyan-400/25 text-xs text-cyan-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Orbit AI is thinking...
                  </div>
                )}

                {errorMsg && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 space-y-2">
                    <div>{errorMsg}</div>
                    {failedMessageText && (
                      <button
                        type="button"
                        onClick={() => void sendMessage(failedMessageText, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 hover:bg-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Retry Message
                      </button>
                    )}
                  </div>
                )}
                <div ref={listEndRef} />
              </div>

              {/* Voice Status Notice */}
              {(orbState === 'listening' || voiceNotice) && (
                <div
                  className={`px-3.5 py-2 border-t text-[11px] flex items-center justify-between gap-2 ${
                    orbState === 'listening'
                      ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200'
                      : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <span>
                    {orbState === 'listening'
                      ? 'Microphone listening — speak now or click mic to stop.'
                      : voiceNotice}
                  </span>
                  {voiceNotice && (
                    <button
                      type="button"
                      onClick={() => setVoiceNotice(null)}
                      className="text-amber-200 hover:text-white cursor-pointer"
                      aria-label="Dismiss voice notice"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Multiline Input Bar (Enter to send, Shift+Enter for newline) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
                className="p-3 border-t border-white/10 bg-[#070711]/90 flex items-end gap-2"
              >
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  disabled={!speechSupported}
                  className={`p-2.5 rounded-xl border transition-colors shrink-0 ${
                    !speechSupported
                      ? 'border-white/5 bg-[#101020]/40 text-slate-600 cursor-not-allowed'
                      : orbState === 'listening'
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 cursor-pointer'
                      : 'border-white/10 bg-[#101020] text-[#A1A1AA] hover:text-white cursor-pointer'
                  }`}
                  title={
                    !speechSupported
                      ? 'Voice input not supported in this browser'
                      : orbState === 'listening'
                      ? 'Stop listening'
                      : 'Voice input'
                  }
                  aria-label={orbState === 'listening' ? 'Stop listening' : 'Voice input'}
                >
                  {orbState === 'listening' ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder={
                    orbState === 'listening'
                      ? 'Listening for voice...'
                      : 'Ask Orbit AI... (Shift+Enter for new line)'
                  }
                  className="input-cosmic flex-1 px-3.5 py-2 text-[13px] resize-none leading-snug max-h-28"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || orbState === 'thinking'}
                  className="p-2.5 rounded-xl glow-cta text-white disabled:opacity-50 cursor-pointer shrink-0"
                  aria-label="Send message to Orbit AI"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </GradientBorder>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
