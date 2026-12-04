import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  Sparkles,
  Wrench,
  X,
  Youtube,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { requestRoadmapTopicDetails } from '../lib/api';
import type { RoadmapTopicDetails, YoutubeVideoResource } from '../types/career';

export interface SelectedRoadmapTopic {
  kind: 'task' | 'milestone';
  id: string;
  title: string;
  description?: string;
  phase?: string;
  skillTag?: string;
  estimatedMinutes?: number;
  objectives?: string[];
  suggestedProject?: string;
  completed: boolean;
}

interface RoadmapTopicPanelProps {
  topic: SelectedRoadmapTopic | null;
  careerTitle?: string;
  skillLevel?: string;
  onClose: () => void;
  onToggleCompleted: () => void;
  onAskOrbit?: (topicTitle: string) => void;
}

export const RoadmapTopicPanel: React.FC<RoadmapTopicPanelProps> = ({
  topic,
  careerTitle,
  skillLevel,
  onClose,
  onToggleCompleted,
  onAskOrbit,
}) => {
  const reduceMotion = useReducedMotion();
  const [details, setDetails] = useState<RoadmapTopicDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeVideo, setActiveVideo] = useState<YoutubeVideoResource | null>(null);

  useEffect(() => {
    if (!topic) {
      setDetails(null);
      setActiveVideo(null);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setActiveVideo(null);

    requestRoadmapTopicDetails({
      topicTitle: topic.title,
      topicDescription: topic.description,
      phase: topic.phase,
      skillTag: topic.skillTag,
      careerTitle,
      skillLevel,
      estimatedMinutes: topic.estimatedMinutes,
      objectives: topic.objectives,
      suggestedProject: topic.suggestedProject,
    })
      .then((res) => {
        if (!cancelled) {
          setDetails(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Unable to load detailed topic resources right now.'
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    topic?.id,
    topic?.title,
    topic?.description,
    topic?.phase,
    topic?.skillTag,
    topic?.estimatedMinutes,
    careerTitle,
    skillLevel,
  ]);

  useEffect(() => {
    if (!topic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeVideo) {
          setActiveVideo(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topic, activeVideo, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {topic && (
        <div
          className="fixed inset-0 z-[60] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="roadmap-topic-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Slide-over Dark Glass Panel */}
          <motion.aside
            initial={reduceMotion ? { opacity: 1 } : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-2xl bg-[#070711]/95 backdrop-blur-2xl border-l border-white/12 flex flex-col h-full shadow-[0_0_60px_rgba(0,0,0,0.7)]"
          >
            {/* Sticky Header */}
            <div className="px-5 py-4 border-b border-white/10 bg-[#101020]/80 flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                  <span className="px-2.5 py-0.5 rounded-full border border-purple-400/35 bg-[#A855F7]/15 text-purple-200">
                    {topic.phase || (topic.kind === 'milestone' ? 'Milestone' : 'Roadmap Topic')}
                  </span>
                  {topic.skillTag && (
                    <span className="px-2.5 py-0.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 text-cyan-200">
                      {topic.skillTag}
                    </span>
                  )}
                  {(details?.estimatedLearningTime || topic.estimatedMinutes) && (
                    <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
                      <Clock className="w-3 h-3 text-cyan-300" />
                      {details?.estimatedLearningTime || `~${topic.estimatedMinutes} mins`}
                    </span>
                  )}
                </div>

                <h2 id="roadmap-topic-title" className="text-lg font-bold text-white leading-snug">
                  {topic.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl border border-white/10 bg-[#070711]/70 text-[#A1A1AA] hover:text-white hover:border-white/25 transition-colors cursor-pointer shrink-0"
                aria-label="Close topic details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* Embedded Video Player View */}
              {activeVideo && (
                <div className="rounded-2xl border border-cyan-400/35 bg-[#101020]/90 overflow-hidden space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveVideo(null)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#070711]/80 hover:border-cyan-400/45 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to Topic Resources
                    </button>
                    <a
                      href={activeVideo.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      <span>Open on YouTube</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-white/10">
                    <iframe
                      src={activeVideo.embedUrl}
                      title={activeVideo.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-white">{activeVideo.title}</h3>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      {activeVideo.channelTitle}
                      {activeVideo.duration ? ` · ${activeVideo.duration}` : ''}
                    </p>
                  </div>
                </div>
              )}

              {loading && (
                <div className="rounded-2xl border border-white/10 bg-[#101020]/70 p-6 flex items-center gap-3 text-sm text-cyan-200">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400 shrink-0" />
                  <span>Loading topic summary, Wikipedia context, and YouTube resources...</span>
                </div>
              )}

              {errorMsg && !loading && (
                <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200 space-y-2">
                  <p>{errorMsg}</p>
                  {topic.description && (
                    <p className="text-slate-200 leading-relaxed pt-1">{topic.description}</p>
                  )}
                </div>
              )}

              {details && !loading && (
                <>
                  {/* A. Topic Overview */}
                  <section className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Topic Overview
                    </h3>
                    <div className="rounded-2xl border border-white/10 bg-[#101020]/75 p-4 space-y-3">
                      <p className="text-sm text-slate-100 leading-relaxed">
                        {details.shortExplanation}
                      </p>
                      <div className="rounded-xl border border-purple-400/20 bg-[#A855F7]/10 p-3 text-xs text-purple-100 leading-relaxed">
                        <span className="font-semibold text-purple-200">Beginner Summary: </span>
                        {details.beginnerSummary}
                      </div>
                      <div className="text-xs text-[#CBD5E1] leading-relaxed">
                        <span className="font-semibold text-white">Why it matters: </span>
                        {details.whyItMattersForCareer}
                      </div>
                      {details.whatYouWillLearn.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold text-white mb-1.5">
                            What you will learn
                          </div>
                          <ul className="space-y-1 text-xs text-[#CBD5E1]">
                            {details.whatYouWillLearn.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-cyan-400 mt-0.5">•</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {details.keyConcepts.length > 0 && (
                        <div className="pt-1 space-y-2">
                          <div className="text-xs font-semibold text-white">
                            Key Concepts &amp; Subtopics
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {details.keyConcepts.map((kc, idx) => (
                              <div
                                key={idx}
                                className="rounded-xl border border-white/10 bg-[#070711]/70 p-3"
                              >
                                <div className="text-xs font-semibold text-cyan-200">{kc.name}</div>
                                <div className="text-[11.5px] text-[#A1A1AA] mt-1 leading-relaxed">
                                  {kc.explanation}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* B & C. YouTube Learning Resources */}
                  {!activeVideo && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                          <Youtube className="w-4 h-4 text-rose-400" />
                          YouTube Learning Resources
                        </h3>
                        <a
                          href={details.youtube.searchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
                        >
                          <span>Search on YouTube</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>

                      {details.youtube.mode === 'youtube_api' &&
                      details.youtube.videos.length > 0 ? (
                        <div className="space-y-2.5">
                          {details.youtube.videos.map((video) => (
                            <div
                              key={video.videoId}
                              className="rounded-2xl border border-white/10 bg-[#101020]/80 p-3 flex flex-col sm:flex-row gap-3.5 hover:border-purple-400/35 transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => setActiveVideo(video)}
                                className="relative w-full sm:w-44 aspect-video rounded-xl overflow-hidden bg-black shrink-0 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                                aria-label={`Play ${video.title} inside CareerOS`}
                              >
                                <img
                                  src={video.thumbnailUrl}
                                  alt={video.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                                  <span className="w-10 h-10 rounded-full bg-[#070711]/85 border border-white/30 flex items-center justify-center text-white">
                                    <Play className="w-4 h-4 fill-white ml-0.5" />
                                  </span>
                                </div>
                                {video.duration && (
                                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white">
                                    {video.duration}
                                  </span>
                                )}
                              </button>

                              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                                <div>
                                  <h4 className="text-[13px] font-semibold text-white line-clamp-2">
                                    {video.title}
                                  </h4>
                                  <p className="text-[11px] text-cyan-300 mt-0.5">
                                    {video.channelTitle}
                                  </p>
                                  {video.description && (
                                    <p className="text-[11.5px] text-[#A1A1AA] mt-1 line-clamp-2">
                                      {video.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setActiveVideo(video)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#A855F7]/20 border border-purple-400/40 hover:bg-[#A855F7]/30 px-2.5 py-1 text-[11px] font-semibold text-purple-100 cursor-pointer"
                                  >
                                    <Play className="w-3 h-3" />
                                    Play in CareerOS
                                  </button>
                                  <a
                                    href={video.watchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#070711]/70 hover:border-white/30 px-2.5 py-1 text-[11px] font-medium text-slate-200"
                                  >
                                    <span>Open on YouTube</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-white/10 bg-[#101020]/75 p-4 space-y-3">
                          <p className="text-xs text-[#CBD5E1] leading-relaxed">
                            {details.youtube.notice}
                          </p>
                          <a
                            href={details.youtube.searchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl border border-purple-400/40 bg-gradient-to-r from-[#A855F7]/20 to-[#06B6D4]/20 hover:from-[#A855F7]/30 hover:to-[#06B6D4]/30 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
                          >
                            <Youtube className="w-4 h-4 text-rose-400" />
                            <span>Search YouTube: &quot;{details.youtube.query}&quot;</span>
                            <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
                          </a>
                        </div>
                      )}
                    </section>
                  )}

                  {/* D. Written Topic Summary (Always Provided) */}
                  <section className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4" />
                      Written Study Summary
                    </h3>
                    <div className="rounded-2xl border border-white/10 bg-[#101020]/75 p-4 space-y-4 text-xs text-[#CBD5E1] leading-relaxed">
                      <div>
                        <div className="font-semibold text-white mb-1">Simple Explanation</div>
                        <p>{details.writtenSummary.simpleExplanation}</p>
                      </div>

                      {details.writtenSummary.keyTakeaways.length > 0 && (
                        <div>
                          <div className="font-semibold text-white mb-1.5">Key Takeaways</div>
                          <ul className="space-y-1">
                            {details.writtenSummary.keyTakeaways.map((k, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-emerald-400 mt-0.5">✓</span>
                                <span>{k}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="rounded-xl border border-cyan-400/20 bg-[#070711]/70 p-3">
                        <div className="font-semibold text-cyan-200 mb-1">Practical Example</div>
                        <p>{details.writtenSummary.practicalExample}</p>
                      </div>

                      {details.writtenSummary.learningOrder.length > 0 && (
                        <div>
                          <div className="font-semibold text-white mb-1.5 flex items-center gap-1.5">
                            <ListChecks className="w-3.5 h-3.5 text-purple-300" />
                            Suggested Learning Order
                          </div>
                          <ol className="space-y-1.5 list-decimal list-inside">
                            {details.writtenSummary.learningOrder.map((step, idx) => (
                              <li key={idx}>{step}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3">
                        <div className="font-semibold text-emerald-200 mb-1 flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5" />
                          Quick Practice Task
                        </div>
                        <p className="text-emerald-50/90">{details.writtenSummary.practiceTask}</p>
                      </div>
                    </div>
                  </section>

                  {/* Verified Wikipedia Reference (if found) */}
                  {details.wikipediaSources.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4" />
                        Wikipedia Reference
                      </h3>
                      {details.wikipediaSources.map((wiki) => (
                        <div
                          key={wiki.url}
                          className="rounded-2xl border border-cyan-400/25 bg-[#101020]/75 p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">{wiki.title}</span>
                            <a
                              href={wiki.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
                            >
                              <span>Read on Wikipedia</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                          <p className="text-xs text-[#CBD5E1] leading-relaxed">{wiki.extract}</p>
                        </div>
                      ))}
                    </section>
                  )}
                </>
              )}
            </div>

            {/* Sticky Footer Controls */}
            <div className="px-5 py-3.5 border-t border-white/10 bg-[#101020]/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
              {onAskOrbit ? (
                <button
                  type="button"
                  onClick={() => onAskOrbit(topic.title)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#070711]/80 hover:border-purple-400/45 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  <span>Ask Orbit AI</span>
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={onToggleCompleted}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  topic.completed
                    ? 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'glow-cta text-white'
                }`}
              >
                {topic.completed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Completed</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4" />
                    <span>Mark Topic Completed</span>
                  </>
                )}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
