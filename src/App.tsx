/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppStateProvider, useAppState } from './providers/AppStateProvider';
import { 
  SplashScreen, 
  SignInScreen, 
  OnboardingScreen, 
  DashboardScreen, 
  CalendarScreen, 
  TasksScreen, 
  ProfileScreen,
  AddTaskScreen
} from './screens/AppScreens';
import { MD3BottomNavBar, MD3TextField, MD3Button } from './widgets/MD3Widgets';
import { 
  Compass, 
  Calendar, 
  CheckSquare, 
  User, 
  Plus, 
  Sun, 
  Moon,
  Smartphone,
  Sparkles,
  AlertTriangle,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function DashboardShell() {
  const { 
    currentScreen, 
    setScreen, 
    theme, 
    toggleTheme, 
    smartRecoveryResult,
    isSmartRecoverySheetOpen,
    setIsSmartRecoverySheetOpen,
    confirmRecovery,
    isCheckInOpen,
    setIsCheckInOpen,
    submitEndOfDayCheckIn,
    todaysSessions,
  } = useAppState();

  // Nav Items mapping to bottom bar (Material 3 specs)
  const navItems = [
    { id: 'Dashboard', label: 'Dashboard', icon: <Compass className="w-5 h-5" />, activeIcon: <Compass className="w-5 h-5 text-[var(--md-on-secondary-container)]" /> },
    { id: 'Calendar', label: 'Calendar', icon: <Calendar className="w-5 h-5" />, activeIcon: <Calendar className="w-5 h-5 text-[var(--md-on-secondary-container)]" /> },
    { id: 'Tasks', label: 'Backlog', icon: <CheckSquare className="w-5 h-5" />, activeIcon: <CheckSquare className="w-5 h-5 text-[var(--md-on-secondary-container)]" /> },
    { id: 'Profile', label: 'Settings', icon: <User className="w-5 h-5" />, activeIcon: <User className="w-5 h-5 text-[var(--md-on-secondary-container)]" /> },
  ];

  // Render proper screen content
  const renderScreenContent = () => {
    switch (currentScreen) {
      case 'Splash':
        return <SplashScreen />;
      case 'SignIn':
        return <SignInScreen />;
      case 'Onboarding':
        return <OnboardingScreen />;
      case 'Dashboard':
        return <DashboardScreen onAddTaskOpen={() => setScreen('AddTask')} />;
      case 'Calendar':
        return <CalendarScreen />;
      case 'Tasks':
        return <TasksScreen onAddTaskOpen={() => setScreen('AddTask')} />;
      case 'Profile':
        return <ProfileScreen />;
      case 'AddTask':
        return <AddTaskScreen />;
      default:
        return <SplashScreen />;
    }
  };

  const isTabScreen = ['Dashboard', 'Calendar', 'Tasks', 'Profile'].includes(currentScreen);

  return (
    <div className="min-h-screen w-full bg-[var(--md-surface)] text-app-primary flex items-center justify-center relative overflow-hidden font-sans p-0 sm:p-4">
      {/* Dynamic Aesthetic Ambient Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] rounded-full bg-blue-500/10 blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] rounded-full bg-indigo-500/10 blur-[100px] pointer-events-none"></div>

      {/* MAIN INTERACTIVE APP CONTAINER CANVAS */}
      <div className="relative w-full h-screen sm:h-[820px] sm:max-w-[410px] sm:rounded-[36px] sm:border sm:border-zinc-200/40 dark:sm:border-zinc-800/40 sm:shadow-2xl sm:shadow-indigo-500/5 bg-[var(--md-surface)] flex flex-col overflow-hidden transition-all duration-300">
        
        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden relative flex flex-col">
          {renderScreenContent()}
        </div>

        {/* Bottom Nav Bar (Material 3 specs) */}
        {isTabScreen && (
          <MD3BottomNavBar
            items={navItems}
            activeId={currentScreen}
            onChange={(id) => setScreen(id as any)}
          />
        )}
      </div>

      {/* SMART RECOVERY BOTTOM SHEET OVERLAY */}
      <AnimatePresence>
        {isSmartRecoverySheetOpen && smartRecoveryResult && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end justify-center z-50">
            {/* Click outside to dismiss */}
            <div className="absolute inset-0" onClick={() => setIsSmartRecoverySheetOpen(false)}></div>
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] rounded-t-[32px] w-full max-h-[85%] flex flex-col shadow-2xl border-t border-zinc-200/20 dark:border-zinc-800/20 relative z-10 select-none pb-8"
            >
              {/* Drawer Pull Tab */}
              <div className="w-full flex justify-center py-3">
                <div className="w-10 h-1.5 bg-zinc-300 dark:bg-zinc-700 rounded-full"></div>
              </div>

              {/* Bottom Sheet Header */}
              <div className="px-6 pb-4 pt-1 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-amber-500/15 text-amber-500 rounded-2xl animate-pulse border border-amber-500/10">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500 font-mono">Pilot Auto-recovery</span>
                    <h4 className="text-sm font-extrabold tracking-tight">Smart Recovery Engaged</h4>
                  </div>
                </div>
                <button 
                  onClick={() => setIsSmartRecoverySheetOpen(false)}
                  className="p-1 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 transition-colors"
                >
                  Close
                </button>
              </div>

              {/* Bottom Sheet Content */}
              <div className="flex-1 overflow-y-auto px-6 space-y-5 scrollbar-none pb-4 text-xs">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-100 dark:bg-zinc-900/40 border border-zinc-200/60 dark:border-zinc-800/20">
                  <span className="font-bold text-app-muted font-mono text-[10px] uppercase tracking-wider">Flight Path Status</span>
                  {smartRecoveryResult.onTrack ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-500 border border-emerald-500/20 text-[10px] font-bold uppercase tracking-wider">
                      <Check className="w-3.5 h-3.5" /> Back on Track
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-500 border border-amber-500/20 text-[10px] font-bold uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5 animate-pulse" /> Planning Deficit
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800/30 text-center">
                    <p className="text-[9px] font-bold text-app-muted uppercase">Required</p>
                    <p className="text-sm font-black text-app-primary">{smartRecoveryResult.requiredHours}h</p>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800/30 text-center">
                    <p className="text-[9px] font-bold text-app-muted uppercase">Available</p>
                    <p className="text-sm font-black text-app-primary">{smartRecoveryResult.availableHours}h</p>
                  </div>
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-center">
                    <p className="text-[9px] font-bold text-red-600 dark:text-red-400 uppercase">Shortfall</p>
                    <p className="text-sm font-black text-red-700 dark:text-red-400">{smartRecoveryResult.shortfall}h</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-app-muted uppercase tracking-widest font-mono">Cognitive Rationale</span>
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/[0.01] border border-amber-200/80 dark:border-amber-500/10 text-app-secondary leading-relaxed font-medium">
                    &ldquo;{smartRecoveryResult.explanation}&rdquo;
                  </div>
                </div>

                {smartRecoveryResult.recommendations.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-app-muted uppercase tracking-widest font-mono">Recommendations</span>
                    <ul className="space-y-1.5">
                      {smartRecoveryResult.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-[11px] text-app-muted pl-3 border-l-2 border-amber-400/60 leading-relaxed">
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-app-muted uppercase tracking-widest font-mono">Proposed Session Moves</span>
                  
                  {smartRecoveryResult.sessionMoves.length === 0 ? (
                    <div className="p-4 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 text-app-muted text-[11px] font-mono">
                      No automatic session moves available. Review recommendations above.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {smartRecoveryResult.sessionMoves.map((t, idx) => (
                        <div key={idx} className="p-3 bg-zinc-50 dark:bg-zinc-900/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800/20 flex items-start gap-3 justify-between">
                          <div className="space-y-0.5 flex-1 min-w-0">
                            <h5 className="font-bold text-app-primary truncate">{t.title}</h5>
                            <div className="flex items-center gap-1.5 text-[10px] font-mono text-app-muted">
                              <span className="line-through">{t.oldValue}</span>
                              <span>→</span>
                              <span className="text-[var(--md-primary)] font-bold">{t.newValue}</span>
                            </div>
                          </div>
                          <span className="text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md font-mono shrink-0 mt-0.5 border bg-blue-500/10 text-blue-600 dark:text-blue-500 border-blue-500/10">
                            shifted
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 pt-3.5 border-t border-zinc-200/60 dark:border-zinc-800/20 space-y-2">
                {smartRecoveryResult.canRecover && (
                  <MD3Button 
                    variant="filled"
                    onClick={confirmRecovery}
                    className="w-full py-3.5 rounded-2xl text-xs uppercase font-extrabold tracking-wider"
                  >
                    Apply Recovery Plan
                  </MD3Button>
                )}
                <MD3Button 
                  variant="tonal"
                  onClick={() => setIsSmartRecoverySheetOpen(false)}
                  className="w-full py-3.5 rounded-2xl text-xs uppercase font-extrabold tracking-wider"
                >
                  {smartRecoveryResult.canRecover ? 'Dismiss — Keep Current Plan' : 'Got it, Pilot!'}
                </MD3Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* END OF DAY CHECK-IN */}
      <AnimatePresence>
        {isCheckInOpen && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-end justify-center z-50">
            <div className="absolute inset-0" onClick={() => setIsCheckInOpen(false)} />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-[var(--md-surface-container-high)] text-[var(--text-primary)] rounded-t-[32px] w-full p-6 pb-10 relative z-10 space-y-4 border-t border-[var(--card-border)]"
            >
              <h4 className="text-sm font-black text-app-primary">End-of-Day Check-in 🌙</h4>
              <p className="text-xs text-app-secondary leading-relaxed">
                Did you complete today&apos;s session{todaysSessions.length !== 1 ? 's' : ''}?
                ({todaysSessions.filter(s => s.status === 'Scheduled').length} remaining,{' '}
                {todaysSessions.reduce((s, x) => s + x.plannedHours, 0).toFixed(1)}h planned)
              </p>
              <div className="space-y-2">
                {(['yes', 'partial', 'no'] as const).map((opt) => (
                  <button
                    key={opt}
                    onClick={() => submitEndOfDayCheckIn(opt)}
                    className="w-full py-3 rounded-2xl border border-[var(--card-border)] bg-app-card text-sm font-bold text-app-primary hover:bg-app-card-muted cursor-pointer capitalize"
                  >
                    {opt === 'yes' ? '○ Yes — completed today' : opt === 'partial' ? '○ Partially' : '○ No — skipped today'}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <DashboardShell />
    </AppStateProvider>
  );
}
