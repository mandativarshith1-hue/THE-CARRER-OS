export type EducationLevel =
  | 'high_school'
  | 'diploma'
  | 'undergraduate'
  | 'graduate'
  | 'postgraduate'
  | 'working_professional'
  | 'career_switcher';

export type EducationStream =
  | 'engineering_tech'
  | 'medical_healthcare'
  | 'commerce_finance'
  | 'arts_design_humanities'
  | 'science_research'
  | 'vocational_diploma'
  | 'other';

export type LearningStyle =
  | 'hands_on_projects'
  | 'visual_videos'
  | 'structured_reading'
  | 'interactive_mentoring';

export type WorkPreference =
  | 'remote'
  | 'hybrid'
  | 'onsite'
  | 'flexible';

export interface UserProfile {
  displayName: string;
  educationLevel: EducationLevel;
  stream: EducationStream;
  degreeOrQualification: string;
  institution: string;
  yearOrExperience: string;
  interests: string[];
  currentSkills: string[];
  strengths: string[];
  improvementAreas: string[];
  ambitions: string;
  learningStyle: LearningStyle;
  hoursPerWeek: number;
  preferredRegion: string;
  workPreference: WorkPreference;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface CareerMatch {
  id: string;
  title: string;
  matchScore: number; // 0-100
  tagline: string;
  whyItMatches: string;
  dayInLife: string;
  relevantSkillsUserHas: string[];
  skillsToDevelop: string[];
  typicalResponsibilities: string[];
  learningRequirements: string;
  progressionPath: string[];
  projectIdeas: string[];
  relatedOpportunities: string[];
  compensationNote: string; // Explicitly labelled estimate/region/uncertainty
}

export type AISourceMode = 'gemini' | 'openrouter' | 'offline_preview';

export interface CareerDiscoveryResult {
  analysisSummary: string;
  strengthsObserved: string[];
  growthOpportunities: string[];
  recommendations: CareerMatch[];
  generatedAt: string;
  sourceMode: AISourceMode;
  disclaimer: string;
}

export type TaskFrequency = 'daily' | 'weekly' | 'monthly';

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  frequency: TaskFrequency;
  phase: string; // e.g., "Week 1: Foundations"
  estimatedMinutes: number;
  skillTag: string;
  completed: boolean;
  xpReward: number;
  xpAwarded?: boolean; // Prevents repeated XP farming on toggle
  completedAt?: string;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  timeframe: string; // e.g., "Week 1-2", "Month 1"
  objectives: string[];
  assessment: string;
  suggestedProject: string;
  requiredSkills: string[];
}

export interface CareerRoadmap {
  id: string;
  careerTitle: string;
  hoursPerWeek: number;
  overview: string;
  estimatedDuration: string;
  milestones: RoadmapMilestone[];
  tasks: RoadmapTask[];
  generatedAt: string;
  sourceMode: AISourceMode;
}

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export interface SkillQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SkillLesson {
  skillName: string;
  level: SkillLevel;
  summary: string;
  keyConcepts: { title: string; explanation: string; example: string }[];
  practiceExercise: string;
  quiz: SkillQuizQuestion[];
  verifiedResources: { title: string; provider: string; url: string; note: string }[];
  sourceMode: AISourceMode;
}

export interface TrackedSkill {
  id: string;
  name: string;
  category: string;
  level: SkillLevel;
  progress: number; // 0-100
  lessonsCompleted: number;
  quizzesPassed: number;
  lastPracticedAt?: string;
}

export type ProjectStatus = 'planned' | 'in_progress' | 'completed';

export interface ProjectStep {
  id: string;
  title: string;
  done: boolean;
}

export interface CareerProject {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedHours: number;
  requiredSkills: string[];
  techOrToolsStack: string[];
  steps: ProjectStep[];
  status: ProjectStatus;
  notes: string;
  portfolioSummary: string;
  createdAt: string;
  updatedAt: string;
  xpAwardedForCompletion?: boolean;
}

export type OpportunityCategory =
  | 'internship'
  | 'job'
  | 'hackathon'
  | 'competition'
  | 'scholarship'
  | 'workshop';

export type ApplicationStatus = 'none' | 'interested' | 'applied' | 'completed';

