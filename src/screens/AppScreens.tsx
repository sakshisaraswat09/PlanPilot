/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useAppState } from '../providers/AppStateProvider';
import { getRemainingHours } from '../models/types';
import { GeminiService } from '../services/gemini_service';
import { getRiskLevelStyle, formatDeadlineCountdown } from '../utils/plan_helpers';
import { 
  MD3Button, 
  MD3Card, 
  MD3TextField, 
  MD3Chip, 
  MD3FAB 
} from '../widgets/MD3Widgets';
import { 
  Compass, 
  Calendar, 
  CheckSquare, 
  User, 
  Clock, 
  Sparkles, 
  AlertTriangle, 
  Plus, 
  Trash2, 
  Check, 
  LogOut, 
  RefreshCw, 
  CalendarRange, 
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  Activity,
  UserCheck,
  Lock,
  Flame,
  ArrowRight,
  ArrowLeft,
  Mic
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Container item animations for staggered load
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 25 } }
};

// ==========================================
// 1. SPLASH SCREEN
// ==========================================
export const SplashScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-[var(--md-surface)] text-[var(--md-on-surface)] p-6 select-none animate-fade-in">
      <div className="flex flex-col items-center gap-6 max-w-sm text-center">
        {/* Animated Icon */}
        <motion.div 
          animate={{ 
            scale: [1, 1.05, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{ 
            duration: 4, 
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="relative flex items-center justify-center w-24 h-24 bg-[var(--md-primary-container)] rounded-[2rem] text-[var(--md-on-primary-container)] shadow-xl"
        >
          <Compass className="w-12 h-12 text-[var(--md-primary)]" />
          <span className="absolute top-2 right-2 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-zinc-900 rounded-full animate-pulse"></span>
        </motion.div>

        <div className="space-y-1.5">
          <h1 className="text-3xl font-black tracking-tight text-app-primary">
            PlanPilot
          </h1>
          <p className="text-xs font-semibold tracking-wider text-app-muted uppercase">
            Aesthetic Deadline Defense
          </p>
        </div>

        {/* MD3 Indeterminate Progress Bar */}
        <div className="w-40 mt-6 space-y-2">
          <div className="h-1.5 w-full bg-[var(--md-surface-container-high)] rounded-full overflow-hidden relative">
            <motion.div 
              initial={{ left: "-50%", width: "50%" }}
              animate={{ left: "100%" }}
              transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
              className="absolute h-full bg-[var(--md-primary)] rounded-full"
            />
          </div>
          <p className="text-[10px] text-app-muted font-mono">
            Orchestrating daily focus...
          </p>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 2. SIGN IN SCREEN
// ==========================================
export const SignInScreen: React.FC = () => {
  const { signIn, signInError, clearSignInError } = useAppState();
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    clearSignInError();
    setLoading(true);
    await signIn();
    setLoading(false);
  };

  return (
    <div className="flex flex-col justify-between h-full bg-[var(--md-surface)] text-[var(--md-on-surface)] p-6 select-none animate-fade-in">
      {/* Top Banner Graphic */}
      <div className="flex flex-col items-center text-center mt-10 gap-4">
        <div className="w-16 h-16 rounded-[1.6rem] bg-[var(--md-primary)]/10 text-[var(--md-primary)] flex items-center justify-center shadow-inner">
          <Compass className="w-9 h-9" />
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-black tracking-tight text-app-primary">PlanPilot</h2>
          <p className="text-xs text-app-muted max-w-[280px] leading-relaxed mx-auto">
            Defeat backlog fatigue and defend your study milestones with predictive hourly time slots.
          </p>
        </div>
      </div>

      {/* Feature Cards Showcase */}
      <div className="space-y-3.5 my-6">
        <MD3Card variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40">
          <div className="flex gap-4 items-start">
            <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-500 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-app-secondary">Dynamic Daily Alignment</h4>
              <p className="text-xs text-app-muted mt-0.5 leading-relaxed">
                Automatically formats tasks based on deadlines and daily capacity. Updates smoothly if you get delayed.
              </p>
            </div>
          </div>
        </MD3Card>

        <MD3Card variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40">
          <div className="flex gap-4 items-start">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 text-indigo-500 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-app-secondary">Smart Deficit Recovery</h4>
              <p className="text-xs text-app-muted mt-0.5 leading-relaxed">
                Detects timeline bottlenecks instantly and uses Gemini reasoning to distribute workload and prevent burnouts.
              </p>
            </div>
          </div>
        </MD3Card>
      </div>

      {/* Footer controls */}
      <div className="flex flex-col gap-4 mb-6">
        {signInError && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs leading-relaxed">
            <p className="font-bold mb-1">Sign-in failed</p>
            <p>{signInError}</p>
          </div>
        )}

        <p className="text-center text-[11px] text-app-muted px-4 leading-normal">
          Authorized sync via secure Firebase Authentication and standard client databases.
        </p>
        
        <MD3Button
          variant="filled"
          onClick={handleSignIn}
          disabled={loading}
          className="py-3.5"
          icon={
            <svg className="w-4 h-4 mr-1.5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          }
        >
          {loading ? 'Authenticating Securely...' : 'Sign in with Google'}
        </MD3Button>
      </div>
    </div>
  );
};

// ==========================================
// 3. FIRST-TIME ONBOARDING SCREEN
// ==========================================
export const OnboardingScreen: React.FC = () => {
  const { user, completeOnboarding } = useAppState();
  const [hours, setHours] = useState<number>(6);
  const [period, setPeriod] = useState<'Morning' | 'Afternoon' | 'Evening'>('Afternoon');

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    completeOnboarding(user?.name || 'Google User', hours, period);
  };

  return (
    <div className="flex flex-col justify-between h-full bg-[var(--md-surface)] text-[var(--md-on-surface)] p-6 animate-fade-in overflow-y-auto scrollbar-none">
      <div className="space-y-5">
        <div className="mt-4">
          <span className="text-[10px] font-bold tracking-wider text-[var(--md-primary)] uppercase bg-[var(--md-primary)]/10 px-2.5 py-1 rounded-full">
            Onboarding 1 of 1
          </span>
          <h3 className="text-xl font-black mt-2">Welcome, {user?.name}!</h3>
          <p className="text-xs text-app-muted mt-1 leading-relaxed">
            Configure your core work parameters. PlanPilot calibrates your schedule slots using these baseline metrics.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Daily Available Hours */}
          <div className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-bold text-app-secondary uppercase tracking-wider">
                Daily Work Capacity
              </label>
              <span className="text-xs font-bold bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] px-3 py-1 rounded-full">
                {hours} hours / day
              </span>
            </div>
            
            <div className="bg-[var(--md-surface-container-low)] p-4 rounded-3xl space-y-2 border border-zinc-200/40 dark:border-zinc-800/40">
              <input
                type="range"
                min="2"
                max="12"
                value={hours}
                onChange={(e) => setHours(parseInt(e.target.value))}
                className="w-full h-1 bg-[var(--md-outline)] rounded-lg appearance-none cursor-pointer accent-[var(--md-primary)]"
              />
              <div className="flex justify-between text-[10px] text-zinc-400 font-mono px-0.5">
                <span>2 hrs</span>
                <span>7 hrs</span>
                <span>12 hrs</span>
              </div>
            </div>
            <p className="text-[11px] text-app-muted pl-1">
              The maximum planned work blocks scheduled on any given day.
            </p>
          </div>

          {/* Preferred Focus Period */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-app-secondary uppercase tracking-wider ml-1">
              Peak Energy Window
            </label>
            <div className="flex gap-2.5">
              {(['Morning', 'Afternoon', 'Evening'] as const).map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`flex-1 py-3 px-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer
                    ${period === p 
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-[var(--md-primary)]' 
                      : 'border-[var(--md-outline-variant)] hover:bg-neutral-100 dark:hover:bg-neutral-800 text-app-muted'
                    }`}
                >
                  {p === 'Morning' && '🌅 Morning'}
                  {p === 'Afternoon' && '☀️ Afternoon'}
                  {p === 'Evening' && '🌙 Evening'}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-app-muted pl-1">
              PlanPilot will schedule highly complex, high-urgency blocks inside this energy band.
            </p>
          </div>
        </form>
      </div>

      <div className="mt-6 mb-4">
        <MD3Button
          variant="filled"
          onClick={handleSubmit}
          className="w-full py-3.5 text-xs font-bold"
          icon={<Sparkles className="w-4 h-4" />}
        >
          Initialize Dashboard
        </MD3Button>
      </div>
    </div>
  );
};

// ==========================================
// 4. DASHBOARD SCREEN (Centerpiece)
// ==========================================
export const DashboardScreen: React.FC<{ onAddTaskOpen: () => void }> = ({ onAddTaskOpen }) => {
  const { 
    user, 
    tasks, 
    todaysSessions,
    insights, 
    recentLogs, 
    runPlanningEngine, 
    runAdaptiveReschedule,
    isPlanning,
    riskAssessment,
    riskLevel,
    completeSession,
    todaysMission,
    missionLoading,
    dailyBrief,
    briefLoading,
    aiNotifications,
    markNotificationRead,
    planExplanation,
    planExplanationLoading,
    fetchPlanExplanation,
    weeklySummary,
    planningHistory,
    setIsCheckInOpen,
  } = useAppState();

  const [partialSessionId, setPartialSessionId] = useState<string | null>(null);
  const [partialHours, setPartialHours] = useState<number>(1);
  const [showNotifications, setShowNotifications] = useState(true);

  const activeTasks = tasks.filter(t => t.status !== 'Completed');
  const completedTasks = tasks.filter(t => t.status === 'Completed');
  const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;
  const todayHoursPlanned = todaysSessions.reduce((sum, s) => sum + s.plannedHours, 0);
  const riskStyle = getRiskLevelStyle(riskLevel);
  const unreadCount = aiNotifications.filter(n => !n.read).length;

  const aiActivityLogs = recentLogs
    .filter(log => log.type === 'AI' || log.type === 'System' || log.type === 'Task')
    .slice(0, 3);

  if (tasks.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-8 pb-28 text-center bg-[var(--md-surface)]">
        <div className="text-5xl mb-4">🎉</div>
        <h3 className="text-xl font-black text-app-primary mb-2">You&apos;re all caught up!</h3>
        <p className="text-sm text-app-muted mb-6 leading-relaxed">
          Create your first task and PlanPilot will split it into daily work sessions automatically.
        </p>
        <MD3Button variant="filled" onClick={onAddTaskOpen} className="px-8 py-3" icon={<Plus className="w-4 h-4" />}>
          Create your first task
        </MD3Button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-28 px-5 pt-4 space-y-6 scrollbar-none bg-[var(--md-surface)] relative">
      {(isPlanning || missionLoading || briefLoading) && (
        <div className="absolute inset-0 z-40 bg-[var(--md-surface)]/80 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center space-y-3 px-6">
            <div className="text-3xl animate-pulse">🧠</div>
            <p className="text-sm font-bold text-app-secondary">Building today&apos;s plan...</p>
            <p className="text-[11px] text-app-muted">Gemini is calibrating your sessions</p>
          </div>
        </div>
      )}
      
      {/* HEADER SECTION with Whitespace */}
      <div className="flex justify-between items-center px-0.5 pt-2">
        <div className="space-y-0.5">
          <p className="text-[10px] uppercase font-bold tracking-widest text-app-muted">
            {new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
          <h3 className="text-xl font-black text-app-primary flex items-center gap-1.5">
            PlanPilot <span className="text-[11px] font-bold text-[var(--md-primary)] font-mono bg-[var(--md-primary)]/10 px-2 py-0.5 rounded-full">Active</span>
          </h3>
        </div>

        {/* Risk score + check-in */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-bold tracking-wider uppercase ${riskStyle.bg} ${riskStyle.text}`}>
            <span>{riskStyle.dot}</span>
            <span>{riskLevel}</span>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 text-[10px] font-bold cursor-pointer"
            >
              🔔 {unreadCount} AI alert{unreadCount !== 1 ? 's' : ''}
            </button>
          )}
          {todaysSessions.some(s => s.status === 'Scheduled') && (
            <button
              onClick={() => setIsCheckInOpen(true)}
              className="px-3 py-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-app-secondary cursor-pointer"
            >
              Check-in
            </button>
          )}
        </div>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >

        {/* AI DAILY BRIEF */}
        {dailyBrief && (
          <motion.div variants={cardVariants}>
            <MD3Card variant="elevated" className="p-5 border border-indigo-100 dark:border-indigo-900/40 bg-gradient-to-br from-white to-indigo-50/50 dark:from-zinc-900 dark:to-indigo-950/20 space-y-3">
              <h4 className="text-sm font-black text-app-primary">{dailyBrief.greeting}</h4>
              <p className="text-[10px] font-bold uppercase tracking-wider text-app-muted">Today you&apos;ll spend</p>
              <ul className="space-y-1">
                {dailyBrief.sessionLines.length > 0 ? dailyBrief.sessionLines.map((line, i) => (
                  <li key={i} className="text-xs text-app-secondary flex items-center gap-2">
                    <span className="text-[var(--md-primary)]">•</span> {line}
                  </li>
                )) : (
                  <li className="text-xs text-app-muted">No sessions scheduled yet.</li>
                )}
              </ul>
              <div className="flex flex-wrap gap-3 text-[10px] font-mono text-app-muted pt-1 border-t border-zinc-200/60 dark:border-zinc-800/40">
                <span>{dailyBrief.taskCount} tasks</span>
                <span>{dailyBrief.totalHours.toFixed(1)}h planned</span>
                {dailyBrief.deadlinesTomorrow > 0 && (
                  <span className="text-amber-700 dark:text-amber-500">{dailyBrief.deadlinesTomorrow} deadline tomorrow</span>
                )}
              </div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-500">{dailyBrief.statusLine}</p>
              <p className="text-xs text-app-secondary leading-relaxed">{dailyBrief.recommendation}</p>
            </MD3Card>
          </motion.div>
        )}

        {/* AI NOTIFICATIONS */}
        {showNotifications && aiNotifications.length > 0 && (
          <motion.div variants={cardVariants} className="space-y-2">
            {aiNotifications.map((n) => (
              <MD3Card
                key={n.id}
                variant="elevated"
                className={`p-3.5 border cursor-pointer ${n.read ? 'opacity-60 border-zinc-200 dark:border-zinc-800' : 'border-indigo-200 dark:border-indigo-900/40 bg-indigo-50/30 dark:bg-indigo-950/10'}`}
                onClick={() => markNotificationRead(n.id)}
              >
                <p className="text-xs font-bold text-app-primary">{n.emoji} {n.title}</p>
                <p className="text-[11px] text-app-muted mt-1 leading-relaxed">{n.message}</p>
              </MD3Card>
            ))}
          </motion.div>
        )}
        
        {/* 1. TODAY'S MISSION (CENTERPIECE BANNER) */}
        <motion.div variants={cardVariants}>
          <MD3Card variant="elevated" className="relative overflow-hidden bg-gradient-to-br from-indigo-50/70 to-blue-50/70 dark:from-[#111624] dark:to-[#0e121e] border border-indigo-100/50 dark:border-indigo-950/40 p-5.5 space-y-4 shadow-xl shadow-indigo-500/[0.02]">
            {/* Ambient Background Glow */}
            <div className="absolute top-[-30%] right-[-20%] w-36 h-36 rounded-full bg-blue-500/10 blur-xl pointer-events-none"></div>

            <div className="flex justify-between items-start gap-3">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--md-primary)]">
                    Commander Directive
                  </span>
                </div>
                <h4 className="text-md font-bold text-app-primary">
                  Today's Mission
                </h4>
              </div>

              {/* Optimize Spinner Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={runPlanningEngine}
                disabled={isPlanning}
                className={`p-2.5 rounded-2xl bg-[var(--md-primary)]/10 text-[var(--md-primary)] hover:bg-[var(--md-primary)]/20 transition-all cursor-pointer shadow-sm
                  ${isPlanning ? 'animate-spin' : ''}`}
                title="Force Planning Recalibration"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </motion.button>
            </div>

            {/* Mission Statement text */}
            <div className="bg-white/60 dark:bg-zinc-950/20 p-3.5 rounded-2xl border border-indigo-100/80 dark:border-white/5">
              {missionLoading ? (
                <div className="space-y-2 py-1">
                  <div className="h-3 w-4/5 bg-zinc-200 dark:bg-zinc-800 rounded animate-pulse"></div>
                  <div className="h-3 w-2/3 bg-zinc-200 dark:bg-zinc-800 rounded animate-pulse"></div>
                </div>
              ) : (
                <p className="text-xs text-app-secondary leading-relaxed font-medium">
                  "{todaysMission}"
                </p>
              )}
            </div>

            {todaysSessions.length > 0 && (
              <div className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-app-muted font-mono">
                  Today&apos;s work ({todayHoursPlanned.toFixed(1)}h planned)
                </p>
                {todaysSessions.map((session) => (
                  <div key={session.id} className="flex justify-between items-center text-[11px] bg-white/50 dark:bg-zinc-950/20 px-3 py-2 rounded-xl border border-indigo-100/60 dark:border-white/5">
                    <span className="font-semibold text-app-secondary truncate pr-2">{session.taskTitle}</span>
                    <span className="font-mono text-[var(--md-primary)] shrink-0">{session.plannedHours}h</span>
                  </div>
                ))}
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={fetchPlanExplanation}
              disabled={planExplanationLoading}
              className="text-[10px] font-bold text-[var(--md-primary)] underline cursor-pointer disabled:opacity-50"
            >
              {planExplanationLoading ? 'Explaining plan...' : 'Why this plan?'}
            </motion.button>
            {planExplanation && (
              <p className="text-[11px] text-app-secondary leading-relaxed bg-white/40 dark:bg-zinc-950/20 p-3 rounded-xl border border-indigo-100/50 dark:border-white/5">
                {planExplanation}
              </p>
            )}

            {/* Completion spark line */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] text-app-muted font-mono">
                <span>Task Backlog</span>
                <span>{completionRate}% Defended</span>
              </div>
              <div className="h-2 w-full bg-zinc-200/50 dark:bg-zinc-800/60 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${completionRate}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full"
                />
              </div>
            </div>
          </MD3Card>
        </motion.div>

        {/* 2. AI INSIGHT CARD (ASSISTANT SPEECHES) */}
        {insights.length > 0 && (
          <motion.div variants={cardVariants}>
            <MD3Card variant="elevated" className="border border-neutral-100 dark:border-neutral-800/40 p-4.5 bg-zinc-50/50 dark:bg-zinc-900/30">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-500/10 text-purple-500 rounded-xl">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-app-primary">{insights[0].title}</h5>
                    <p className="text-[10px] text-app-muted">Gemini Critical Guard</p>
                  </div>
                </div>

                <p className="text-xs text-app-muted leading-relaxed">
                  {insights[0].message}
                </p>

                {/* Intelligent Recovery CTA */}
                {riskAssessment.inJeopardyCount > 0 && (
                  <motion.button 
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={runAdaptiveReschedule}
                    className="w-full py-2.5 px-3 text-[11px] font-bold bg-amber-500 text-white dark:bg-amber-500 dark:text-zinc-950 rounded-xl hover:brightness-105 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-amber-500/10 mt-1"
                  >
                    <Activity className="w-3.5 h-3.5 animate-pulse" />
                    <span>Engage Smart Recovery</span>
                  </motion.button>
                )}
              </div>
            </MD3Card>
          </motion.div>
        )}

        {/* 3. TODAY'S WORK SESSIONS */}
        <motion.div variants={cardVariants} className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted flex items-center gap-1.5 font-mono">
              <Clock className="w-3.5 h-3.5" /> Today&apos;s Work Sessions
            </h4>
            <span className="text-[10px] font-bold text-[var(--md-primary)] uppercase tracking-wider bg-[var(--md-primary)]/10 px-2 py-0.5 rounded-full font-mono">
              {todaysSessions.length} block{todaysSessions.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="space-y-3">
            {todaysSessions.length === 0 ? (
              <div className="text-center py-8 bg-zinc-50 dark:bg-zinc-900/10 border border-dashed border-zinc-200 dark:border-zinc-800/80 rounded-3xl p-6">
                <Check className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-xs font-semibold text-app-secondary">No sessions scheduled for today</p>
                <p className="text-[10px] text-app-muted mt-0.5">Add tasks or refresh the plan to generate today&apos;s work.</p>
              </div>
            ) : (
              todaysSessions.map(session => {
                const parentTask = tasks.find(t => t.id === session.taskId);
                const remaining = parentTask ? getRemainingHours(parentTask) : session.plannedHours;

                return (
                  <MD3Card key={session.id} variant="elevated" className={`p-4 border transition-all
                    ${session.priority === 'High' ? 'border-red-100 dark:border-red-950/30' : 'border-zinc-200 dark:border-zinc-800/40'}`}>
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider
                            ${session.priority === 'High' ? 'bg-red-500/10 text-red-600 dark:text-red-500' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-500'}`}>
                            {session.priority} · Session {session.sessionIndex}
                          </span>
                          <h5 className="text-sm font-bold text-app-primary truncate">{session.taskTitle}</h5>
                          <p className="text-[10px] text-app-muted font-mono">
                            {session.plannedHours}h planned · {remaining.toFixed(1)}h remaining on task
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-app-muted shrink-0">
                          {new Date(session.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          onClick={() => completeSession(session.id)}
                          className="flex-1 py-2 text-[10px] font-bold bg-[var(--md-primary)] text-white rounded-xl cursor-pointer"
                        >
                          Complete session ({session.plannedHours}h)
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setPartialSessionId(partialSessionId === session.id ? null : session.id);
                            setPartialHours(Math.min(1, session.plannedHours));
                          }}
                          className="px-3 py-2 text-[10px] font-bold border border-zinc-300 dark:border-zinc-700 text-app-secondary rounded-xl cursor-pointer"
                        >
                          Partial
                        </motion.button>
                      </div>

                      {partialSessionId === session.id && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="number"
                            min={0.25}
                            max={session.plannedHours}
                            step={0.25}
                            value={partialHours}
                            onChange={(e) => setPartialHours(parseFloat(e.target.value) || 0)}
                            className="flex-1 h-9 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-app-primary"
                          />
                          <button
                            onClick={() => {
                              completeSession(session.id, partialHours);
                              setPartialSessionId(null);
                            }}
                            className="px-3 py-2 text-[10px] font-bold bg-indigo-600 text-white rounded-lg cursor-pointer"
                          >
                            Log hours
                          </button>
                        </div>
                      )}
                    </div>
                  </MD3Card>
                );
              })
            )}
          </div>
        </motion.div>

        {/* 4. UPCOMING DEADLINES */}
        <motion.div variants={cardVariants} className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted flex items-center gap-1.5 font-mono">
              <Clock className="w-3.5 h-3.5" /> Upcoming Deadlines
            </h4>
          </div>

          <div className="space-y-3">
            {activeTasks.length === 0 ? (
              <div className="text-center py-6 text-xs text-app-muted">All deadlines guarded.</div>
            ) : (
              activeTasks.slice(0, 3).map(task => (
                  <MD3Card key={task.id} variant="elevated" className="p-3 border border-zinc-200 dark:border-zinc-800/40">
                    <h5 className="text-sm font-bold text-app-primary truncate">{task.title}</h5>
                    <p className="text-[10px] text-app-muted font-mono mt-1">
                      {getRemainingHours(task).toFixed(1)}h remaining · {formatDeadlineCountdown(task.deadline)}
                    </p>
                  </MD3Card>
                ))
            )}
          </div>
        </motion.div>

        {/* 5. PROGRESS OVERVIEW — was section 4 */}
        <motion.div variants={cardVariants}>
          <MD3Card variant="elevated" className="border border-neutral-100 dark:border-neutral-800/40 p-5 bg-zinc-50/20 dark:bg-zinc-900/10">
            <div className="flex items-center justify-between gap-6">
              <div className="space-y-2 flex-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted font-mono flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-blue-500" /> Backlog Guard Score
                </h4>
                <div>
                  <p className="text-3xl font-black tracking-tight text-app-primary">{completionRate}%</p>
                  <p className="text-xs text-app-muted leading-normal mt-0.5">
                    {completedTasks.length} of {tasks.length} tasks completed successfully.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1.5">
                  <div className="bg-[var(--md-surface-container)] p-2 rounded-xl text-center">
                    <p className="text-[9px] font-bold text-app-muted font-mono">Active</p>
                    <p className="text-sm font-black text-blue-500">{activeTasks.length}</p>
                  </div>
                  <div className="bg-[var(--md-surface-container)] p-2 rounded-xl text-center">
                    <p className="text-[9px] font-bold text-app-muted font-mono">Work Limit</p>
                    <p className="text-sm font-black text-indigo-500">{user?.dailyWorkHours}h/day</p>
                  </div>
                </div>
              </div>

              {/* Circular SVG Progress Ring */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    className="text-zinc-200 dark:text-zinc-800"
                    strokeWidth="8"
                    stroke="currentColor"
                    fill="transparent"
                    r="38"
                    cx="50"
                    cy="50"
                  />
                  <motion.circle
                    className="text-[var(--md-primary)]"
                    strokeWidth="8"
                    strokeDasharray="238.7"
                    strokeDashoffset={238.7 - (238.7 * completionRate) / 100}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="38"
                    cx="50"
                    cy="50"
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <UserCheck className="w-5 h-5 text-[var(--md-primary)]" />
                </div>
              </div>
            </div>
          </MD3Card>
        </motion.div>

        {/* WEEKLY SUMMARY */}
        {weeklySummary && (
          <motion.div variants={cardVariants}>
            <MD3Card variant="elevated" className="p-4 border border-zinc-200 dark:border-zinc-800/40">
              <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted mb-3">This Week</h4>
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="text-center">
                  <p className="text-lg font-black text-app-primary">{weeklySummary.tasksCompleted}</p>
                  <p className="text-[9px] text-app-muted uppercase">Tasks Done</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-app-primary">{weeklySummary.hoursWorked}h</p>
                  <p className="text-[9px] text-app-muted uppercase">Worked</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-500">{weeklySummary.completionRate}%</p>
                  <p className="text-[9px] text-app-muted uppercase">On Plan</p>
                </div>
              </div>
              <p className="text-xs font-semibold text-app-secondary">{weeklySummary.headline}</p>
              <p className="text-[11px] text-app-muted mt-1">{weeklySummary.productivityTrend}</p>
            </MD3Card>
          </motion.div>
        )}

        {/* PLANNING HISTORY */}
        {planningHistory.length > 0 && (
          <motion.div variants={cardVariants} className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted px-1 font-mono">
              Planning Timeline
            </h4>
            <MD3Card variant="elevated" className="p-0 border border-zinc-200 dark:border-zinc-800/40 divide-y divide-zinc-100 dark:divide-zinc-800/40">
              {planningHistory.map((item, idx) => (
                <div key={idx} className="p-3 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-app-secondary">{item.label}</span>
                    <span className="text-app-faint shrink-0">{item.date}</span>
                  </div>
                  <p className="text-app-muted mt-0.5 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </MD3Card>
          </motion.div>
        )}

        {/* 6. RECENT AI ACTIVITY */}
        <motion.div variants={cardVariants} className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted px-1 font-mono flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-indigo-500" /> Recent Cognitive Decisions
          </h4>

          <MD3Card variant="elevated" className="p-0 border border-neutral-100 dark:border-neutral-800/40">
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/40">
              {aiActivityLogs.length === 0 ? (
                <p className="text-[11px] text-app-muted p-4 text-center font-mono">
                  Adaptive core online. Monitoring disruptions...
                </p>
              ) : (
                aiActivityLogs.map(log => (
                  <div key={log.id} className="p-3.5 text-[11px] flex gap-3 items-start hover:bg-zinc-50/50 dark:hover:bg-zinc-900/30 transition-colors">
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase shrink-0 font-mono tracking-wider
                      ${log.type === 'AI' ? 'bg-purple-500/10 text-purple-500 border border-purple-500/15' : ''}
                      ${log.type === 'Task' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/15' : ''}
                      ${log.type === 'System' ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/15' : ''}
                    `}>
                      {log.type}
                    </span>
                    <div className="flex-1 space-y-0.5">
                      <p className="font-bold text-app-secondary">{log.action}</p>
                      <p className="text-app-muted leading-relaxed text-[10px]">{log.details}</p>
                    </div>
                    <span className="text-[9px] text-app-muted shrink-0 font-mono">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </MD3Card>
        </motion.div>

      </motion.div>

      {/* Floating Action Button for New Task */}
      <MD3FAB 
        icon={<Plus className="w-5.5 h-5.5 text-[var(--md-on-primary-container)]" />} 
        extendedLabel="New Task"
        onClick={onAddTaskOpen} 
        className="fixed bottom-24 right-6 sm:absolute sm:bottom-24"
      />
    </div>
  );
};

// ==========================================
// 5. CALENDAR SCHEDULE SCREEN (GOOGLE CALENDAR FEEL)
// ==========================================
export const CalendarScreen: React.FC = () => {
  const { 
    workSessions,
    user, 
    googleCalendarConnected, 
    connectGoogleCalendar, 
    syncWithGoogleCalendar, 
    isSyncingCalendar 
  } = useAppState();

  const [syncStatus, setSyncStatus] = useState<'idle' | 'success'>('idle');

  const scheduledSessions = workSessions
    .filter(s => s.status !== 'Completed')
    .sort((a, b) => new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime());

  const handleSync = async () => {
    await syncWithGoogleCalendar();
    setSyncStatus('success');
    setTimeout(() => setSyncStatus('idle'), 3000);
  };

  return (
    <div className="h-full overflow-y-auto pb-24 px-5 pt-4 space-y-5 animate-fade-in scrollbar-none bg-[var(--md-surface)]">
      {/* Title */}
      <div className="space-y-0.5 pt-2 px-0.5">
        <p className="text-[10px] uppercase font-bold tracking-widest text-app-muted font-mono">Time Blocks</p>
        <h3 className="text-xl font-black text-app-primary">Planned Timeline</h3>
      </div>

      {/* Calendar Synchronization */}
      <MD3Card variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40 bg-zinc-50/30 dark:bg-zinc-900/10">
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 shrink-0">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h5 className="text-xs font-bold text-app-primary">Calendar Synchronization</h5>
              <p className="text-[10px] text-app-muted leading-normal">
                {googleCalendarConnected ? 'Active: Synced with Google Calendar' : 'Sync scheduled tasks as calendar events.'}
              </p>
            </div>
          </div>

          <div>
            {!googleCalendarConnected ? (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={connectGoogleCalendar}
                className="px-3.5 py-1.5 text-xs font-bold bg-[var(--md-primary)] text-white rounded-full hover:brightness-105 active:scale-95 transition-all cursor-pointer shadow-sm shadow-blue-500/10"
              >
                Connect
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleSync}
                disabled={isSyncingCalendar}
                className={`px-3.5 py-1.5 text-[10px] font-bold rounded-full border flex items-center gap-1.5 cursor-pointer transition-all
                  ${syncStatus === 'success' 
                    ? 'bg-green-500 text-white border-green-500 shadow-sm shadow-green-500/10' 
                    : 'border-zinc-200 dark:border-zinc-800 text-app-secondary hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
              >
                {isSyncingCalendar ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Syncing</span>
                  </>
                ) : syncStatus === 'success' ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Synced</span>
                  </>
                ) : (
                  'Sync Now'
                )}
              </motion.button>
            )}
          </div>
        </div>
      </MD3Card>

      {/* Hourly timeline slots */}
      <div className="relative border-l border-zinc-200/50 dark:border-zinc-800/80 ml-2.5 pl-6 space-y-6 pt-2">
        {scheduledSessions.length === 0 ? (
          <div className="py-12 text-center text-xs text-app-muted max-w-[240px] mx-auto leading-relaxed">
            No work sessions scheduled. Add tasks with effort and deadlines for the planner to split them into daily blocks.
          </div>
        ) : (
          scheduledSessions.map((session, index) => {
            const scheduledDate = new Date(session.scheduledTime);
            const timeString = scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateString = scheduledDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
            
            return (
              <motion.div 
                key={session.id} 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="relative"
              >
                <span className="absolute -left-[31px] top-2.5 w-3 h-3 rounded-full bg-[var(--md-primary)] border-2 border-[var(--md-surface)] shadow-md"></span>

                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-bold font-mono text-[var(--md-primary)] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] px-2.5 py-0.5 rounded-full border border-[var(--md-primary)]/10">
                    {timeString} — {dateString}
                  </span>
                  <span className="text-[10px] text-app-muted font-mono">
                    Session {session.sessionIndex} · {session.plannedHours}h
                  </span>
                </div>

                <MD3Card variant="elevated" className="p-4 border-l-4 border-l-[var(--md-primary)] bg-zinc-50/20 dark:bg-zinc-900/10">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider
                        ${session.priority === 'High' ? 'bg-red-500/10 text-red-600 dark:text-red-500' : 'bg-blue-500/10 text-blue-600 dark:text-blue-500'}`}
                      >
                        {session.priority}
                      </span>
                      <span className="text-[9px] text-app-muted">
                        Daily work session
                      </span>
                    </div>
                    <h5 className="text-sm font-bold text-app-primary">{session.taskTitle}</h5>
                  </div>
                </MD3Card>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

// ==========================================
// 6. TASKS BACKLOG SCREEN (GOOGLE TASKS FEEL)
// ==========================================
export const TasksScreen: React.FC<{ onAddTaskOpen: () => void }> = ({ onAddTaskOpen }) => {
  const { tasks, toggleTaskCompletion, deleteTask } = useAppState();

  const active = tasks.filter(t => t.status !== 'Completed');
  const completed = tasks.filter(t => t.status === 'Completed');

  if (tasks.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center px-8 pb-24 text-center bg-[var(--md-surface)]">
        <div className="text-5xl mb-4">🎉</div>
        <h3 className="text-xl font-black text-app-primary mb-2">You&apos;re all caught up!</h3>
        <p className="text-sm text-app-muted mb-6">Create your first task to get started.</p>
        <MD3Button variant="filled" onClick={onAddTaskOpen} icon={<Plus className="w-4 h-4" />}>Add Task</MD3Button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-24 px-5 pt-4 space-y-5 animate-fade-in scrollbar-none bg-[var(--md-surface)]">
      
      {/* Header */}
      <div className="flex justify-between items-center pt-2 px-0.5">
        <div className="space-y-0.5">
          <p className="text-[10px] uppercase font-bold tracking-widest text-app-muted font-mono">Tasks List</p>
          <h3 className="text-xl font-black text-app-primary">Backlog Manager</h3>
        </div>
        <MD3Button 
          variant="tonal" 
          onClick={onAddTaskOpen}
          className="px-4 py-1.5 h-auto text-xs font-bold"
          icon={<Plus className="w-3.5 h-3.5" />}
        >
          Add Task
        </MD3Button>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-2 gap-3.5">
        <MD3Card variant="filled" className="p-3 text-center border border-zinc-100/50 dark:border-zinc-800/10 bg-zinc-50/50 dark:bg-zinc-900/20">
          <p className="text-[10px] font-bold text-app-muted tracking-wider font-mono">Pending Guard</p>
          <p className="text-xl font-black text-blue-500 mt-1">{active.length}</p>
        </MD3Card>
        <MD3Card variant="filled" className="p-3 text-center border border-zinc-100/50 dark:border-zinc-800/10 bg-zinc-50/50 dark:bg-zinc-900/20">
          <p className="text-[10px] font-bold text-app-muted tracking-wider font-mono">Defended Complete</p>
          <p className="text-xl font-black text-emerald-500 mt-1">{completed.length}</p>
        </MD3Card>
      </div>

      {/* Active Tasks List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted px-0.5 font-mono">
          Active Backlog ({active.length})
        </h4>

        <div className="space-y-3">
          {active.length === 0 ? (
            <p className="text-xs text-app-muted text-center py-8 font-mono leading-relaxed border border-dashed border-zinc-200 dark:border-zinc-800/80 rounded-3xl">
              No tasks in active buffer! Backlog fully defended.
            </p>
          ) : (
            active.map(task => (
              <MD3Card key={task.id} variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40">
                <div className="flex items-start gap-3.5">
                  <button
                    onClick={() => toggleTaskCompletion(task.id)}
                    className="mt-0.5 flex items-center justify-center w-5 h-5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:border-[var(--md-primary)] text-transparent hover:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer shrink-0 transition-all bg-white dark:bg-zinc-950"
                  >
                    <Check className="w-3 h-3" />
                  </button>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider
                        ${task.priority === 'High' ? 'bg-red-500/10 text-red-600 dark:text-red-500' : 'bg-blue-500/10 text-blue-600 dark:text-blue-500'}`}
                      >
                        {task.priority} Priority
                      </span>
                      <span className="text-[9px] text-app-muted flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3" /> {task.durationHours}h total
                      </span>
                    </div>
                    <h5 className="text-sm font-bold text-app-primary leading-snug break-words">
                      {task.title}
                    </h5>
                    <p className="text-xs text-app-muted leading-relaxed break-words">
                      {task.description}
                    </p>
                    <div className="flex gap-3 text-[10px] font-mono mt-2 pt-1 border-t border-zinc-200 dark:border-zinc-800/20">
                      <span className="text-emerald-600 dark:text-emerald-500">{(task.completedHours ?? 0).toFixed(1)}h done</span>
                      <span className="text-[var(--md-primary)]">{getRemainingHours(task).toFixed(1)}h left</span>
                      <span className="text-app-muted ml-auto">
                        {formatDeadlineCountdown(task.deadline)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-1 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer shrink-0 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </MD3Card>
            ))
          )}
        </div>
      </div>

      {/* Completed Tasks List */}
      {completed.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted px-0.5 font-mono">
            Defended Completed ({completed.length})
          </h4>

          <div className="space-y-3">
            {completed.map(task => (
              <MD3Card key={task.id} variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40 bg-zinc-50/50 dark:bg-zinc-900/10 opacity-60">
                <div className="flex items-start gap-3.5">
                  <button
                    onClick={() => toggleTaskCompletion(task.id)}
                    className="mt-0.5 flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white cursor-pointer shrink-0 transition-all"
                  >
                    <Check className="w-3 h-3" />
                  </button>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h5 className="text-sm font-bold text-zinc-500 line-through truncate">
                      {task.title}
                    </h5>
                    <p className="text-xs text-zinc-400 line-through line-clamp-1 leading-normal">
                      {task.description}
                    </p>
                  </div>

                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-1 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer shrink-0 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </MD3Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 7. PROFILE & PREFERENCES SCREEN (GOOGLE STYLE)
// ==========================================
export const ProfileScreen: React.FC = () => {
  const { user, signOut, theme, toggleTheme, completeOnboarding } = useAppState();

  const handleUpdateHours = (change: number) => {
    if (!user) return;
    const nextVal = Math.max(2, Math.min(12, user.dailyWorkHours + change));
    completeOnboarding(user.name, nextVal, user.preferredWorkPeriod);
  };

  const handleUpdatePeriod = (p: 'Morning' | 'Afternoon' | 'Evening') => {
    if (!user) return;
    completeOnboarding(user.name, user.dailyWorkHours, p);
  };

  return (
    <div className="h-full overflow-y-auto pb-24 px-5 pt-4 space-y-5 animate-fade-in scrollbar-none bg-[var(--md-surface)]">
      <div className="space-y-0.5 pt-2 px-0.5">
        <p className="text-[10px] uppercase font-bold tracking-widest text-app-muted font-mono">User Settings</p>
        <h3 className="text-xl font-black">Pilot Settings</h3>
      </div>

      {/* Profile summary card */}
      <MD3Card variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40 bg-zinc-50/20 dark:bg-zinc-900/10">
        <div className="flex items-center gap-4">
          {user?.photoUrl ? (
            <img 
              src={user.photoUrl} 
              alt="profile" 
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border-2 border-[var(--md-primary)] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center font-bold text-lg border border-[var(--md-primary)] shrink-0">
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-app-primary truncate">{user?.name || 'Google User'}</h4>
            <p className="text-[10px] text-app-muted truncate">{user?.email}</p>
          </div>
          <button 
            onClick={signOut}
            className="p-2.5 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95 transition-all cursor-pointer border border-red-500/10"
            title="Terminate Session"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </MD3Card>

      {/* CORE SCHEDULING CONTROLS */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-app-muted px-0.5 font-mono">
          Planning Parameter Configuration
        </h4>

        <MD3Card variant="elevated" className="p-0 border border-zinc-100 dark:border-zinc-800/40">
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/40 text-xs">
            
            {/* Hour limit toggler */}
            <div className="p-4 flex items-center justify-between">
              <div className="space-y-1 pr-4 flex-1">
                <p className="font-bold text-app-secondary">Daily Hour Limit</p>
                <p className="text-[10px] text-app-muted leading-normal">
                  Allocates maximum work blocks per 24 hours to secure mental stamina.
                </p>
              </div>
              
              <div className="flex items-center gap-2.5 shrink-0 bg-[var(--md-surface-container)] p-1.5 rounded-2xl border border-zinc-200/25 dark:border-zinc-800/20">
                <motion.button 
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleUpdateHours(-1)}
                  className="w-7 h-7 bg-[var(--md-surface-container-high)] text-app-secondary font-bold flex items-center justify-center rounded-lg cursor-pointer hover:bg-app-card-muted"
                >
                  -
                </motion.button>
                <span className="font-mono font-bold text-xs text-[var(--md-primary)] px-1 w-9 text-center">
                  {user?.dailyWorkHours}h
                </span>
                <motion.button 
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleUpdateHours(1)}
                  className="w-7 h-7 bg-[var(--md-surface-container-high)] text-app-secondary font-bold flex items-center justify-center rounded-lg cursor-pointer hover:bg-app-card-muted"
                >
                  +
                </motion.button>
              </div>
            </div>

            {/* Peak window select */}
            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <p className="font-bold text-app-secondary">Focused Window</p>
                <p className="text-[10px] text-app-muted leading-normal">
                  Calibrates the scheduler to prioritize heavy tasks inside this window.
                </p>
              </div>
              
              <div className="flex gap-2.5 pt-1">
                {(['Morning', 'Afternoon', 'Evening'] as const).map(p => {
                  const isSel = user?.preferredWorkPeriod === p;
                  return (
                    <button
                      key={p}
                      onClick={() => handleUpdatePeriod(p)}
                      className={`flex-1 py-2.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer
                        ${isSel 
                          ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-[var(--md-primary)] shadow-inner' 
                          : 'border-zinc-200 dark:border-zinc-800 text-app-muted hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* App Screen theme */}
            <div className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="font-bold text-app-secondary">Aesthetic Darkness</p>
                <p className="text-[10px] text-app-muted">Toggles pitch black dark color maps.</p>
              </div>

              <button
                onClick={toggleTheme}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer
                  ${theme === 'dark' ? 'bg-[var(--md-primary)]' : 'bg-zinc-200'}`}
              >
                <motion.div 
                  layout
                  className="w-5 h-5 rounded-full bg-white absolute top-0.5 left-0.5 shadow"
                  animate={{ x: theme === 'dark' ? 20 : 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              </button>
            </div>

          </div>
        </MD3Card>
      </div>

      {/* Safety info footer */}
      <div className="text-center py-6 space-y-1 border-t border-zinc-200/50 dark:border-zinc-800/20">
        <p className="text-[10px] font-bold text-app-muted tracking-widest font-mono">PlanPilot Mobile v1.1</p>
        <p className="text-[9px] text-app-muted leading-normal max-w-[200px] mx-auto">
          Secured with local offline sandboxes and high-fidelity Google Gemini AI algorithms.
        </p>
      </div>
    </div>
  );
};

// ==========================================
// 8. ADD TASK SCREEN (MATERIAL DESIGN 3)
// ==========================================
export const AddTaskScreen: React.FC = () => {
  const { addTask, setScreen } = useAppState();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [effortType, setEffortType] = useState('medium'); // quick, medium, large, custom
  const [durationHours, setDurationHours] = useState(2);
  const [deadline, setDeadline] = useState(() => {
    // Default to tomorrow at 17:00
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(17, 0, 0, 0);
    return tomorrow.toISOString().substring(0, 16); // format for datetime-local input
  });

  const [isListening, setIsListening] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [voiceToast, setVoiceToast] = useState<string | null>(null);

  const startListening = () => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognitionClass) {
      setVoiceToast("❌ Speech recognition is not supported in this browser. Please use Chrome or Safari.");
      return;
    }

    // Clear previous errors & state
    setErrors({});
    setVoiceToast("🎙️ Listening... Speak task details clearly.");
    setIsListening(true);

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      let finalTranscript = '';

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        const currentText = finalTranscript || interimTranscript;
        if (currentText.trim()) {
          setTitle(currentText);
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        console.error("Speech recognition error:", event);
        if (event.error === 'not-allowed') {
          setVoiceToast("🚫 Microphone access denied. Please allow mic permission and retry.");
        } else if (event.error === 'no-speech') {
          setVoiceToast("⚠️ No speech was detected. Tap mic to retry.");
        } else {
          setVoiceToast(`❌ Speech error: ${event.error}. Please retry.`);
        }
      };

      recognition.onend = async () => {
        setIsListening(false);
        
        const speechText = finalTranscript.trim();
        if (!speechText) {
          setVoiceToast("⚠️ No speech was detected. Tap mic to retry.");
          return;
        }

        // We have the speech! Let's send it to Gemini
        setVoiceToast("⚙️ Calibrating task attributes via Gemini AI...");
        
        try {
          const geminiService = GeminiService.getInstance();
          // Get local timezone datetime string for reference (YYYY-MM-DDTHH:mm)
          const now = new Date();
          // Format current time properly for datetime-local
          const year = now.getFullYear();
          const month = String(now.getMonth() + 1).padStart(2, '0');
          const day = String(now.getDate()).padStart(2, '0');
          const hoursStr = String(now.getHours()).padStart(2, '0');
          const minutesStr = String(now.getMinutes()).padStart(2, '0');
          const currentDateTimeStr = `${year}-${month}-${day}T${hoursStr}:${minutesStr}`;
          
          const extracted = await geminiService.extractTaskFromSpeech(speechText, currentDateTimeStr);
          
          // 1. Title refinement
          if (extracted.title) {
            setTitle(extracted.title);
          } else {
            setTitle(speechText);
          }

          // Populate raw transcript in description to keep context
          setDescription(`Voice transcript: "${speechText}"`);

          // 2. Deadline
          let deadlineMissing = false;
          if (extracted.deadline) {
            const date = new Date(extracted.deadline);
            if (!isNaN(date.getTime()) && date.getTime() > Date.now()) {
              setDeadline(extracted.deadline);
            } else {
              deadlineMissing = true;
              setDeadline("");
            }
          } else {
            deadlineMissing = true;
            setDeadline("");
          }

          // 3. Duration Hours / Estimated Effort
          let effortMissing = false;
          if (extracted.durationHours && extracted.durationHours > 0) {
            const hours = extracted.durationHours;
            if (hours === 1) {
              setEffortType('quick');
              setDurationHours(1);
            } else if (hours === 2) {
              setEffortType('medium');
              setDurationHours(2);
            } else if (hours === 4) {
              setEffortType('large');
              setDurationHours(4);
            } else {
              setEffortType('custom');
              setDurationHours(hours);
            }
          } else {
            effortMissing = true;
            setEffortType('custom');
            setDurationHours(0);
          }

          // 4. Priority
          let priorityMissing = false;
          if (extracted.priority) {
            setPriority(extracted.priority);
          } else {
            priorityMissing = true;
          }

          // Track missing items for clear guidance
          const missing: string[] = [];
          const newErrs: { [key: string]: string } = {};

          if (deadlineMissing) {
            missing.push("Deadline Date & Time");
            newErrs.deadline = "Please specify a valid future deadline.";
          }
          if (effortMissing) {
            missing.push("Estimated Effort");
            newErrs.durationHours = "Estimated effort is required.";
          }
          if (priorityMissing) {
            missing.push("Importance Level");
          }

          if (missing.length > 0) {
            setErrors(newErrs);
            setVoiceToast(`⚠️ Parsed speech. Please specify missing: ${missing.join(', ')}.`);
          } else {
            setVoiceToast("✅ Voice task successfully parsed and populated!");
          }

        } catch (err: any) {
          console.error("Gemini task extraction failed:", err);
          setVoiceToast(`❌ Gemini extraction failed. Please fill the fields manually.`);
        }
      };

      recognition.start();

    } catch (err: any) {
      setIsListening(false);
      console.error("Speech recognition startup failure:", err);
      setVoiceToast(`❌ Mic initialization failed: ${err.message || err}`);
    }
  };

  const handleCreate = async () => {
    const newErrors: { [key: string]: string } = {};

    // Validations:
    // 1. Title cannot be empty
    if (!title.trim()) {
      newErrors.title = "Task title is required.";
    }

    // 2. Deadline cannot be in the past
    const selectedDeadline = new Date(deadline);
    if (isNaN(selectedDeadline.getTime())) {
      newErrors.deadline = "Please specify a valid deadline.";
    } else if (selectedDeadline.getTime() < Date.now()) {
      newErrors.deadline = "Deadline date/time cannot be in the past.";
    }

    // 3. Effort must be greater than zero
    if (durationHours <= 0) {
      newErrors.durationHours = "Estimated effort must be greater than 0 hours.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Process Task Creation
    await addTask({
      title: title.trim(),
      description: description.trim() || 'Custom scheduled productivity objective.',
      priority,
      durationHours,
      deadline: selectedDeadline.toISOString(),
      status: 'Pending',
    });

    // Go back to dashboard on completion
    setScreen('Dashboard');
  };

  return (
    <div className="h-full overflow-y-auto pb-24 px-5 pt-4 space-y-6 animate-fade-in scrollbar-none bg-[var(--md-surface)] relative">
      {/* Top Navigation Bar with Back Arrow */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => setScreen('Dashboard')}
          className="p-2.5 rounded-full bg-zinc-100/50 dark:bg-zinc-900/40 text-app-secondary hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all cursor-pointer border border-zinc-200/10"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <p className="text-[10px] uppercase font-bold tracking-widest text-app-muted font-mono">Pilot Cockpit</p>
          <h3 className="text-xl font-black">Plan New Mission</h3>
        </div>
      </div>

      {/* Voice Prompt Toast Notification */}
      <AnimatePresence>
        {voiceToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-3.5 rounded-2xl bg-indigo-500 text-white font-medium text-xs shadow-md border border-indigo-400 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 animate-spin-slow" />
              <span>{voiceToast}</span>
            </span>
            <button onClick={() => setVoiceToast(null)} className="font-bold opacity-80 hover:opacity-100 text-[10px] uppercase">Dismiss</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-5">
        {/* TASK TITLE & VOICE INPUT CONTAINER */}
        <MD3Card variant="elevated" className="p-4 border border-zinc-100 dark:border-zinc-800/40 bg-zinc-50/10 dark:bg-zinc-900/5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <MD3TextField
                id="task_title_input"
                label="Task Title"
                value={title}
                onChange={e => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors(prev => ({ ...prev, title: '' }));
                }}
                error={!!errors.title}
                supportingText={errors.title || "Specify what needs to be delivered."}
                disabled={isListening}
              />
            </div>
            
            {/* MD3 Voice Input Segment */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startListening}
              disabled={isListening}
              className={`p-3.5 rounded-2xl border text-white transition-all cursor-pointer shadow-md shrink-0 mt-0.5
                ${isListening 
                  ? 'bg-red-500 border-red-500 animate-pulse' 
                  : 'bg-indigo-600 border-indigo-500 hover:bg-indigo-700 shadow-indigo-500/10'}`}
              title="Speak Task Directive"
            >
              <Mic className="w-5 h-5" />
            </motion.button>
          </div>

          <MD3TextField
            id="task_description_input"
            label="Brief Description (Optional)"
            value={description}
            onChange={e => setDescription(e.target.value)}
            supportingText="Optional context to calibrate cognitive breakdown."
            disabled={isListening}
          />
        </MD3Card>

        {/* TIME & DEADLINE CARD */}
        <MD3Card variant="elevated" className="p-5 border border-zinc-100 dark:border-zinc-800/40 bg-zinc-50/10 dark:bg-zinc-900/5 space-y-4">
          <div className="flex flex-col gap-1.5 w-full">
            <label className="text-[11px] font-bold text-app-muted uppercase tracking-widest pl-1 font-mono">
              Deadline Date & Time
            </label>
            <input
              id="task_deadline_picker"
              type="datetime-local"
              value={deadline}
              onChange={e => {
                setDeadline(e.target.value);
                if (errors.deadline) setErrors(prev => ({ ...prev, deadline: '' }));
              }}
              className={`w-full h-14 px-4 pt-1 rounded-xl bg-[var(--md-surface-container-high)] border-b text-sm font-medium focus:outline-none focus:border-[var(--md-primary)] text-app-primary transition-colors
                ${errors.deadline ? 'border-red-500 focus:border-red-500' : 'border-[var(--md-outline)]'}`}
              disabled={isListening}
            />
            {errors.deadline ? (
              <span className="text-[11px] px-1 text-red-500 font-medium">{errors.deadline}</span>
            ) : (
              <span className="text-[10px] px-1 text-neutral-400">PlanPilot requires real, future-bounded deadline locks.</span>
            )}
          </div>
        </MD3Card>

        {/* PARAMETERS & EFFORT */}
        <MD3Card variant="elevated" className="p-5 border border-zinc-100 dark:border-zinc-800/40 bg-zinc-50/10 dark:bg-zinc-900/5 space-y-5">
          {/* Estimated Effort Segmented Controls */}
          <div className="space-y-2.5">
            <label className="text-[11px] font-bold text-app-muted uppercase tracking-widest pl-1 font-mono">
              Estimated Effort
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: '⚡ Quick (1h)', value: 'quick', hours: 1 },
                { label: '📅 Medium (2h)', value: 'medium', hours: 2 },
                { label: '🚀 Large (4h)', value: 'large', hours: 4 },
                { label: '🛠️ Custom Hours', value: 'custom', hours: 0 }
              ].map(item => {
                const isSelected = effortType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    id={`effort_chip_${item.value}`}
                    onClick={() => {
                      setEffortType(item.value);
                      if (item.value !== 'custom') {
                        setDurationHours(item.hours);
                      } else {
                        setDurationHours(1.5); // Default start custom value
                      }
                      if (errors.durationHours) setErrors(prev => ({ ...prev, durationHours: '' }));
                    }}
                    className={`py-3.5 px-3 rounded-2xl text-xs font-bold transition-all cursor-pointer border text-center
                      ${isSelected
                        ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-[var(--md-primary)] shadow-inner font-black ring-1 ring-offset-1 dark:ring-offset-zinc-950 ring-[var(--md-primary)]'
                        : 'border-zinc-200 dark:border-zinc-800 text-app-muted hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
                    disabled={isListening}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            
            {effortType === 'custom' && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="pt-2"
              >
                <MD3TextField
                  id="custom_hours_input"
                  label="Custom Duration (Hours)"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={durationHours || ''}
                  onChange={e => {
                    setDurationHours(parseFloat(e.target.value) || 0);
                    if (errors.durationHours) setErrors(prev => ({ ...prev, durationHours: '' }));
                  }}
                  error={!!errors.durationHours}
                  supportingText={errors.durationHours || "Enter custom hours needed to complete the task."}
                  disabled={isListening}
                />
              </motion.div>
            )}
          </div>

          {/* Importance Selection */}
          <div className="space-y-2.5 pt-1.5">
            <label className="text-[11px] font-bold text-app-muted uppercase tracking-widest pl-1 font-mono">
              Importance Level
            </label>
            <div className="flex gap-2.5">
              {[
                { label: 'Low', value: 'Low', color: 'bg-zinc-500/15 border-zinc-400 text-app-muted' },
                { label: 'Medium', value: 'Medium', color: 'bg-indigo-500/15 border-indigo-400 text-indigo-500 dark:text-indigo-400' },
                { label: 'High', value: 'High', color: 'bg-red-500/15 border-red-400 text-red-500 dark:text-red-400' }
              ].map(item => {
                const isSelected = priority === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    id={`priority_chip_${item.value}`}
                    onClick={() => setPriority(item.value as 'High' | 'Medium' | 'Low')}
                    className={`flex-1 py-3.5 rounded-2xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer
                      ${isSelected
                        ? `${item.color} shadow-inner font-black ring-1 ring-offset-1 dark:ring-offset-zinc-950 ring-[var(--md-primary)]`
                        : 'border-zinc-200 dark:border-zinc-800 text-app-muted hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
                    disabled={isListening}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </MD3Card>

        {/* PRIMARY SUBMIT ACTION BUTTON */}
        <div className="pt-2.5 pb-12">
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="button"
            id="create_task_button"
            onClick={handleCreate}
            disabled={isListening}
            className="w-full py-4 px-4 bg-[var(--md-primary)] hover:bg-[var(--md-primary)]/90 text-[var(--md-on-primary)] rounded-3xl font-black text-sm uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-blue-500/10 flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            <span>Create Task Directive</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};
