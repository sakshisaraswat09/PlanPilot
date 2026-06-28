/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  UserProfile,
  Task,
  AIInsight,
  ActivityLog,
  WorkSession,
  RecoveryProposal,
  normalizeTask,
  getRemainingHours,
  AINotification,
  DailyBrief,
  WeeklySummary,
  RiskLevel,
} from '../models/types';
import { STORAGE_KEYS } from '../core/config';
import { TaskRepository } from '../repositories/task_repository';
import { SessionRepository } from '../repositories/session_repository';
import { FirebaseService, auth } from '../services/firebase_service';
import { onAuthStateChanged } from 'firebase/auth';
import { PlanningEngine } from '../services/planning_engine';
import { GeminiService } from '../services/gemini_service';
import { CalendarService } from '../services/calendar_service';
import { CompanionService } from '../services/companion_service';
import { getRiskLevel, todayDateKey, isEveningCheckInTime } from '../utils/plan_helpers';

export type ScreenType = 'Splash' | 'SignIn' | 'Onboarding' | 'Dashboard' | 'Calendar' | 'Tasks' | 'Profile' | 'AddTask';

function readStoredTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'dark';
  const saved = localStorage.getItem(STORAGE_KEYS.THEME);
  if (saved === 'light' || saved === 'dark') return saved;
  return 'dark';
}

interface AppStateContextProps {
  currentScreen: ScreenType;
  setScreen: (screen: ScreenType) => void;
  user: UserProfile | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  signInError: string | null;
  clearSignInError: () => void;
  completeOnboarding: (name: string, hours: number, period: 'Morning' | 'Afternoon' | 'Evening') => Promise<void>;
  tasks: Task[];
  workSessions: WorkSession[];
  todaysSessions: WorkSession[];
  addTask: (taskData: Omit<Task, 'id' | 'createdAt' | 'isAiScheduled' | 'completedHours' | 'tags'>) => Promise<void>;
  toggleTaskCompletion: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  completeSession: (sessionId: string, hoursCompleted?: number) => Promise<void>;
  runPlanningEngine: () => Promise<void>;
  runAdaptiveReschedule: () => Promise<void>;
  confirmRecovery: () => Promise<void>;
  isPlanning: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  insights: AIInsight[];
  recentLogs: ActivityLog[];
  googleCalendarConnected: boolean;
  connectGoogleCalendar: () => Promise<void>;
  syncWithGoogleCalendar: () => Promise<void>;
  isSyncingCalendar: boolean;
  riskAssessment: ReturnType<PlanningEngine['detectRiskAssessment']>;
  smartRecoveryResult: RecoveryProposal | null;
  setSmartRecoveryResult: (result: RecoveryProposal | null) => void;
  isSmartRecoverySheetOpen: boolean;
  setIsSmartRecoverySheetOpen: (open: boolean) => void;
  todaysMission: string;
  missionLoading: boolean;
  dailyBrief: DailyBrief | null;
  briefLoading: boolean;
  aiNotifications: AINotification[];
  notificationsLoading: boolean;
  markNotificationRead: (id: string) => void;
  refreshCompanion: () => Promise<void>;
  planExplanation: string | null;
  planExplanationLoading: boolean;
  fetchPlanExplanation: () => Promise<void>;
  isCheckInOpen: boolean;
  setIsCheckInOpen: (open: boolean) => void;
  submitEndOfDayCheckIn: (answer: 'yes' | 'partial' | 'no') => Promise<void>;
  weeklySummary: WeeklySummary | null;
  weeklySummaryLoading: boolean;
  riskLevel: RiskLevel;
  planningHistory: Array<{ label: string; detail: string; date: string }>;
}

