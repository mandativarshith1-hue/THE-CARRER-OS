import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { createEmptyCareerOSState } from '../lib/defaults';
import {
  clearGuestState,
  loadGuestState,
  loadLocalDevSession,
  loadLocalDevUserState,
  migrateGuestWorkToUser,
  saveFirestoreUserState,
  saveGuestState,
  saveLocalDevSession,
  saveLocalDevUserState,
} from '../lib/storage';
import { fetchApiHealth, type ApiHealthStatus } from '../lib/api';
import { GUIDED_TOUR_STEPS, type GuidedTourPhase } from '../lib/guidedTour';
import type {
  AppRoute,
  ApplicationStatus,
  CareerDiscoveryResult,
  CareerMatch,
  CareerOSState,
  CareerProject,
  CareerRoadmap,
  OrbitMessage,
  ProjectStatus,
  ResumeData,
  SkillLevel,
  TrackedSkill,
  UserPreferences,
  UserProfile,
} from '../types/career';

export type AuthMode = 'unauthenticated' | 'guest' | 'firebase' | 'local_dev';

export interface AuthUser {
  uid: string;
  displayName: string;
  email: string;
  mode: AuthMode;
}

interface CareerOSContextValue {
  route: AppRoute;
  navigate: (route: AppRoute) => void;
  authUser: AuthUser | null;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  migrationBanner: string | null;
  dismissMigrationBanner: () => void;
  apiHealth: ApiHealthStatus;
  refreshApiHealth: () => Promise<void>;
  state: CareerOSState;
  orbitOpen: boolean;
  setOrbitOpen: (open: boolean) => void;
  navMenuOpen: boolean;
  setNavMenuOpen: (open: boolean) => void;
  tourPhase: GuidedTourPhase;
  tourStep: number;
  startGuidedTour: (forceReplay?: boolean) => void;
  beginTourSteps: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  skipGuidedTour: () => void;
  completeGuidedTour: () => void;
  enterAsGuest: (targetRoute?: AppRoute) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>, markOnboarded?: boolean) => void;
  setDiscoveryResult: (result: CareerDiscoveryResult) => void;
  toggleFavoriteCareer: (careerId: string) => void;
  selectPrimaryCareer: (career: CareerMatch) => void;
  setCareerRoadmap: (roadmap: CareerRoadmap) => void;
  toggleRoadmapTask: (taskId: string) => void;
  addCustomRoadmapTask: (task: {
    title: string;
    description: string;
    frequency?: 'daily' | 'weekly' | 'monthly';
    estimatedMinutes?: number;
    skillTag?: string;
  }) => void;
  upsertSkill: (name: string, category: string, level: SkillLevel, progressDelta?: number, quizPassed?: boolean) => void;
  addProject: (project: Omit<CareerProject, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProject: (id: string, patch: Partial<CareerProject>) => void;
  deleteProject: (id: string) => void;
  updateOpportunityStatus: (opportunityId: string, status: ApplicationStatus, notes?: string) => void;
  updateResume: (patch: Partial<ResumeData>) => void;
  appendOrbitMessage: (msg: OrbitMessage) => void;
  markOrbitActionExecuted: (msgId: string) => void;
  clearOrbitHistory: () => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetAllUserData: () => Promise<void>;
}

const CareerOSContext = createContext<CareerOSContextValue | null>(null);

function awardXpAndUnlock(
  prev: CareerOSState,
  actionKey: string | null,
  xpAmount: number,
  badgeId?: string
): CareerOSState {
  const today = new Date().toISOString().slice(0, 10);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayLabel = dayNames[new Date().getDay()];

  let nextXp = prev.progress.xp;
  const nextKeys = [...prev.progress.awardedActionKeys];
  let didEarnAction = false;

  if (actionKey && !nextKeys.includes(actionKey)) {
    nextKeys.push(actionKey);
    nextXp += xpAmount;
    didEarnAction = true;
  } else if (!actionKey && xpAmount > 0) {
    nextXp += xpAmount;
    didEarnAction = true;
  }

  let streakDays = prev.progress.streakDays;
  if (prev.progress.lastActiveDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    streakDays = prev.progress.lastActiveDate === yesterday ? streakDays + 1 : 1;
  }

  const weeklyActivity = prev.progress.weeklyActivity.map((item) =>
    item.day === todayLabel && didEarnAction ? { ...item, actions: item.actions + 1 } : item
  );

  const badges = prev.progress.badges.map((b) =>
    b.id === badgeId && !b.unlockedAt ? { ...b, unlockedAt: new Date().toISOString() } : b
  );

  return {
    ...prev,
    progress: {
      ...prev.progress,
      xp: nextXp,
      streakDays,
      lastActiveDate: today,
      weeklyActivity,
      awardedActionKeys: nextKeys,
      badges,
    },
  };
}

