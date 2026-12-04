import type { AppRoute } from '../types/career';

export type GuidedTourPhase = 'idle' | 'welcome' | 'active' | 'complete';

export interface GuidedTourStep {
  id: AppRoute;
  title: string;
  message: string;
}

export const ORBIT_WELCOME_MESSAGE =
  "Hey there! Welcome to CareerOS. I'm Orbit, your personal AI career companion. I'll take you on a quick tour and show you how everything works, one step at a time.";

export const ORBIT_COMPLETION_MESSAGE =
  "That's your CareerOS journey! You now know what each part of your career workspace can do. I'm here whenever you need help. Let's start building your future together!";

export const GUIDED_TOUR_STEPS: GuidedTourStep[] = [
  {
    id: 'discovery',
    title: 'Career Discovery',
    message:
      "Let's start with Career Discovery. This is where you explore career paths that match your interests, education, skills and ambitions. It helps you understand which directions might suit you.",
  },
  {
    id: 'roadmap',
    title: 'Smart Roadmap',
    message:
      'Once you discover your career direction, Smart Roadmap helps you plan the journey. It creates personalised steps and milestones to help you move towards your goals.',
  },
  {
    id: 'skills',
    title: 'Skill Development',
    message:
      'Here, you can identify the skills you need, develop them through learning activities and track your progress as you improve.',
  },
  {
    id: 'projects',
    title: 'Project Studio',
    message:
      'Learning is only the beginning. Project Studio helps you turn your knowledge into practical projects that demonstrate what you can actually build.',
  },
  {
    id: 'opportunities',
    title: 'Opportunity Radar',
    message:
      'Opportunity Radar helps you discover relevant internships, jobs, competitions and other opportunities that can help you move forward.',
  },
  {
    id: 'identity',
    title: 'Professional Identity',
    message:
      'This is where you build your professional presence. You can improve your resume, organise your profile and present your skills and projects professionally.',
  },
  {
    id: 'progress',
    title: 'Progress Tracking',
    message:
      'Finally, Progress Tracking helps you monitor your achievements, completed milestones, learning progress and overall career growth.',
  },
];