const AppStateContext = createContext<AppStateContextProps | undefined>(undefined);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [currentScreen, setScreenState] = useState<ScreenType>('Splash');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [workSessions, setWorkSessions] = useState<WorkSession[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(readStoredTheme);
  const [isPlanning, setIsPlanning] = useState(false);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
  const [smartRecoveryResult, setSmartRecoveryResult] = useState<RecoveryProposal | null>(null);
  const [isSmartRecoverySheetOpen, setIsSmartRecoverySheetOpen] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [todaysMission, setTodaysMission] = useState('Syncing backlog...');
  const [missionLoading, setMissionLoading] = useState(true);
  const [dailyBrief, setDailyBrief] = useState<DailyBrief | null>(null);
  const [briefLoading, setBriefLoading] = useState(false);
  const [aiNotifications, setAiNotifications] = useState<AINotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [planExplanation, setPlanExplanation] = useState<string | null>(null);
  const [planExplanationLoading, setPlanExplanationLoading] = useState(false);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [weeklySummary, setWeeklySummary] = useState<WeeklySummary | null>(null);
  const [weeklySummaryLoading, setWeeklySummaryLoading] = useState(false);

  const taskRepo = TaskRepository.getInstance();
  const sessionRepo = SessionRepository.getInstance();
  const firebaseSvc = FirebaseService.getInstance();
  const planningEngine = PlanningEngine.getInstance();
  const geminiSvc = GeminiService.getInstance();
  const calendarSvc = CalendarService.getInstance();
  const companionSvc = CompanionService.getInstance();

  const sessionsRef = useRef<WorkSession[]>([]);
  sessionsRef.current = workSessions;

  const addLog = useCallback((action: string, details: string, type: ActivityLog['type']) => {
    const newLog: ActivityLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      action,
      details,
      timestamp: new Date().toISOString(),
      type,
    };
    setRecentLogs((prev) => [newLog, ...prev.slice(0, 19)]);
    if (auth.currentUser) {
      firebaseSvc.savePlanLog(newLog, auth.currentUser.uid).catch(console.error);
    }
  }, [firebaseSvc]);

  const persistPlan = useCallback(
    async (updatedTasks: Task[], sessions: WorkSession[]) => {
      if (!user) return;
      const normalized = updatedTasks.map(normalizeTask);
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(normalized));
      await Promise.all(normalized.map((t) => taskRepo.saveTask(t)));
      await sessionRepo.saveSessions(sessions, user.uid);
    },
    [user, taskRepo, sessionRepo]
  );

  const refreshMission = useCallback(
    async (profile: UserProfile, currentTasks: Task[], sessions: WorkSession[]) => {
      setMissionLoading(true);
      try {
        const mission = await planningEngine.generateTodaysMission(profile, currentTasks, sessions);
        setTodaysMission(mission);
      } catch {
        setTodaysMission("Today's plan updated.");
      } finally {
        setMissionLoading(false);
      }
    },
    [planningEngine]
  );

  const replan = useCallback(
    async (
      trigger: string,
      options?: {
        skipRecoveryPrompt?: boolean;
        forceRecovery?: boolean;
        tasksOverride?: Task[];
      }
    ) => {
      if (!user) return;

      const normalizedTasks = (options?.tasksOverride ?? tasks).map(normalizeTask);
      const beforeSessions = sessionsRef.current;
      const newSessions = planningEngine.generateWorkSessions(user, normalizedTasks);
      const updatedTasks = planningEngine.applySessionsToTasks(normalizedTasks, newSessions);
      const risk = planningEngine.detectRiskAssessment(updatedTasks, user);

      if (risk.needsSmartRecovery && !options?.skipRecoveryPrompt && !options?.forceRecovery) {
        setTasks(updatedTasks);
        setWorkSessions(newSessions);
        await persistPlan(updatedTasks, newSessions);
        await refreshMission(user, updatedTasks, newSessions);

        const proposal = planningEngine.buildRecoveryProposal(user, updatedTasks, beforeSessions);
        setSmartRecoveryResult(proposal);
        setIsSmartRecoverySheetOpen(true);
        addLog('Planning Engine', 'Capacity deficit detected — review optional recovery plan.', 'AI');
        setIsPlanning(false);
        return;
      }

      setIsPlanning(true);
      let finalSessions = newSessions;
      let finalTasks = updatedTasks;

      if (options?.forceRecovery && risk.needsSmartRecovery) {
        const recovered = planningEngine.applyRecovery(user, normalizedTasks);
        finalTasks = recovered.tasks;
        finalSessions = recovered.sessions;
      }

      const explanation = await planningEngine.generateReplanExplanation(
        user,
        finalTasks,
        beforeSessions,
        finalSessions,
        trigger
      );

      setTasks(finalTasks);
      setWorkSessions(finalSessions);
      await persistPlan(finalTasks, finalSessions);
      addLog('Planning Engine', explanation, 'AI');
      await refreshMission(user, finalTasks, finalSessions);

      try {
        const dynamicInsights = await geminiSvc.generateProductivityInsights(finalTasks);
        if (dynamicInsights?.length) {
          setInsights(
            dynamicInsights.map((msg, idx) => ({
              id: `ai_ins_${Date.now()}_${idx}`,
              type: idx === 0 ? 'Warning' : 'Recommendation',
              title: idx === 0 ? 'AI Insight' : 'Optimization Tip',
              message: msg.replace(/^[*\-\d.\s]+/, ''),
              timestamp: new Date().toISOString(),
            })) as AIInsight[]
          );
        }
      } catch (_) {}

      setIsPlanning(false);
      await refreshCompanionRef.current?.();
    },
    [user, tasks, planningEngine, persistPlan, addLog, refreshMission, geminiSvc]
  );

  const refreshCompanion = useCallback(async () => {
    if (!user) return;
    const normalized = tasks.map(normalizeTask);
    const todaySess = planningEngine.getTodaysSessions(workSessions);
    const risk = planningEngine.detectRiskAssessment(normalized, user);
    const onTrack = !risk.needsSmartRecovery;

    setBriefLoading(true);
    setNotificationsLoading(true);
    try {
      const brief = await companionSvc.generateDailyBrief(user, normalized, todaySess, onTrack);
      setDailyBrief(brief);
      localStorage.setItem(STORAGE_KEYS.BRIEF_DATE, todayDateKey());

      const notifs = await companionSvc.generateNotifications(user, normalized, todaySess, risk);
      setAiNotifications(notifs);
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
      notifs.slice(0, 1).forEach((n) => companionSvc.pushBrowserNotification(n));

      setWeeklySummaryLoading(true);
      const summary = await companionSvc.generateWeeklySummary(normalized, workSessions);
      setWeeklySummary(summary);
    } catch (e) {
      console.error('Companion refresh failed:', e);
    } finally {
      setBriefLoading(false);
      setNotificationsLoading(false);
      setWeeklySummaryLoading(false);
    }
  }, [user, tasks, workSessions, planningEngine, companionSvc]);

  const refreshCompanionRef = useRef(refreshCompanion);
  refreshCompanionRef.current = refreshCompanion;

  const fetchPlanExplanation = useCallback(async () => {
    if (!user) return;
    setPlanExplanationLoading(true);
    try {
      const explanation = await companionSvc.explainPlan(user, tasks.map(normalizeTask), workSessions);
      setPlanExplanation(explanation);
      addLog('Plan Explanation', explanation, 'AI');
    } finally {
      setPlanExplanationLoading(false);
    }
  }, [user, tasks, workSessions, companionSvc, addLog]);

  const markNotificationRead = useCallback((id: string) => {
    setAiNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Auth bootstrap
  useEffect(() => {
    let isSplashDone = false;
    let cachedUser: { profile: UserProfile; tasks: Task[]; sessions: WorkSession[] } | null = null;
    let isUserLoaded = false;

    const checkState = () => {
      if (!isSplashDone || !isUserLoaded) return;
      if (cachedUser) {
        setUser(cachedUser.profile);
        setTasks(cachedUser.tasks.map(normalizeTask));
        setWorkSessions(cachedUser.sessions);
        refreshMission(cachedUser.profile, cachedUser.tasks, cachedUser.sessions);
        setScreenState(cachedUser.profile.isOnboarded ? 'Dashboard' : 'Onboarding');
      } else {
        setUser(null);
        setTasks([]);
        setWorkSessions([]);
        setScreenState('SignIn');
      }
    };

    setTimeout(() => {
      isSplashDone = true;
      checkState();
    }, 2000);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await firebaseSvc.getUserProfile(firebaseUser.uid);
          const fetchedTasks = (await taskRepo.getTasks(firebaseUser.uid)).map(normalizeTask);
          const fetchedSessions = await sessionRepo.getSessions(firebaseUser.uid);
          const fetchedLogs = await firebaseSvc.fetchPlanLogs(firebaseUser.uid);
          setRecentLogs(fetchedLogs);

          if (profile) {
            cachedUser = { profile, tasks: fetchedTasks, sessions: fetchedSessions };
          } else {
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || 'Google User',
              email: firebaseUser.email || '',
              photoUrl: firebaseUser.photoURL || undefined,
              isOnboarded: false,
              dailyWorkHours: 6,
              preferredWorkPeriod: 'Afternoon',
              createdAt: new Date().toISOString(),
            };
            await firebaseSvc.saveUserProfile(newProfile).catch(console.error);
            cachedUser = { profile: newProfile, tasks: [], sessions: [] };
          }
        } catch (e) {
          console.error('Auth state initialization error:', e);
        }
      } else {
        cachedUser = null;
      }
      isUserLoaded = true;
      checkState();
    });

    return () => unsubscribe();
  }, [firebaseSvc, taskRepo, sessionRepo, refreshMission]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  useEffect(() => {
    if (user?.isOnboarded && tasks.length > 0 && workSessions.length === 0) {
      replan('Initial session generation', { skipRecoveryPrompt: true, tasksOverride: tasks });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, tasks.length, workSessions.length]);

  useEffect(() => {
    if (!user?.isOnboarded) return;
    const stored = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    if (stored) {
      try {
        setAiNotifications(JSON.parse(stored));
      } catch (_) {}
    }
    companionSvc.requestNotificationPermission();
    const briefDate = localStorage.getItem(STORAGE_KEYS.BRIEF_DATE);
    if (briefDate !== todayDateKey() || !dailyBrief) {
      refreshCompanion();
    }
  }, [user?.uid, user?.isOnboarded]);

  useEffect(() => {
    if (!user?.isOnboarded || currentScreen !== 'Dashboard') return;
    if (localStorage.getItem(STORAGE_KEYS.CHECKIN_DATE) === todayDateKey()) return;
    const incomplete = planningEngine.getTodaysSessions(workSessions).filter((s) => s.status === 'Scheduled');
    if (incomplete.length > 0 && (isEveningCheckInTime() || new Date().getHours() >= 18)) {
      setIsCheckInOpen(true);
    }
  }, [user, currentScreen, workSessions, planningEngine]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const setScreen = (screen: ScreenType) => {
    setScreenState(screen);
    addLog('System Navigation', `User opened screen: ${screen}`, 'System');
  };

  const clearSignInError = () => setSignInError(null);

  const formatAuthError = (error: unknown): string => {
    const code = typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: string }).code)
      : '';
    const message = error instanceof Error ? error.message : 'Sign-in failed. Please try again.';
    switch (code) {
      case 'auth/popup-closed-by-user':
        return 'Sign-in was cancelled. Click "Sign in with Google" and complete account selection.';
      case 'auth/popup-blocked':
        return 'Your browser blocked the sign-in popup. Allow popups for localhost:3000 and try again.';
      case 'auth/unauthorized-domain':
        return 'This app URL is not authorized in Firebase. Add localhost to Authorized domains in Firebase Console → Authentication → Settings.';
      case 'auth/operation-not-allowed':
        return 'Google sign-in is disabled in Firebase Console. Enable it under Authentication → Sign-in method.';
      default:
        return message;
    }
  };

  const signIn = async () => {
    setSignInError(null);
    try {
      addLog('Google Sign In', 'Initiating Google authentication...', 'Auth');
      const profile = await firebaseSvc.signInWithGoogle();
      setUser(profile);
      const fetchedTasks = (await taskRepo.getTasks(profile.uid)).map(normalizeTask);
      const fetchedSessions = await sessionRepo.getSessions(profile.uid);
      setTasks(fetchedTasks);
      setWorkSessions(fetchedSessions);
      addLog('Google Sign In', `Authenticated as ${profile.email}`, 'Auth');
      setScreenState(profile.isOnboarded ? 'Dashboard' : 'Onboarding');
    } catch (error: unknown) {
      const friendly = formatAuthError(error);
      setSignInError(friendly);
      addLog('Google Sign In Failed', friendly, 'Auth');
    }
  };

  const signOut = async () => {
    await firebaseSvc.signOut();
    setUser(null);
    setTasks([]);
    setWorkSessions([]);
    setScreenState('SignIn');
    addLog('Sign Out', 'User session terminated', 'Auth');
  };

  const completeOnboarding = async (
    name: string,
    hours: number,
    period: 'Morning' | 'Afternoon' | 'Evening'
  ) => {
    if (!user) return;
    const updatedUser: UserProfile = { ...user, name, isOnboarded: true, dailyWorkHours: hours, preferredWorkPeriod: period };
    setUser(updatedUser);
    await firebaseSvc.saveUserProfile(updatedUser);
    addLog('Onboarding Complete', `Setup: ${hours}h/day in ${period}`, 'System');
    await replan('Onboarding complete — initial schedule generated', { skipRecoveryPrompt: true });
    setScreenState('Dashboard');
  };

  const addTask = async (
    taskData: Omit<Task, 'id' | 'createdAt' | 'isAiScheduled' | 'completedHours' | 'tags'>
  ) => {
    if (!user) return;
    const newTask: Task = normalizeTask({
      ...taskData,
      id: `task_${Date.now()}`,
      createdAt: new Date().toISOString(),
      isAiScheduled: false,
      completedHours: 0,
      tags: [],
    });
    setTasks((prev) => [...prev, newTask]);
    await taskRepo.saveTask(newTask);
    addLog('Create Task', `Added "${newTask.title}" (${newTask.durationHours}h total)`, 'Task');
    await replan(`New task "${newTask.title}" added`, { tasksOverride: [...tasks, newTask] });
  };

  const toggleTaskCompletion = async (taskId: string) => {
    if (!user) return;
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;

    const completing = target.status !== 'Completed';
    const updated = tasks.map((t) => {
      if (t.id !== taskId) return normalizeTask(t);
      return normalizeTask({
        ...t,
        status: completing ? 'Completed' : 'Pending',
        completedHours: completing ? t.durationHours : t.completedHours,
      });
    });

    setTasks(updated);
    await taskRepo.saveTask(updated.find((t) => t.id === taskId)!);
    addLog(
      completing ? 'Complete Task' : 'Reopen Task',
      `"${target.title}" ${completing ? 'marked complete' : 'reopened'}`,
      'Task'
    );
    await replan(
      completing ? `Task "${target.title}" completed` : `Task "${target.title}" reopened`,
      { tasksOverride: updated }
    );
  };

  const deleteTask = async (taskId: string) => {
    if (!user) return;
    const target = tasks.find((t) => t.id === taskId);
    const updated = tasks.filter((t) => t.id !== taskId);
    setTasks(updated);
    await taskRepo.deleteTask(taskId);
    if (target) addLog('Delete Task', `Removed "${target.title}"`, 'Task');
    await replan(target ? `Task "${target.title}" deleted` : 'Task deleted', { tasksOverride: updated });
  };

  const completeSession = async (sessionId: string, hoursCompleted?: number) => {
    if (!user) return;
    const session = workSessions.find((s) => s.id === sessionId);
    if (!session || session.status === 'Completed') return;

    const hoursDone = hoursCompleted ?? session.plannedHours;
    const clampedHours = Math.min(Math.max(0.25, hoursDone), session.plannedHours);
    const isFull = clampedHours >= session.plannedHours - 0.01;

    const updatedSessions = workSessions.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            completedHours: clampedHours,
            status: isFull ? ('Completed' as const) : ('Partial' as const),
          }
        : s
    );

    const updatedTasks = tasks.map((t) => {
      if (t.id !== session.taskId) return normalizeTask(t);
      const newCompleted = Math.min(
        t.durationHours,
        (t.completedHours ?? 0) + clampedHours
      );
      const done = newCompleted >= t.durationHours - 0.01;
      return normalizeTask({
        ...t,
        completedHours: newCompleted,
        status: done ? 'Completed' : 'In Progress',
      });
    });

    setWorkSessions(updatedSessions);
    setTasks(updatedTasks);
    await persistPlan(updatedTasks, updatedSessions);

    addLog(
      'Session Progress',
      isFull
        ? `Completed today's ${clampedHours}h session for "${session.taskTitle}"`
        : `Logged ${clampedHours}h of ${session.plannedHours}h planned for "${session.taskTitle}"`,
      'Task'
    );

    await replan(
      isFull
        ? `Completed ${clampedHours}h session for "${session.taskTitle}"`
        : `Logged ${clampedHours}h progress on "${session.taskTitle}"`,
      { tasksOverride: updatedTasks }
    );
  };

  const submitEndOfDayCheckIn = async (answer: 'yes' | 'partial' | 'no') => {
    if (!user) return;
    localStorage.setItem(STORAGE_KEYS.CHECKIN_DATE, todayDateKey());
    setIsCheckInOpen(false);

    const incomplete = planningEngine.getTodaysSessions(workSessions).filter((s) => s.status === 'Scheduled');

    if (answer === 'yes' && incomplete.length > 0) {
      let updatedTasks = tasks.map(normalizeTask);
      let updatedSessions = [...workSessions];

      for (const session of incomplete) {
        updatedSessions = updatedSessions.map((s) =>
          s.id === session.id
            ? { ...s, completedHours: session.plannedHours, status: 'Completed' as const }
            : s
        );
        updatedTasks = updatedTasks.map((t) => {
          if (t.id !== session.taskId) return t;
          const newCompleted = Math.min(t.durationHours, (t.completedHours ?? 0) + session.plannedHours);
          return normalizeTask({
            ...t,
            completedHours: newCompleted,
            status: newCompleted >= t.durationHours - 0.01 ? 'Completed' : 'In Progress',
          });
        });
      }

      setTasks(updatedTasks);
      setWorkSessions(updatedSessions);
      await persistPlan(updatedTasks, updatedSessions);
      addLog('End-of-Day Check-in', 'Completed all planned sessions for today.', 'Task');
      await replan('End of day — all sessions completed', { tasksOverride: updatedTasks, skipRecoveryPrompt: true });
      setAiNotifications((prev) => [
        {
          id: `notif_eod_${Date.now()}`,
          emoji: '✅',
          title: 'Great work today!',
          message: "You completed today's sessions. Tomorrow's plan is ready.",
          timestamp: new Date().toISOString(),
          read: false,
          type: 'success',
        },
        ...prev,
      ]);
    } else if (answer === 'partial') {
      addLog('End-of-Day Check-in', 'Partial progress — log hours on each session below.', 'Task');
    } else if (answer === 'no') {
      addLog('End-of-Day Check-in', 'Sessions skipped — replanning remaining work.', 'AI');
      await replan("User skipped today's sessions — week replanned", { skipRecoveryPrompt: true });
      const notif: AINotification = {
        id: `notif_skip_${Date.now()}`,
        emoji: '🚨',
        title: 'Sessions skipped',
        message: "You skipped today's sessions. I've replanned your remaining work across the week.",
        timestamp: new Date().toISOString(),
        read: false,
        type: 'alert',
      };
      setAiNotifications((prev) => [notif, ...prev]);
      companionSvc.pushBrowserNotification(notif);
    }
  };

  const runPlanningEngine = async () => {
    await replan('Manual schedule refresh', { skipRecoveryPrompt: true });
  };

  const runAdaptiveReschedule = async () => {
    if (!user) return;
    const proposal = planningEngine.buildRecoveryProposal(user, tasks.map(normalizeTask), workSessions);
    setSmartRecoveryResult(proposal);
    setIsSmartRecoverySheetOpen(true);
  };

  const confirmRecovery = async () => {
    if (!smartRecoveryResult?.canRecover) {
      setIsSmartRecoverySheetOpen(false);
      return;
    }
    setIsSmartRecoverySheetOpen(false);
    await replan('Smart Recovery confirmed by user', { forceRecovery: true, skipRecoveryPrompt: true });
    addLog('Smart Recovery', 'User confirmed session redistribution.', 'AI');
  };

  const connectGoogleCalendar = async () => {
    await calendarSvc.connectGoogleCalendar();
    addLog('Calendar Integration', 'Google Calendar connected successfully', 'System');
  };

  const syncWithGoogleCalendar = async () => {
    if (!calendarSvc.isConnected()) {
      addLog('Calendar Sync Failed', 'Calendar is not authorized', 'System');
      return;
    }
    setIsSyncingCalendar(true);
    const result = await calendarSvc.syncSessionsToCalendar(workSessions);
    setIsSyncingCalendar(false);
    if (result.error) addLog('Calendar Sync Error', result.error, 'System');
    else addLog('Calendar Synchronized', `Exported ${result.syncedCount} work sessions to Google Calendar`, 'System');
  };

  const todaysSessions = planningEngine.getTodaysSessions(workSessions);
  const riskAssessment = planningEngine.detectRiskAssessment(tasks.map(normalizeTask), user ?? undefined);
  const riskLevel = getRiskLevel(riskAssessment);

  const planningHistory = recentLogs
    .filter((l) => l.type === 'AI' && (l.action.includes('Planning') || l.action.includes('Recovery') || l.action.includes('Explanation')))
    .slice(0, 5)
    .map((l) => ({
      label: l.action,
      detail: l.details,
      date: new Date(l.timestamp).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
    }));

  return (
    <AppStateContext.Provider
      value={{
        currentScreen,
        setScreen,
        user,
        signIn,
        signOut,
        signInError,
        clearSignInError,
        completeOnboarding,
        tasks,
        workSessions,
        todaysSessions,
        addTask,
        toggleTaskCompletion,
        deleteTask,
        completeSession,
        runPlanningEngine,
        runAdaptiveReschedule,
        confirmRecovery,
        isPlanning,
        theme,
        toggleTheme,
        insights,
        recentLogs,
        googleCalendarConnected: calendarSvc.isConnected(),
        connectGoogleCalendar,
        syncWithGoogleCalendar,
        isSyncingCalendar,
        riskAssessment,
        smartRecoveryResult,
        setSmartRecoveryResult,
        isSmartRecoverySheetOpen,
        setIsSmartRecoverySheetOpen,
        todaysMission,
        missionLoading,
        dailyBrief,
        briefLoading,
        aiNotifications,
        notificationsLoading,
        markNotificationRead,
        refreshCompanion,
        planExplanation,
        planExplanationLoading,
        fetchPlanExplanation,
        isCheckInOpen,
        setIsCheckInOpen,
        submitEndOfDayCheckIn,
        weeklySummary,
        weeklySummaryLoading,
        riskLevel,
        planningHistory,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within an AppStateProvider');
  return context;
}
