import { motion, useReducedMotion } from 'motion/react';
import {
  Award,
  Compass,
  FileBadge2,
  FolderKanban,
  GraduationCap,
  Map,
  Sparkles,
} from 'lucide-react';

interface MediaPanel {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  spanClass: string;
  accent: string;
  icon: typeof Compass;
  metrics: { label: string; value: string }[];
  visualType: 'discovery' | 'roadmap' | 'skills' | 'projects' | 'identity' | 'orbit';
}

const PANELS: MediaPanel[] = [
  {
    id: 'discovery',
    tag: 'MODULE 01',
    title: 'AI Career Discovery Engine',
    subtitle: 'Maps any academic stream—engineering, medical, commerce, arts, or science—into 5 explained career tracks.',
    spanClass: 'md:col-span-7',
    accent: 'from-[#A855F7]/25 via-[#3B82F6]/15 to-transparent border-purple-500/30',
    icon: Compass,
    metrics: [
      { label: 'Streams Supported', value: 'All Fields' },
      { label: 'Match Depth', value: '5 Paths + Compare' },
    ],
    visualType: 'discovery',
  },
  {
    id: 'orbit',
    tag: 'ORBIT AI',
    title: 'Context-Aware Mentor',
    subtitle: 'Floating neon orb on every page with voice support and confirmed actions.',
    spanClass: 'md:col-span-5',
    accent: 'from-[#06B6D4]/25 via-[#EC4899]/15 to-transparent border-cyan-400/35',
    icon: Sparkles,
    metrics: [
      { label: 'Modes', value: 'Gemini + Offline' },
      { label: 'Control', value: 'User-Confirmed' },
    ],
    visualType: 'orbit',
  },
  {
    id: 'roadmap',
    tag: 'MODULE 02',
    title: 'Smart Paced Roadmap',
    subtitle: 'Daily, weekly, and monthly milestones calibrated to your real weekly hours.',
    spanClass: 'md:col-span-4',
    accent: 'from-[#3B82F6]/25 via-[#06B6D4]/15 to-transparent border-blue-400/30',
    icon: Map,
    metrics: [
      { label: 'Pacing', value: '2–45 hrs/wk' },
      { label: 'Checkpoints', value: 'XP Verified' },
    ],
    visualType: 'roadmap',
  },
  {
    id: 'skills',
    tag: 'MODULE 03',
    title: 'Adaptive Skill Studio',
    subtitle: 'Concepts, 25-min exercises, mastery quizzes, and verified hubs.',
    spanClass: 'md:col-span-4',
    accent: 'from-[#EC4899]/25 via-[#A855F7]/15 to-transparent border-pink-400/30',
    icon: GraduationCap,
    metrics: [
      { label: 'Levels', value: '3 Tiers' },
      { label: 'Verification', value: 'Mini Quizzes' },
    ],
    visualType: 'skills',
  },
  {
    id: 'identity',
    tag: 'MODULE 04 & 06',
    title: 'Projects, A4 PDF & Interviews',
    subtitle: 'Step-by-step portfolio builds, honest A4 resume export, and AI mock interview coaching.',
    spanClass: 'md:col-span-4',
    accent: 'from-[#A855F7]/20 via-[#06B6D4]/20 to-transparent border-cyan-400/30',
    icon: FileBadge2,
    metrics: [
      { label: 'Export', value: 'A4 PDF' },
      { label: 'Coaching', value: 'Clarity Rubric' },
    ],
    visualType: 'identity',
  },
];

/**
 * Responsive animated bento media grid showcasing live CareerOS module visuals.
 */
export default function HeroMediaGrid() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 lg:gap-5">
      {PANELS.map((panel, index) => {
        const Icon = panel.icon;
        return (
          <motion.article
            key={panel.id}
            initial={
              reduceMotion
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 28, scale: 0.97 }
            }
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: reduceMotion ? 0 : 0.55,
              delay: reduceMotion ? 0 : index * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            whileHover={reduceMotion ? undefined : { y: -4 }}
            className={`group relative overflow-hidden rounded-3xl border bg-[#101020]/80 backdrop-blur-xl p-5 sm:p-6 bg-gradient-to-br ${panel.accent} ${panel.spanClass} shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)] transition-colors hover:border-cyan-400/60`}
          >
            {/* Subtle corner shimmer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 w-36 h-36 rounded-full bg-gradient-to-br from-[#A855F7]/20 to-[#06B6D4]/15 blur-2xl group-hover:scale-125 transition-transform duration-500"
            />

            <div className="relative z-10 flex flex-col justify-between h-full gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-wide text-cyan-300">
                    <Icon className="w-3.5 h-3.5 text-purple-300" />
                    {panel.tag}
                  </span>
                  <h3 className="font-display text-[15px] sm:text-[17px] font-semibold text-white">
                    {panel.title}
                  </h3>
                  <p className="text-[13px] sm:text-[13.5px] text-[#A1A1AA] leading-relaxed max-w-lg">
                    {panel.subtitle}
                  </p>
                </div>
              </div>

              {/* Embedded Stylized CareerOS Preview Graphic */}
              <div className="rounded-2xl border border-white/10 bg-[#070711]/85 p-3.5 space-y-2.5">
                {panel.visualType === 'discovery' && (
                  <div className="space-y-2">
                    {[
                      { role: 'AI Product Engineer', pct: 92, bar: 'from-[#A855F7] to-[#06B6D4]' },
                      { role: 'Clinical Informatics Analyst', pct: 86, bar: 'from-[#EC4899] to-[#3B82F6]' },
                      { role: 'FP&A Strategy Analyst', pct: 81, bar: 'from-[#3B82F6] to-[#06B6D4]' },
                    ].map((row) => (
                      <div key={row.role} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-200 font-medium">{row.role}</span>
                          <span className="font-mono text-cyan-300">{row.pct}% fit</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${row.bar}`}
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {panel.visualType === 'orbit' && (
                  <div className="flex items-center gap-3">
                    <div className="relative w-12 h-12 shrink-0 rounded-full bg-gradient-to-tr from-[#A855F7] via-[#EC4899] to-[#06B6D4] p-[2px]">
                      <div className="w-full h-full rounded-full bg-[#070711] flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-cyan-300" />
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-300 leading-relaxed">
                      <span className="text-cyan-300 font-mono block">LIVE CONTEXT SYNC</span>
                      Reads your goal, pending tasks, and skills to suggest one realistic next move.
                    </div>
                  </div>
                )}

                {panel.visualType === 'roadmap' && (
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="px-2 py-1 rounded-lg bg-purple-500/15 border border-purple-400/30 text-purple-200">
                      Daily · 35m
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-200">
                      Weekly · Quiz
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-200">
                      Monthly · Ship
                    </span>
                  </div>
                )}

                {panel.visualType === 'skills' && (
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <Award className="w-3.5 h-3.5" /> Concept Quiz
                    </span>
                    <span className="font-mono text-pink-300">Beginner → Advanced</span>
                  </div>
                )}

                {panel.visualType === 'identity' && (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <FolderKanban className="w-3.5 h-3.5 text-cyan-300" />
                      Portfolio → Resume → Interview
                    </span>
                    <span className="font-mono text-purple-300">ATS Clean</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px]">
                  {panel.metrics.map((m) => (
                    <div key={m.label}>
                      <span className="text-[#A1A1AA]">{m.label}: </span>
                      <span className="text-white font-medium">{m.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.article>
        );
      })}
    </div>
  );
}
