import { useId, useRef, type ComponentType } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react';
import {
  ArrowRight,
  Compass,
  FileBadge2,
  FolderKanban,
  GraduationCap,
  Map,
  Radar,
  Sparkles,
} from 'lucide-react';
import GradientBorder from './GradientBorder';
import MagneticButton from './MagneticButton';
import OrbitOrb from './OrbitOrb';
import SpotlightCard from './SpotlightCard';

/**
 * Scroll-driven SVG path career journey for CareerOS.
 *
 * Attribution (Skiper 19):
 * - Original source & inspiration: Skiper UI — Skiper 19
 * - Author: @gurvinder-singh02 (https://gxuri.me)
 * - Original inspiration: https://comgio.ai/
 * Adapted for React + Motion + CareerOS neon rainbow glassmorphism theme.
 */

const SKIPER19_PATH =
  'M876.605 394.131C788.982 335.917 696.198 358.139 691.836 416.303C685.453 501.424 853.722 498.43 941.95 409.714C1016.1 335.156 1008.64 186.907 906.167 142.846C807.014 100.212 712.699 198.494 789.049 245.127C889.053 306.207 986.062 116.979 840.548 43.3233C743.932 -5.58141 678.027 57.1682 672.279 112.188C666.53 167.208 712.538 172.943 736.353 163.088C760.167 153.234 764.14 120.924 746.651 93.3868C717.461 47.4252 638.894 77.8642 601.018 116.979C568.164 150.908 557 201.079 576.467 246.924C593.342 286.664 630.24 310.55 671.68 302.614C756.114 286.446 729.747 206.546 681.86 186.442C630.54 164.898 492 209.318 495.026 287.644C496.837 334.494 518.402 366.466 582.455 367.287C680.013 368.538 771.538 299.456 898.634 292.434C1007.02 286.446 1192.67 309.384 1242.36 382.258C1266.99 418.39 1273.65 443.108 1247.75 474.477C1217.32 511.33 1149.4 511.259 1096.84 466.093C1044.29 420.928 1029.14 380.576 1033.97 324.172C1038.31 273.428 1069.55 228.986 1117.2 216.384C1152.2 207.128 1188.29 213.629 1194.45 245.127C1201.49 281.062 1132.22 280.104 1100.44 272.673C1065.32 264.464 1044.22 234.837 1032.77 201.413C1019.29 162.061 1029.71 131.126 1056.44 100.965C1086.19 67.4032 1143.96 54.5526 1175.78 86.1513C1207.02 117.17 1186.81 143.379 1156.22 166.691C1112.57 199.959 1052.57 186.238 999.784 155.164C957.312 130.164 899.171 63.7054 931.284 26.3214C952.068 2.12513 996.288 3.87363 1007.22 43.58C1018.15 83.2749 1003.56 122.644 975.969 163.376C948.377 204.107 907.272 255.122 913.558 321.045C919.727 385.734 990.968 497.068 1063.84 503.35C1111.46 507.456 1166.79 511.984 1175.68 464.527C1191.52 379.956 1101.26 334.985 1030.29 377.017C971.109 412.064 956.297 483.647 953.797 561.655C947.587 755.413 1197.56 941.828 936.039 1140.66C745.771 1285.32 321.926 950.737 134.536 1202.19C-6.68295 1391.68 -53.4837 1655.38 131.935 1760.5C478.381 1956.91 1124.19 1515 1201.28 1997.83C1273.66 2451.23 100.805 1864.7 303.794 2668.89';

interface JourneyMilestone {
  id: string;
  step: string;
  label: string;
  heading: string;
  description: string;
  highlights: string[];
  icon: ComponentType<{ className?: string }>;
  side: 'left' | 'right';
  accentClass: string;
}