export const CareerOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [migrationBanner, setMigrationBanner] = useState<string | null>(null);
  const [state, setState] = useState<CareerOSState>(() => createEmptyCareerOSState());
  const [orbitOpen, setOrbitOpen] = useState(false);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [tourPhase, setTourPhase] = useState<GuidedTourPhase>('idle');
  const [tourStep, setTourStep] = useState(0);
  const authUserRef = useRef<AuthUser | null>(null);
  authUserRef.current = authUser;
  const routeRef = useRef<AppRoute>('landing');
  routeRef.current = route;
  const stateRef = useRef<CareerOSState>(state);
  stateRef.current = state;
  const [apiHealth, setApiHealth] = useState<ApiHealthStatus>({
    ok: false,
    geminiConfigured: false,
    model: null,
  });

  const refreshApiHealth = useCallback(async () => {
    const status = await fetchApiHealth();
    setApiHealth(status);
  }, []);

  useEffect(() => {
    void refreshApiHealth();
  }, [refreshApiHealth]);

  // Initialize auth listener (Firebase when configured, or local session fallback)
  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsub = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Explorer';
          setAuthUser({
            uid: fbUser.uid,
            displayName,
            email: fbUser.email || '',
            mode: 'firebase',
          });
          try {
            const { state: loaded, migrated } = await migrateGuestWorkToUser(
              fbUser.uid,
              displayName,
              true
            );
            setState(loaded);
            if (migrated) {
              setMigrationBanner(
                'Your guest exploration progress has been migrated to your authenticated CareerOS account.'
              );
            }
            setRoute((curr) =>
              curr === 'landing' || curr === 'auth'
                ? loaded.profile.onboardingCompleted
                  ? 'dashboard'
                  : 'onboarding'
                : curr
            );
          } catch (err) {
            console.error('Failed loading Firestore user state:', err);
          }
        } else {
          // Check if user already opted into guest mode
          const guest = loadGuestState();
          if (guest) {
            setAuthUser({ uid: 'guest', displayName: guest.profile.displayName || 'Guest Explorer', email: '', mode: 'guest' });
            setState(guest);
          } else {
            setAuthUser(null);
          }
        }
        setAuthLoading(false);
      });
      return () => unsub();
    }

    // Local development auth / guest restore when Firebase is not configured
    const devSession = loadLocalDevSession();
    if (devSession) {
      setAuthUser({
        uid: devSession.uid,
        displayName: devSession.displayName,
        email: devSession.email,
        mode: 'local_dev',
      });
      const saved = loadLocalDevUserState(devSession.uid) || createEmptyCareerOSState(devSession.displayName);
      setState(saved);
      setRoute(saved.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
    } else {
      const guest = loadGuestState();
      if (guest) {
        setAuthUser({
          uid: 'guest',
          displayName: guest.profile.displayName || 'Guest Explorer',
          email: '',
          mode: 'guest',
        });
        setState(guest);
      }
    }
    setAuthLoading(false);
    return undefined;
  }, []);

  // Persist state changes according to auth mode
  const persistState = useCallback(
    (nextState: CareerOSState, currentAuth: AuthUser | null) => {
      if (!currentAuth) return;
      if (currentAuth.mode === 'guest') {
        saveGuestState(nextState);
      } else if (currentAuth.mode === 'local_dev') {
        saveLocalDevUserState(currentAuth.uid, nextState);
      } else if (currentAuth.mode === 'firebase') {
        void saveFirestoreUserState(currentAuth.uid, nextState).catch((err) => {
          console.error('Firestore save error:', err);
        });
      }
    },
    []
  );

  const commitState = useCallback(
    (updater: (prev: CareerOSState) => CareerOSState) => {
      setState((prev) => {
        const next = updater(prev);
        persistState(next, authUserRef.current);
        return next;
      });
    },
    [persistState]
  );

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const startGuidedTour = useCallback(
    (_forceReplay = true) => {
      setAuthError(null);
      const currentAuth = authUserRef.current;
      const existingGuest = !currentAuth ? loadGuestState() : null;

      if (!currentAuth) {
        const guestState = existingGuest || createEmptyCareerOSState('Guest Explorer');
        saveGuestState(guestState);
        setState(guestState);
        const guestAuth: AuthUser = {
          uid: 'guest',
          displayName: guestState.profile.displayName || 'Guest Explorer',
          email: '',
          mode: 'guest',
        };
        authUserRef.current = guestAuth;
        setAuthUser(guestAuth);
        setRoute(guestState.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
      } else if (routeRef.current === 'landing' || routeRef.current === 'auth') {
        setRoute(stateRef.current.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
      }

      setNavMenuOpen(true);
      setOrbitOpen(true);
      setTourStep(0);
      setTourPhase('welcome');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const beginTourSteps = useCallback(() => {
    setNavMenuOpen(true);
    setOrbitOpen(true);
    setTourStep(0);
    setTourPhase('active');
  }, []);

  const nextTourStep = useCallback(() => {
    setTourStep((prev) => {
      if (prev >= GUIDED_TOUR_STEPS.length - 1) {
        setTourPhase('complete');
        return prev;
      }
      return prev + 1;
    });
  }, []);

  const prevTourStep = useCallback(() => {
    setTourStep((prev) => Math.max(0, prev - 1));
  }, []);

  const skipGuidedTour = useCallback(() => {
    setTourPhase('idle');
    setTourStep(0);
    setOrbitOpen(false);
    setNavMenuOpen(false);
    commitState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, guidedTourStatus: 'skipped' },
    }));
    navigate('dashboard');
  }, [commitState, navigate]);

  const completeGuidedTour = useCallback(() => {
    setTourPhase('idle');
    setTourStep(0);
    setOrbitOpen(false);
    setNavMenuOpen(false);
    commitState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, guidedTourStatus: 'completed' },
    }));
    navigate('dashboard');
  }, [commitState, navigate]);

  const enterAsGuest = useCallback((targetRoute?: AppRoute) => {
    setAuthError(null);
    const existingGuest = loadGuestState();
    const guestState = existingGuest || createEmptyCareerOSState('Guest Explorer');
    saveGuestState(guestState);
    setState(guestState);
    const guestAuth: AuthUser = {
      uid: 'guest',
      displayName: guestState.profile.displayName || 'Guest Explorer',
      email: '',
      mode: 'guest',
    };
    authUserRef.current = guestAuth;
    setAuthUser(guestAuth);
    const nextRoute =
      typeof targetRoute === 'string'
        ? targetRoute
        : guestState.profile.onboardingCompleted
          ? 'dashboard'
          : 'onboarding';
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError(
        'Firebase Google Sign-In is not configured in .env yet. Use Local Dev Account or Guest Exploration below.'
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    if (!email.trim() || !password) {
      setAuthError('Please enter both email and password.');
      return;
    }
    if (isFirebaseConfigured && auth) {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Email login failed.');
      }
      return;
    }

    // Clearly labelled Local Dev Auth Fallback
    const uid = `dev-${btoa(email.trim().toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;
    const displayName = email.trim().split('@')[0];
    const devSession = { uid, email: email.trim(), displayName };
    saveLocalDevSession(devSession);
    const { state: migratedState, migrated } = await migrateGuestWorkToUser(uid, displayName, false);
    setAuthUser({ ...devSession, mode: 'local_dev' });
    setState(migratedState);
    if (migrated) {
      setMigrationBanner('Guest progress migrated to your Local Dev account.');
    }
    setRoute(migratedState.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    if (!name.trim() || !email.trim() || password.length < 6) {
      setAuthError('Please enter your name, a valid email, and a password of at least 6 characters.');
      return;
    }
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Registration failed.');
      }
      return;
    }

    const uid = `dev-${btoa(email.trim().toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;
    const devSession = { uid, email: email.trim(), displayName: name.trim() };
    saveLocalDevSession(devSession);
    const { state: migratedState, migrated } = await migrateGuestWorkToUser(uid, name.trim(), false);
    setAuthUser({ ...devSession, mode: 'local_dev' });
    setState(migratedState);
    if (migrated) {
      setMigrationBanner('Guest progress migrated to your new Local Dev account.');
    }
    setRoute(migratedState.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
  }, []);

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth && authUser?.mode === 'firebase') {
      await signOut(auth);
    }
    saveLocalDevSession(null);
    authUserRef.current = null;
    setAuthUser(null);
    setOrbitOpen(false);
    setNavMenuOpen(false);
    setTourPhase('idle');
    setTourStep(0);
    setState(createEmptyCareerOSState());
    setRoute('landing');
  }, [authUser?.mode]);

  const updateUserProfile = useCallback(
    (patch: Partial<UserProfile>, markOnboarded = false) => {
      commitState((prev) => {
        const updatedProfile: UserProfile = {
          ...prev.profile,
          ...patch,
          onboardingCompleted: markOnboarded ? true : prev.profile.onboardingCompleted,
          updatedAt: new Date().toISOString(),
        };
        let next: CareerOSState = {
          ...prev,
          profile: updatedProfile,
          resume: {
            ...prev.resume,
            fullName: prev.resume.fullName || updatedProfile.displayName,
            skills: prev.resume.skills.length ? prev.resume.skills : updatedProfile.currentSkills,
          },
        };
        if (markOnboarded) {
          next = awardXpAndUnlock(next, 'onboarding_complete', 60, 'badge-onboarding');
        }
        return next;
      });
    },
    [commitState]
  );

  const setDiscoveryResult = useCallback(
    (result: CareerDiscoveryResult) => {
      commitState((prev) => {
        const next: CareerOSState = { ...prev, discovery: result };
        return awardXpAndUnlock(next, 'career_discovery_run', 40);
      });
    },
    [commitState]
  );

  const toggleFavoriteCareer = useCallback(
    (careerId: string) => {
      commitState((prev) => {
        const exists = prev.favoriteCareerIds.includes(careerId);
        return {
          ...prev,
          favoriteCareerIds: exists
            ? prev.favoriteCareerIds.filter((id) => id !== careerId)
            : [...prev.favoriteCareerIds, careerId],
        };
      });
    },
    [commitState]
  );

  const selectPrimaryCareer = useCallback(
    (career: CareerMatch) => {
      commitState((prev) => {
        const seededSkills: TrackedSkill[] = prev.skills.length
          ? prev.skills
          : career.skillsToDevelop.map((name, idx) => ({
              id: `skill-${idx}-${name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
              name,
              category: career.title,
              level: 'beginner',
              progress: 10,
              lessonsCompleted: 0,
              quizzesPassed: 0,
            }));

        const next: CareerOSState = {
          ...prev,
          selectedCareer: career,
          skills: seededSkills,
        };
        return awardXpAndUnlock(next, 'primary_career_selected', 50, 'badge-discovery');
      });
    },
    [commitState]
  );

  const setCareerRoadmap = useCallback(
    (roadmap: CareerRoadmap) => {
      commitState((prev) => {
        const next: CareerOSState = { ...prev, roadmap };
        return awardXpAndUnlock(next, 'roadmap_generated', 40);
      });
    },
    [commitState]
  );

  const toggleRoadmapTask = useCallback(
    (taskId: string) => {
      commitState((prev) => {
        if (!prev.roadmap) return prev;
        let newlyCompletedTaskXp = 0;
        let taskKey: string | null = null;

        const tasks = prev.roadmap.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const nextCompleted = !task.completed;
          if (nextCompleted && !task.xpAwarded) {
            newlyCompletedTaskXp = task.xpReward || 25;
            taskKey = `task_${prev.roadmap?.id}_${task.id}`;
          }
          return {
            ...task,
            completed: nextCompleted,
            xpAwarded: task.xpAwarded || nextCompleted,
            completedAt: nextCompleted ? new Date().toISOString() : undefined,
          };
        });

        let next: CareerOSState = {
          ...prev,
          roadmap: { ...prev.roadmap, tasks },
        };
        if (newlyCompletedTaskXp > 0 && taskKey) {
          next = awardXpAndUnlock(next, taskKey, newlyCompletedTaskXp, 'badge-roadmap-first');
        }
        return next;
      });
    },
    [commitState]
  );

  const addCustomRoadmapTask = useCallback(
    (task: {
      title: string;
      description: string;
      frequency?: 'daily' | 'weekly' | 'monthly';
      estimatedMinutes?: number;
      skillTag?: string;
    }) => {
      commitState((prev) => {
        const newTask = {
          id: `task-custom-${Date.now()}`,
          title: task.title,
          description: task.description,
          frequency: task.frequency || 'weekly',
          phase: 'Custom & Orbit Actions',
          estimatedMinutes: task.estimatedMinutes || 30,
          skillTag: task.skillTag || 'Focus',
          completed: false,
          xpReward: 25,
        };
        if (!prev.roadmap) {
          return {
            ...prev,
            roadmap: {
              id: `roadmap-custom-${Date.now()}`,
              careerTitle: prev.selectedCareer?.title || 'Personal Career Plan',
              hoursPerWeek: prev.profile.hoursPerWeek || 8,
              overview: 'Starter roadmap initiated with your custom action items.',
              estimatedDuration: 'Ongoing',
              milestones: [],
              tasks: [newTask],
              generatedAt: new Date().toISOString(),
              sourceMode: 'offline_preview',
            },
          };
        }
        return {
          ...prev,
          roadmap: {
            ...prev.roadmap,
            tasks: [newTask, ...prev.roadmap.tasks],
          },
        };
      });
    },
    [commitState]
  );

  const upsertSkill = useCallback(
    (
      name: string,
      category: string,
      level: SkillLevel,
      progressDelta = 0,
      quizPassed = false
    ) => {
      commitState((prev) => {
        const norm = name.trim().toLowerCase();
        const existing = prev.skills.find((s) => s.name.toLowerCase() === norm);
        let nextSkills: TrackedSkill[];
        if (existing) {
          nextSkills = prev.skills.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  level,
                  progress: Math.min(100, Math.max(s.progress, s.progress + progressDelta)),
                  lessonsCompleted: progressDelta > 0 ? s.lessonsCompleted + 1 : s.lessonsCompleted,
                  quizzesPassed: quizPassed ? s.quizzesPassed + 1 : s.quizzesPassed,
                  lastPracticedAt: new Date().toISOString(),
                }
              : s
          );
        } else {
          nextSkills = [
            {
              id: `skill-${Date.now()}`,
              name: name.trim(),
              category,
              level,
              progress: Math.min(100, Math.max(10, progressDelta)),
              lessonsCompleted: progressDelta > 0 ? 1 : 0,
              quizzesPassed: quizPassed ? 1 : 0,
              lastPracticedAt: new Date().toISOString(),
            },
            ...prev.skills,
          ];
        }

        let next: CareerOSState = { ...prev, skills: nextSkills };
        if (quizPassed) {
          next = awardXpAndUnlock(next, `quiz_${norm}_${level}`, 35, 'badge-skill-quiz');
        } else if (progressDelta > 0) {
          next = awardXpAndUnlock(next, `lesson_${norm}_${level}`, 20);
        }
        return next;
      });
    },
    [commitState]
  );

  const addProject = useCallback(
    (project: Omit<CareerProject, 'id' | 'createdAt' | 'updatedAt'>) => {
      commitState((prev) => {
        const now = new Date().toISOString();
        const created: CareerProject = {
          ...project,
          id: `proj-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        };
        return { ...prev, projects: [created, ...prev.projects] };
      });
    },
    [commitState]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<CareerProject>) => {
      commitState((prev) => {
        let awardCompletionKey: string | null = null;
        const projects = prev.projects.map((p) => {
          if (p.id !== id) return p;
          const nextStatus: ProjectStatus = patch.status ?? p.status;
          const becomingCompleted = nextStatus === 'completed' && !p.xpAwardedForCompletion;
          if (becomingCompleted) {
            awardCompletionKey = `project_complete_${p.id}`;
          }
          return {
            ...p,
            ...patch,
            xpAwardedForCompletion: p.xpAwardedForCompletion || becomingCompleted,
            updatedAt: new Date().toISOString(),
          };
        });
        let next: CareerOSState = { ...prev, projects };
        if (awardCompletionKey) {
          next = awardXpAndUnlock(next, awardCompletionKey, 80, 'badge-project-complete');
        }
        return next;
      });
    },
    [commitState]
  );

  const deleteProject = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
    },
    [commitState]
  );

  const updateOpportunityStatus = useCallback(
    (opportunityId: string, status: ApplicationStatus, notes?: string) => {
      commitState((prev) => {
        const next: CareerOSState = {
          ...prev,
          savedOpportunities: {
            ...prev.savedOpportunities,
            [opportunityId]: {
              opportunityId,
              status,
              notes: notes ?? prev.savedOpportunities[opportunityId]?.notes,
              updatedAt: new Date().toISOString(),
            },
          },
        };
        if (status === 'applied' || status === 'completed') {
          return awardXpAndUnlock(next, `opp_${opportunityId}_${status}`, 30);
        }
        return next;
      });
    },
    [commitState]
  );

  const updateResume = useCallback(
    (patch: Partial<ResumeData>) => {
      commitState((prev) => {
        const next: CareerOSState = {
          ...prev,
          resume: {
            ...prev.resume,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        };
        return awardXpAndUnlock(next, 'resume_updated', 30, 'badge-identity');
      });
    },
    [commitState]
  );

  const appendOrbitMessage = useCallback(
    (msg: OrbitMessage) => {
      commitState((prev) => ({
        ...prev,
        orbitHistory: [...prev.orbitHistory.slice(-29), msg],
      }));
    },
    [commitState]
  );

  const markOrbitActionExecuted = useCallback(
    (msgId: string) => {
      commitState((prev) => ({
        ...prev,
        orbitHistory: prev.orbitHistory.map((m) =>
          m.id === msgId && m.proposedAction
            ? { ...m, proposedAction: { ...m.proposedAction, executed: true } }
            : m
        ),
      }));
    },
    [commitState]
  );

  const clearOrbitHistory = useCallback(() => {
    commitState((prev) => ({ ...prev, orbitHistory: [] }));
  }, [commitState]);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      commitState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
    },
    [commitState]
  );

  const resetAllUserData = useCallback(async () => {
    const fresh = createEmptyCareerOSState(authUser?.displayName || '');
    setState(fresh);
    if (!authUser) return;
    if (authUser.mode === 'guest') {
      clearGuestState();
      saveGuestState(fresh);
    } else if (authUser.mode === 'local_dev') {
      saveLocalDevUserState(authUser.uid, fresh);
    } else if (authUser.mode === 'firebase' && db) {
      await deleteDoc(doc(db, 'users', authUser.uid));
      await saveFirestoreUserState(authUser.uid, fresh);
    }
  }, [authUser]);

  const value = useMemo<CareerOSContextValue>(
    () => ({
      route,
      navigate,
      authUser,
      authLoading,
      authError,
      clearAuthError: () => setAuthError(null),
      migrationBanner,
      dismissMigrationBanner: () => setMigrationBanner(null),
      apiHealth,
      refreshApiHealth,
      state,
      orbitOpen,
      setOrbitOpen,
      navMenuOpen,
      setNavMenuOpen,
      tourPhase,
      tourStep,
      startGuidedTour,
      beginTourSteps,
      nextTourStep,
      prevTourStep,
      skipGuidedTour,
      completeGuidedTour,
      enterAsGuest,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      logout,
      updateUserProfile,
      setDiscoveryResult,
      toggleFavoriteCareer,
      selectPrimaryCareer,
      setCareerRoadmap,
      toggleRoadmapTask,
      addCustomRoadmapTask,
      upsertSkill,
      addProject,
      updateProject,
      deleteProject,
      updateOpportunityStatus,
      updateResume,
      appendOrbitMessage,
      markOrbitActionExecuted,
      clearOrbitHistory,
      updatePreferences,
      resetAllUserData,
    }),
    [
      route,
      navigate,
      authUser,
      authLoading,
      authError,
      migrationBanner,
      apiHealth,
      refreshApiHealth,
      state,
      orbitOpen,
      navMenuOpen,
      tourPhase,
      tourStep,
      startGuidedTour,
      beginTourSteps,
      nextTourStep,
      prevTourStep,
      skipGuidedTour,
      completeGuidedTour,
      enterAsGuest,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      logout,
      updateUserProfile,
      setDiscoveryResult,
      toggleFavoriteCareer,
      selectPrimaryCareer,
      setCareerRoadmap,
      toggleRoadmapTask,
      addCustomRoadmapTask,
      upsertSkill,
      addProject,
      updateProject,
      deleteProject,
      updateOpportunityStatus,
      updateResume,
      appendOrbitMessage,
      markOrbitActionExecuted,
      clearOrbitHistory,
      updatePreferences,
      resetAllUserData,
    ]
  );

  return <CareerOSContext.Provider value={value}>{children}</CareerOSContext.Provider>;
};

export function useCareerOS(): CareerOSContextValue {
  const ctx = useContext(CareerOSContext);
  if (!ctx) throw new Error('useCareerOS must be used inside CareerOSProvider');
  return ctx;
}