export interface OpportunityItem {
  id: string;
  title: string;
  organization: string;
  category: OpportunityCategory;
  location: string;
  remoteFriendly: boolean;
  skills: string[];
  streams: EducationStream[];
  summary: string;
  sourceName: string;
  sourceUrl: string;
  lastChecked: string;
  isExampleListing: boolean;
}

export interface SavedOpportunityState {
  opportunityId: string;
  status: ApplicationStatus;
  notes?: string;
  updatedAt: string;
}

export interface ResumeExperience {
  id: string;
  role: string;
  organization: string;
  duration: string;
  bullets: string[];
}

export interface ResumeEducation {
  id: string;
  degree: string;
  institution: string;
  year: string;
  details: string;
}

export interface ResumeData {
  fullName: string;
  headline: string;
  email: string;
  location: string;
  links: string;
  summary: string;
  education: ResumeEducation[];
  experience: ResumeExperience[];
  projects: { id: string; name: string; description: string; tools: string }[];
  skills: string[];
  achievements: string[];
  linkedinHeadline: string;
  linkedinAbout: string;
  updatedAt: string;
}

export interface InterviewQuestion {
  id: string;
  category: 'technical' | 'behavioral' | 'role_scenario';
  question: string;
  whatInterviewersLookFor: string;
}

export interface InterviewFeedback {
  strengths: string[];
  improvements: string[];
  sampleStrongStructure: string;
  clarityScore: number; // 1-10
  disclaimer: string;
  sourceMode: AISourceMode;
}

export interface WikipediaArticleSource {
  title: string;
  description?: string;
  extract: string;
  url: string;
}

export interface YoutubeVideoResource {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  thumbnailUrl: string;
  duration?: string;
  watchUrl: string;
  embedUrl: string;
}

export interface YoutubeDiscoveryResult {
  mode: 'youtube_api' | 'search_fallback';
  query: string;
  searchUrl: string;
  videos: YoutubeVideoResource[];
  notice: string;
}

export interface RoadmapTopicDetails {
  topicTitle: string;
  shortExplanation: string;
  beginnerSummary: string;
  whatYouWillLearn: string[];
  whyItMattersForCareer: string;
  keyConcepts: { name: string; explanation: string }[];
  estimatedLearningTime: string | null;
  writtenSummary: {
    simpleExplanation: string;
    keyTakeaways: string[];
    practicalExample: string;
    learningOrder: string[];
    practiceTask: string;
  };
  wikipediaSources: WikipediaArticleSource[];
  youtube: YoutubeDiscoveryResult;
  sourceMode: AISourceMode;
}

export interface OrbitMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sourceMode?: AISourceMode;
  model?: string;
  wikipediaSources?: WikipediaArticleSource[];
  youtubeResources?: YoutubeDiscoveryResult;
  proposedAction?: {
    type: 'add_task' | 'create_project' | 'navigate';
    label: string;
    payload: Record<string, unknown>;
    executed?: boolean;
  };
}

export type GuidedTourStatus = 'not_started' | 'completed' | 'skipped';

export interface UserPreferences {
  voiceOutputEnabled: boolean;
  saveOrbitHistory: boolean;
  weeklyDigestReminders: boolean;
  reducedMotionOverride: boolean;
  guidedTourStatus?: GuidedTourStatus;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface ProgressStats {
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  weeklyActivity: { day: string; actions: number }[];
  awardedActionKeys: string[]; // Deduplication ledger so XP cannot be farmed
  badges: AchievementBadge[];
}

export interface CareerOSState {
  profile: UserProfile;
  discovery: CareerDiscoveryResult | null;
  favoriteCareerIds: string[];
  selectedCareer: CareerMatch | null;
  roadmap: CareerRoadmap | null;
  skills: TrackedSkill[];
  projects: CareerProject[];
  savedOpportunities: Record<string, SavedOpportunityState>;
  resume: ResumeData;
  orbitHistory: OrbitMessage[];
  preferences: UserPreferences;
  progress: ProgressStats;
}

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'discovery'
  | 'roadmap'
  | 'skills'
  | 'projects'
  | 'opportunities'
  | 'identity'
  | 'progress'
  | 'settings';