const MILESTONES: JourneyMilestone[] = [
  {
    id: 'journey-discovery',
    step: '01',
    label: 'Career Discovery',
    heading: 'Discover your direction.',
    description:
      'Explore your interests, strengths and possibilities. Discover career paths that match your ambitions.',
    highlights: [
      'Career exploration',
      'Interest assessment',
      'Personalised career recommendations',
    ],
    icon: Compass,
    side: 'left',
    accentClass: 'text-[#A855F7] border-purple-400/35 bg-purple-500/10',
  },
  {
    id: 'journey-roadmap',
    step: '02',
    label: 'Smart Roadmap',
    heading: 'Turn ambition into a plan.',
    description:
      'Transform your career goals into a clear, achievable roadmap with milestones and actionable steps.',
    highlights: [
      'Personalised learning roadmaps',
      'Milestones',
      'Learning tasks',
      'Career planning',
    ],
    icon: Map,
    side: 'right',
    accentClass: 'text-[#3B82F6] border-blue-400/35 bg-blue-500/10',
  },
  {
    id: 'journey-skills',
    step: '03',
    label: 'Skill Development',
    heading: 'Build skills that matter.',
    description:
      'Identify the skills you need, develop them systematically and track your progress.',
    highlights: ['Skill tracking', 'Skill development', 'Learning progress'],
    icon: GraduationCap,
    side: 'left',
    accentClass: 'text-[#06B6D4] border-cyan-400/35 bg-cyan-500/10',
  },
  {
    id: 'journey-projects',
    step: '04',
    label: 'Project Studio',
    heading: 'Learn by building.',
    description:
      'Turn your knowledge into practical experience through meaningful projects.',
    highlights: [
      'Project ideas',
      'Project planning',
      'Practical development',
      'Portfolio building',
    ],
    icon: FolderKanban,
    side: 'right',
    accentClass: 'text-[#EC4899] border-pink-400/35 bg-pink-500/10',
  },
  {
    id: 'journey-opportunities',
    step: '05',
    label: 'Opportunity Radar',
    heading: 'Find your next opportunity.',
    description:
      'Explore opportunities that help you move closer to your career goals.',
    highlights: [
      'Internships',
      'Jobs',
      'Career opportunities',
      'Opportunity discovery',
    ],
    icon: Radar,
    side: 'left',
    accentClass: 'text-[#06B6D4] border-cyan-400/35 bg-cyan-500/10',
  },
  {
    id: 'journey-identity',
    step: '06',
    label: 'Professional Identity',
    heading: 'Present your potential.',
    description:
      'Build a professional identity that showcases your skills, projects and achievements.',
    highlights: ['Resume development', 'Professional profile', 'Personal branding'],
    icon: FileBadge2,
    side: 'right',
    accentClass: 'text-[#A855F7] border-purple-400/35 bg-purple-500/10',
  },
];

const ORBIT_CAPABILITIES = [
  'Career discovery and career decisions',
  'Personalised learning roadmaps',
  'Skill development',
  'Project guidance',
  'Resume improvement',
  'Interview preparation',
  'Career planning and progress',
];

interface LinePathProps {
  className?: string;
  scrollYProgress: MotionValue<number>;
  reduceMotion: boolean;
}

const LinePath = ({ className = '', scrollYProgress, reduceMotion }: LinePathProps) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `skiper-neon-grad-${uid}`;
  const glowId = `skiper-neon-glow-${uid}`;

  // All Motion transforms declared cleanly at the top level of LinePath
  const pathLength = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [1, 1] : [0.06, 1]
  );
  const strokeOpacity = useTransform(
    scrollYProgress,
    [0, 0.08, 1],
    reduceMotion ? [0.85, 0.85, 0.85] : [0.5, 0.95, 1]
  );

  return (
    <svg
      viewBox="-70 0 1380 2700"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1200" y2="2670" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="35%" stopColor="#EC4899" />
          <stop offset="68%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <filter id={glowId} x="-15%" y="-5%" width="130%" height="110%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Subtle faint guide rail so the full career path remains legible */}
      <path
        d={SKIPER19_PATH}
        stroke="rgba(168, 85, 247, 0.16)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* Scroll-driven glowing neon stroke */}
      <motion.path
        d={SKIPER19_PATH}
        stroke={`url(#${gradId})`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        filter={reduceMotion ? undefined : `url(#${glowId})`}
        style={{
          pathLength,
          opacity: strokeOpacity,
        }}
      />
    </svg>
  );
};

