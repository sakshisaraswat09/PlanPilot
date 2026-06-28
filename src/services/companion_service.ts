/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  UserProfile,
  Task,
  WorkSession,
  AINotification,
  DailyBrief,
  WeeklySummary,
  getRemainingHours,
} from '../models/types';
import { getDaysUntilDeadline } from '../utils/plan_helpers';

/**
 * AI companion features: daily brief, proactive notifications, plan explanations.
 */
export class CompanionService {
  private static instance: CompanionService;

  private constructor() {}

  public static getInstance(): CompanionService {
    if (!this.instance) this.instance = new CompanionService();
    return this.instance;
  }

  public async generateDailyBrief(
    user: UserProfile,
    tasks: Task[],
    todaySessions: WorkSession[],
    riskOnTrack: boolean
  ): Promise<DailyBrief> {
    const firstName = user.name.split(' ')[0] || user.name;
    const hour = new Date().getHours();
    
    let greetingWord = "Good Evening";
    let timeOfDay = "evening";
    if (hour >= 5 && hour < 12) {
      greetingWord = "Good Morning";
      timeOfDay = "morning";
    } else if (hour >= 12 && hour < 17) {
      greetingWord = "Good Afternoon";
      timeOfDay = "afternoon";
    } else if (hour >= 17 && hour < 22) {
      greetingWord = "Good Evening";
      timeOfDay = "evening";
    } else {
      greetingWord = "Good Night";
      timeOfDay = "night";
    }

    const greeting = `${greetingWord} ${firstName}! 👋`;

    const sessionLines = todaySessions.map((s) => `${s.plannedHours}h ${s.taskTitle}`);
    const totalHours = todaySessions.reduce((sum, s) => sum + s.plannedHours, 0);
    const activeTasks = tasks.filter((t) => t.status !== 'Completed');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const deadlinesTomorrow = activeTasks.filter((t) => {
      const d = new Date(t.deadline);
      return d.getDate() === tomorrow.getDate() && d.getMonth() === tomorrow.getMonth() && d.getFullYear() === tomorrow.getFullYear();
    }).length;

    const highestRisk =
      activeTasks
          .filter((t) => getRemainingHours(t) > 0)
          .sort((a, b) => getDaysUntilDeadline(a.deadline) - getDaysUntilDeadline(b.deadline))[0] ?? null;

    try {
      const response = await fetch('/api/gemini/daily-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user,
          sessions: todaySessions.map((s) => ({ title: s.taskTitle, hours: s.plannedHours })),
          taskCount: activeTasks.length,
          totalHours,
          deadlinesTomorrow,
          onTrack: riskOnTrack,
          highestRiskTask: highestRisk?.title,
          timeOfDay,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        return {
          greeting: data.greeting || greeting,
          sessionLines: data.sessionLines?.length ? data.sessionLines : sessionLines,
          totalHours,
          taskCount: activeTasks.length,
          deadlinesTomorrow,
          statusLine: data.statusLine || (riskOnTrack ? "You're on track." : 'Your schedule needs attention.'),
          recommendation: data.recommendation || this.offlineRecommendation(highestRisk?.title),
          generatedAt: new Date().toISOString(),
        };
      }
    } catch (_) {}

    return {
      greeting,
      sessionLines,
      totalHours,
      taskCount: activeTasks.length,
      deadlinesTomorrow,
      statusLine: riskOnTrack ? "You're on track." : 'Some deadlines are at risk — review Smart Recovery.',
      recommendation: this.offlineRecommendation(highestRisk?.title),
      generatedAt: new Date().toISOString(),
    };
  }

