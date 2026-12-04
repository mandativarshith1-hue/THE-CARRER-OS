import type { CareerOSState } from '../types/career';

export interface ReadinessBreakdown {
  totalScore: number; // 0-100
  factors: {
    label: string;
    score: number;
    maxScore: number;
    detail: string;
  }[];
}

/**
 * Transparent Career Readiness Index (explicitly educational progress metric,
 * NOT an employment probability guarantee).
 */
export function computeCareerReadiness(state: CareerOSState): ReadinessBreakdown {
  const profilePoints = state.profile.onboardingCompleted ? 15 : state.profile.displayName ? 6 : 0;
  const goalPoints = state.selectedCareer ? 15 : state.discovery ? 6 : 0;

  const totalTasks = state.roadmap?.tasks.length ?? 0;
  const completedTasks = state.roadmap?.tasks.filter((t) => t.completed).length ?? 0;
  const roadmapPoints = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 25) : 0;

  const skillsCount = state.skills.length;
  const avgSkillProgress =
    skillsCount > 0
      ? state.skills.reduce((sum, s) => sum + s.progress, 0) / skillsCount
      : 0;
  const skillsPoints = Math.round((avgSkillProgress / 100) * 20);

  const completedProjects = state.projects.filter((p) => p.status === 'completed').length;
  const inProgressProjects = state.projects.filter((p) => p.status === 'in_progress').length;
  const projectPoints = Math.min(15, completedProjects * 8 + inProgressProjects * 4);

  const hasResume = Boolean(
    state.resume.summary.trim() || state.resume.skills.length > 0 || state.resume.education.length > 0
  );
  const trackedOpps = Object.values(state.savedOpportunities).filter((o) => o.status !== 'none').length;
  const identityPoints = (hasResume ? 6 : 0) + Math.min(4, trackedOpps * 2);

  const totalScore = Math.min(
    100,
    profilePoints + goalPoints + roadmapPoints + skillsPoints + projectPoints + identityPoints
  );

  return {
    totalScore,
    factors: [
      {
        label: 'Profile Calibration',
        score: profilePoints,
        maxScore: 15,
        detail: state.profile.onboardingCompleted ? 'Onboarding complete' : 'Complete onboarding',
      },
      {
        label: 'Career Direction',
        score: goalPoints,
        maxScore: 15,
        detail: state.selectedCareer ? state.selectedCareer.title : 'Select primary career goal',
      },
      {
        label: 'Roadmap Execution',
        score: roadmapPoints,
        maxScore: 25,
        detail: totalTasks > 0 ? `${completedTasks}/${totalTasks} tasks complete` : 'Generate a roadmap',
      },
      {
        label: 'Skill Mastery',
        score: skillsPoints,
        maxScore: 20,
        detail: skillsCount > 0 ? `${Math.round(avgSkillProgress)}% avg across ${skillsCount} skills` : 'Practice a skill',
      },
      {
        label: 'Practical Projects',
        score: projectPoints,
        maxScore: 15,
        detail: `${completedProjects} completed, ${inProgressProjects} active`,
      },
      {
        label: 'Professional Identity',
        score: identityPoints,
        maxScore: 10,
        detail: hasResume ? 'Resume started' : 'Build resume & track opportunities',
      },
    ],
  };
}

export function computeLevelFromXP(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / 200) + 1;
  const titles = [
    'Explorer',
    'Pathfinder',
    'Builder',
    'Specialist',
    'Strategist',
    'Career Architect',
  ];
  const title = titles[Math.min(titles.length - 1, level - 1)];
  const floorXp = (level - 1) * 200;
  const ceilXp = level * 200;
  return {
    level,
    title,
    currentLevelXp: safeXp - floorXp,
    nextLevelXp: 200,
    progressPercent: Math.round(((safeXp - floorXp) / (ceilXp - floorXp)) * 100),
  };
}