interface CareerJourneyScrollProps {
  onStartJourney: () => void;
  onExploreGuest: () => void;
  onOpenOrbit: () => void;
}

export default function CareerJourneyScroll({
  onStartJourney,
  onExploreGuest,
  onOpenOrbit,
}: CareerJourneyScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 78%', 'end 88%'],
  });

  return (
    <section
      ref={containerRef}
      id="career-journey"
      aria-label="CareerOS Interactive Career Journey"
      className="relative overflow-hidden border-t border-white/10 bg-[#070711] py-20 sm:py-28"
    >
      {/* Subtle Ambient Background Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 55% 32% at 20% 18%, rgba(168,85,247,0.12), transparent 65%), radial-gradient(ellipse 50% 30% at 80% 48%, rgba(59,130,246,0.11), transparent 65%), radial-gradient(ellipse 55% 32% at 35% 82%, rgba(6,182,212,0.11), transparent 65%)',
        }}
      />

      {/* Continuous Scroll-Driven Skiper 19 SVG Path */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-8 left-0 w-14 sm:w-20 md:inset-x-0 md:mx-auto md:w-full md:max-w-5xl z-0"
      >
        <LinePath
          scrollYProgress={scrollYProgress}
          reduceMotion={reduceMotion}
          className="h-full w-full opacity-75 md:opacity-90"
        />
      </div>

      {/* Foreground Content Layer */}
      <div className="relative z-10 max-w-6xl mx-auto pl-12 pr-4 sm:pl-16 sm:pr-6 md:px-8 space-y-14 sm:space-y-20">
        {/* Intro Marker */}
        <motion.div
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: reduceMotion ? 0 : 0.55 }}
          className="max-w-xl md:mx-auto md:text-center space-y-2"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#06B6D4]">
            <Sparkles className="w-3.5 h-3.5" />
            Your CareerOS Journey
          </span>
          <h2 className="font-display text-[20px] sm:text-[24px] font-semibold text-white leading-snug">
            Follow the path from first spark to career readiness
          </h2>
          <p className="text-[13.5px] sm:text-sm text-[#A1A1AA]">
            Scroll through every stage of how CareerOS turns ambition into daily execution.
          </p>
        </motion.div>

        {/* SECTIONS 1 - 6: Alternating Career Milestones */}
        <div className="space-y-12 sm:space-y-16">
          {MILESTONES.map((item) => {
            const Icon = item.icon;
            const isLeft = item.side === 'left';

            return (
              <div
                key={item.id}
                id={item.id}
                className={`flex w-full ${
                  isLeft ? 'md:justify-start' : 'md:justify-end'
                }`}
              >
                <motion.article
                  initial={
                    reduceMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 24 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="w-full md:w-[47%] lg:w-[45%]"
                >
                  <SpotlightCard className="p-5 sm:p-6 bg-[#101020]/85 backdrop-blur-xl">
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${item.accentClass}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{item.label}</span>
                        </span>
                        <span className="font-mono text-xs text-[#A1A1AA]">
                          {item.step} / 07
                        </span>
                      </div>

                      <h3 className="font-display text-[17px] sm:text-[19px] font-semibold text-white leading-snug">
                        {item.heading}
                      </h3>

                      <p className="text-[13.5px] sm:text-sm text-[#A1A1AA] leading-relaxed">
                        {item.description}
                      </p>

                      <ul className="flex flex-wrap gap-1.5 pt-1">
                        {item.highlights.map((hl) => (
                          <li
                            key={hl}
                            className="rounded-lg border border-white/10 bg-[#070711]/80 px-2.5 py-1 text-[12px] text-slate-200"
                          >
                            {hl}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </SpotlightCard>
                </motion.article>
              </div>
            );
          })}
        </div>

        {/* SECTION 7 — ORBIT AI: FEATURED INTRODUCTION */}
        <motion.div
          id="journey-orbit-ai"
          initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: reduceMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl mx-auto pt-4"
        >
          <GradientBorder innerClassName="p-6 sm:p-8 lg:p-10 relative overflow-hidden">
            {/* Subtle luminous purple, cyan, and pink lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-[#A855F7]/18 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-[#06B6D4]/16 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/3 w-48 h-48 rounded-full bg-[#EC4899]/10 blur-3xl"
            />

            <div className="relative z-10 grid md:grid-cols-12 gap-8 items-center">
              {/* Featured Orbit AI Orb Focal Point */}
              <div className="md:col-span-4 flex flex-col items-center justify-center gap-4 py-2">
                <div className="relative flex items-center justify-center p-6 rounded-full bg-[#070711]/75 border border-white/10 shadow-[0_0_50px_-10px_rgba(168,85,247,0.45)]">
                  <OrbitOrb state="idle" size="lg" />
                </div>
                <span className="text-[11px] font-mono text-cyan-300">
                  07 / 07 · AI Career Mentor
                </span>
              </div>

              {/* Orbit AI Explanation & Capabilities */}
              <div className="md:col-span-8 space-y-4">
                <div>
                  <span className="text-xs font-medium text-[#06B6D4]">
                    Your Personal AI Career Companion.
                  </span>
                  <h3 className="font-display text-[22px] sm:text-[26px] font-semibold text-white mt-0.5 leading-tight">
                    Meet Orbit AI.
                  </h3>
                </div>

                <p className="text-[13.5px] sm:text-sm text-slate-300 leading-relaxed">
                  A personalised AI assistant that understands your career journey and helps you
                  make smarter decisions.
                </p>

                <div className="grid sm:grid-cols-2 gap-2">
                  {ORBIT_CAPABILITIES.map((cap) => (
                    <div
                      key={cap}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#070711]/75 px-3 py-2 text-xs text-slate-200"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-[#A855F7] to-[#06B6D4] shrink-0" />
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <MagneticButton
                    variant="primary"
                    onClick={onOpenOrbit}
                    className="rounded-xl px-5 py-2.5 text-[13px] sm:text-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Ask Orbit</span>
                  </MagneticButton>
                  <span className="text-xs text-[#A1A1AA]">
                    Connected directly to your live Orbit AI assistant.
                  </span>
                </div>
              </div>
            </div>
          </GradientBorder>
        </motion.div>

        {/* SECTION 8 — FINAL DESTINATION */}
        <motion.div
          id="journey-final-cta"
          initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: reduceMotion ? 0 : 0.55 }}
          className="max-w-3xl mx-auto text-center pt-4"
        >
          <SpotlightCard className="p-7 sm:p-10 space-y-4 bg-[#101020]/90">
            <span className="text-xs font-medium text-[#EC4899]">
              Your Next Chapter
            </span>
            <h3 className="font-display text-[22px] sm:text-[28px] font-semibold text-white leading-tight">
              Ready to build your future?
            </h3>
            <p className="text-[13.5px] sm:text-sm text-[#A1A1AA] max-w-xl mx-auto leading-relaxed">
              Discover your potential, build your skills and let Orbit AI guide your career journey.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <MagneticButton
                variant="primary"
                onClick={onStartJourney}
                className="rounded-xl px-6 py-3 text-[13px] sm:text-sm"
              >
                <span>START YOUR JOURNEY</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
              <button
                type="button"
                onClick={onExploreGuest}
                className="rounded-xl border border-white/15 bg-[#070711]/80 hover:border-cyan-400/50 px-4 py-2.5 text-xs sm:text-[13px] font-medium text-slate-200 hover:text-white transition-colors cursor-pointer"
              >
                Explore as Guest
              </button>
            </div>
          </SpotlightCard>
        </motion.div>
      </div>
    </section>
  );
}