  public async generateNotifications(
    user: UserProfile,
    tasks: Task[],
    todaySessions: WorkSession[],
    risk: { inJeopardyCount: number; shortfall: number; needsSmartRecovery: boolean }
  ): Promise<AINotification[]> {
    const activeTasks = tasks.filter((t) => t.status !== 'Completed' && getRemainingHours(t) > 0);
    const incompleteToday = todaySessions.filter((s) => s.status === 'Scheduled');

    try {
      const response = await fetch('/api/gemini/ai-notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user,
          tasks: activeTasks.slice(0, 5).map((t) => ({
            title: t.title,
            remaining: getRemainingHours(t),
            deadline: t.deadline,
            priority: t.priority,
            daysLeft: getDaysUntilDeadline(t.deadline),
          })),
          todaySessions: todaySessions.map((s) => ({
            title: s.taskTitle,
            hours: s.plannedHours,
            status: s.status,
          })),
          risk,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.notifications) && data.notifications.length) {
          return data.notifications.map((n: { emoji?: string; title: string; message: string; type?: string }, i: number) => ({
            id: `notif_${Date.now()}_${i}`,
            emoji: n.emoji || '💡',
            title: n.title,
            message: n.message,
            timestamp: new Date().toISOString(),
            read: false,
            type: (n.type as AINotification['type']) || 'info',
          }));
        }
      }
    } catch (_) {}

    return this.offlineNotifications(activeTasks, incompleteToday, risk, user);
  }

  public async explainPlan(
    user: UserProfile,
    tasks: Task[],
    sessions: WorkSession[]
  ): Promise<string> {
    try {
      const response = await fetch('/api/gemini/why-this-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user,
          tasks: tasks.filter((t) => t.status !== 'Completed').slice(0, 6).map((t) => ({
            title: t.title,
            priority: t.priority,
            remaining: getRemainingHours(t),
            deadline: t.deadline,
          })),
          sessions: sessions.slice(0, 10).map((s) => ({
            title: s.taskTitle,
            date: s.date,
            hours: s.plannedHours,
            priority: s.priority,
          })),
        }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.explanation) return data.explanation;
      }
    } catch (_) {}

    const first = sessions[0];
    if (first) {
      return `I scheduled "${first.taskTitle}" first because it aligns with your ${user.preferredWorkPeriod} focus window and current priority order. Sessions are split to respect your ${user.dailyWorkHours}h daily capacity.`;
    }
    return 'Your plan prioritizes tasks by deadline urgency, importance, and remaining effort — split across days within your daily work limit.';
  }

  public async generateWeeklySummary(tasks: Task[], sessions: WorkSession[]): Promise<WeeklySummary> {
    const weekAgo = Date.now() - 7 * 86400000;
    const completedTasks = tasks.filter((t) => t.status === 'Completed');
    const hoursWorked = sessions
      .filter((s) => s.status === 'Completed' || s.status === 'Partial')
      .reduce((sum, s) => sum + (s.completedHours || s.plannedHours), 0);
    const plannedHours = sessions.reduce((sum, s) => sum + s.plannedHours, 0);
    const completionRate = plannedHours > 0 ? Math.round((hoursWorked / plannedHours) * 100) : 0;

    try {
      const response = await fetch('/api/gemini/weekly-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasksCompleted: completedTasks.length,
          hoursWorked: Math.round(hoursWorked),
          completionRate,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        return {
          tasksCompleted: completedTasks.length,
          hoursWorked: Math.round(hoursWorked),
          completionRate,
          productivityTrend: data.productivityTrend || `You completed ${completionRate}% of planned work.`,
          headline: data.headline || 'Solid week of progress.',
        };
      }
    } catch (_) {}

    return {
      tasksCompleted: completedTasks.length,
      hoursWorked: Math.round(hoursWorked),
      completionRate,
      productivityTrend: `You completed ${completionRate}% of your planned work this week.`,
      headline: completionRate >= 80 ? "You're ahead of the curve." : 'Room to tighten focus next week.',
    };
  }

  public pushBrowserNotification(notification: AINotification): void {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    try {
      new Notification(`${notification.emoji} ${notification.title}`, {
        body: notification.message,
        icon: '/favicon.ico',
      });
    } catch (_) {}
  }

  public async requestNotificationPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }

  private offlineRecommendation(highestRiskTask?: string): string {
    if (highestRiskTask) {
      return `I recommend starting with ${highestRiskTask} because it's your highest-risk task right now.`;
    }
    return 'Start with your highest-priority session to protect upcoming deadlines.';
  }

  private offlineNotifications(
    activeTasks: Task[],
    incompleteToday: WorkSession[],
    risk: { needsSmartRecovery: boolean; shortfall: number },
    user: UserProfile
  ): AINotification[] {
    const notifications: AINotification[] = [];
    const ts = new Date().toISOString();

    if (risk.needsSmartRecovery && activeTasks[0]) {
      notifications.push({
        id: `notif_${Date.now()}_risk`,
        emoji: '⚠️',
        title: 'Deadline risk detected',
        message: `You're likely to miss "${activeTasks[0].title}". I found a recovery plan — review Smart Recovery.`,
        timestamp: ts,
        read: false,
        type: 'warning',
      });
    }

    const todayHours = incompleteToday.reduce((s, x) => s + x.plannedHours, 0);
    if (todayHours > 0 && todayHours <= user.dailyWorkHours * 0.6) {
      notifications.push({
        id: `notif_${Date.now()}_ahead`,
        emoji: '🎯',
        title: "You're ahead of schedule",
        message: `You can finish today's work in one focused session (${todayHours.toFixed(1)}h planned).`,
        timestamp: ts,
        read: false,
        type: 'success',
      });
    }

    if (incompleteToday.length > 0 && new Date().getHours() >= 18) {
      notifications.push({
        id: `notif_${Date.now()}_eod`,
        emoji: '🌙',
        title: 'End-of-day check-in',
        message: `Did you complete today's ${incompleteToday.length} planned session(s)? Tap to log progress.`,
        timestamp: ts,
        read: false,
        type: 'info',
      });
    }

    return notifications.slice(0, 3);
  }
}
