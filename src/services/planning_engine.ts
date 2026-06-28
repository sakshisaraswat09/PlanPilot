/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Task,
  UserProfile,
  WorkSession,
  RecoveryProposal,
  getRemainingHours,
  normalizeTask,
} from '../models/types';

export interface PlanResult {
  tasks: Task[];
  sessions: WorkSession[];
  explanation: string;
}

export interface RiskAssessment {
  inJeopardyCount: number;
  warnings: string[];
  needsSmartRecovery: boolean;
  requiredHours: number;
  availableHours: number;
  shortfall: number;
}

/**
 * PlanningEngine prioritizes tasks, splits remaining effort into daily work sessions,
 * detects planning deficits, and proposes Smart Recovery without compressing effort.
 */
export class PlanningEngine {
  private static instance: PlanningEngine;

  private constructor() {}

  public static getInstance(): PlanningEngine {
    if (!this.instance) {
      this.instance = new PlanningEngine();
    }
    return this.instance;
  }

  public prioritizeTasks(tasks: Task[]): Task[] {
    const now = new Date();

    return [...tasks].sort((a, b) => {
      if (a.status === 'Completed' && b.status !== 'Completed') return 1;
      if (a.status !== 'Completed' && b.status === 'Completed') return -1;
      if (a.status === 'Completed' && b.status === 'Completed') return 0;

      const deadlineA = new Date(a.deadline).getTime();
      const deadlineB = new Date(b.deadline).getTime();
      const isOverdueA = deadlineA < now.getTime();
      const isOverdueB = deadlineB < now.getTime();

      if (isOverdueA && !isOverdueB) return -1;
      if (!isOverdueA && isOverdueB) return 1;
      if (isOverdueA && isOverdueB) {
        const priorityWeight = { High: 3, Medium: 2, Low: 1 };
        const weightDiff = priorityWeight[b.priority] - priorityWeight[a.priority];
        if (weightDiff !== 0) return weightDiff;
        return deadlineA - deadlineB;
      }

      return this.calculatePriorityScore(b, now) - this.calculatePriorityScore(a, now);
    });
  }

  private calculatePriorityScore(task: Task, now: Date): number {
    const priorityWeight = { High: 3, Medium: 2, Low: 1 };
    const baseScore = priorityWeight[task.priority] * 100;
    const remaining = getRemainingHours(task);

    const deadlineTime = new Date(task.deadline).getTime();
    const hoursUntilDeadline = (deadlineTime - now.getTime()) / (1000 * 60 * 60);
    const urgencyScore = hoursUntilDeadline > 0
      ? Math.max(0, 500 - hoursUntilDeadline * 2)
      : 500;
    const effortScore = Math.min(100, remaining * 10);

    return baseScore + urgencyScore + effortScore;
  }

  /**
   * Splits each task's remaining effort into daily sessions capped by dailyWorkHours.
   */
  public generateWorkSessions(user: UserProfile, tasks: Task[], deferLowPriority = false): WorkSession[] {
    const normalized = tasks.map(normalizeTask);
    const activeTasks = this.prioritizeTasks(normalized).filter(
      (t) => t.status !== 'Completed' && getRemainingHours(t) > 0
    );

    if (activeTasks.length === 0) return [];

    const remainingByTask = new Map<string, number>();
    activeTasks.forEach((t) => remainingByTask.set(t.id, getRemainingHours(t)));

    const queue = deferLowPriority
      ? [
          ...activeTasks.filter((t) => t.priority === 'High'),
          ...activeTasks.filter((t) => t.priority === 'Medium'),
          ...activeTasks.filter((t) => t.priority === 'Low'),
        ]
      : activeTasks;

    const sessions: WorkSession[] = [];
    let cursor = this.getSchedulingStart(user);
    let safety = 0;

    while (remainingByTask.size > 0 && safety < 400) {
      safety++;
      const dayKey = this.getLocalDateString(cursor);
      let dayCapacity = user.dailyWorkHours;
      const dayStart = this.buildDayStart(cursor, user.preferredWorkPeriod);
      let hoursUsedToday = 0;

      for (const task of queue) {
        const rem = remainingByTask.get(task.id);
        if (!rem || rem <= 0) continue;
        if (dayCapacity <= 0) break;

        const chunk = Math.min(rem, dayCapacity);
        const scheduledTime = new Date(dayStart);
        scheduledTime.setMinutes(scheduledTime.getMinutes() + Math.round(hoursUsedToday * 60));

        const sessionIndex = sessions.filter((s) => s.taskId === task.id).length + 1;

        sessions.push({
          id: `session_${task.id}_${dayKey}_${sessionIndex}`,
          taskId: task.id,
          taskTitle: task.title,
          date: dayKey,
          scheduledTime: scheduledTime.toISOString(),
          plannedHours: Number(chunk.toFixed(1)),
          completedHours: 0,
          status: 'Scheduled',
          priority: task.priority,
          sessionIndex,
        });

        const nextRem = rem - chunk;
        if (nextRem <= 0.05) {
          remainingByTask.delete(task.id);
        } else {
          remainingByTask.set(task.id, Number(nextRem.toFixed(1)));
        }

        dayCapacity -= chunk;
        hoursUsedToday += chunk;
      }

      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() + 1);
      this.adjustTimeToPreferredPeriod(cursor, user.preferredWorkPeriod);
    }

    return sessions;
  }

  /** @deprecated Use generateWorkSessions — kept for callers during migration */
  public generateDeterministicSchedule(user: UserProfile, tasks: Task[]): Task[] {
    const sessions = this.generateWorkSessions(user, tasks);
    return this.applySessionsToTasks(tasks, sessions);
  }

  public applySessionsToTasks(tasks: Task[], sessions: WorkSession[]): Task[] {
    return tasks.map((task) => {
      if (task.status === 'Completed') return normalizeTask(task);
      const first = sessions.find((s) => s.taskId === task.id && s.status === 'Scheduled');
      return {
        ...normalizeTask(task),
        isAiScheduled: sessions.some((s) => s.taskId === task.id),
        scheduledTime: first?.scheduledTime,
        status: getRemainingHours(task) <= 0 ? 'Completed' : task.status === 'Overdue' ? 'Overdue' : task.status,
      };
    });
  }

  public detectRiskAssessment(tasks: Task[], user?: UserProfile): RiskAssessment {
    const dailyHours = user?.dailyWorkHours ?? this.getStoredDailyHours();
    const now = new Date();
    const activeTasks = tasks
      .map(normalizeTask)
      .filter((t) => t.status !== 'Completed' && getRemainingHours(t) > 0);

    let inJeopardyCount = 0;
    const warnings: string[] = [];
    let needsSmartRecovery = false;
    let requiredHours = 0;

    activeTasks.forEach((t) => {
      requiredHours += getRemainingHours(t);
    });

    const tasksByDeadline = [...activeTasks].sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );

    let cumulativeEffort = 0;
    let minAvailableHours = Infinity;

    tasksByDeadline.forEach((task) => {
      const deadlineDate = new Date(task.deadline);
      const timeLeftMs = deadlineDate.getTime() - now.getTime();
      const daysLeft = Math.max(0, timeLeftMs / (1000 * 60 * 60 * 24));
      const availableWorkHours = Math.max(0.5, Math.ceil(daysLeft)) * dailyHours;
      minAvailableHours = Math.min(minAvailableHours, availableWorkHours);

      cumulativeEffort += getRemainingHours(task);

      if (timeLeftMs < 0) {
        inJeopardyCount++;
        warnings.push(`Deadline passed for "${task.title}". Immediate action required.`);
        needsSmartRecovery = true;
      } else if (getRemainingHours(task) > availableWorkHours) {
        inJeopardyCount++;
        warnings.push(
          `"${task.title}" is at risk! Remaining effort (${getRemainingHours(task)}h) exceeds available hours before deadline (${availableWorkHours.toFixed(1)}h).`
        );
        needsSmartRecovery = true;
      } else if (cumulativeEffort > availableWorkHours) {
        inJeopardyCount++;
        warnings.push(
          `Planning deficit: Cumulative remaining effort (${cumulativeEffort.toFixed(1)}h) exceeds available hours (${availableWorkHours.toFixed(1)}h) before ${deadlineDate.toLocaleDateString()}.`
        );
        needsSmartRecovery = true;
      }
    });

    const availableHours = minAvailableHours === Infinity ? dailyHours * 7 : minAvailableHours;
    const shortfall = Math.max(0, requiredHours - availableHours);

    return {
      inJeopardyCount,
      warnings,
      needsSmartRecovery,
      requiredHours: Number(requiredHours.toFixed(1)),
      availableHours: Number(availableHours.toFixed(1)),
      shortfall: Number(shortfall.toFixed(1)),
    };
  }

  public buildRecoveryProposal(
    user: UserProfile,
    tasks: Task[],
    currentSessions: WorkSession[]
  ): RecoveryProposal {
    const risk = this.detectRiskAssessment(tasks, user);
    const recoveredSessions = this.generateWorkSessions(user, tasks, true);
    const sessionMoves = this.diffSessions(currentSessions, recoveredSessions);

    const recommendations: string[] = [];
    if (risk.shortfall > 0) {
      recommendations.push(`Extend a deadline by at least ${Math.ceil(risk.shortfall / user.dailyWorkHours)} day(s) to absorb the ${risk.shortfall}h shortfall.`);
      recommendations.push(`Increase your daily work limit above ${user.dailyWorkHours}h temporarily.`);
      recommendations.push('Reduce scope by breaking a large task into a smaller deliverable.');
    } else {
      recommendations.push('Confirm recovery to shift lower-priority sessions and protect high-priority deadlines.');
      recommendations.push(`Use your ${user.preferredWorkPeriod} focus window for the most urgent sessions.`);
    }

    const canRecover = risk.shortfall <= 0 && sessionMoves.length > 0;
    const explanation = risk.shortfall > 0
      ? `Your plan requires ${risk.requiredHours}h of work but only ${risk.availableHours}h are available before upcoming deadlines — a ${risk.shortfall}h shortfall. Estimated effort cannot be reduced; choose how to adjust your plan.`
      : sessionMoves.length > 0
        ? `PlanPilot can redistribute ${sessionMoves.length} work session(s) by moving lower-priority blocks to protect urgent deadlines. No effort will be compressed.`
        : 'Workload exceeds comfortable daily capacity. Review recommendations before adjusting your schedule.';

    return {
      explanation,
      requiredHours: risk.requiredHours,
      availableHours: risk.availableHours,
      shortfall: risk.shortfall,
      recommendations,
      sessionMoves,
      canRecover,
      onTrack: !risk.needsSmartRecovery,
      timestamp: new Date().toISOString(),
    };
  }

  public applyRecovery(user: UserProfile, tasks: Task[]): { tasks: Task[]; sessions: WorkSession[] } {
    const sessions = this.generateWorkSessions(user, tasks, true);
    const updatedTasks = this.applySessionsToTasks(tasks, sessions);
    return { tasks: updatedTasks, sessions };
  }

  public diffSessions(
    before: WorkSession[],
    after: WorkSession[]
  ): RecoveryProposal['sessionMoves'] {
    const moves: RecoveryProposal['sessionMoves'] = [];
    after.forEach((next) => {
      const prev = before.find(
        (s) => s.taskId === next.taskId && s.sessionIndex === next.sessionIndex
      );
      if (prev && prev.date !== next.date) {
        moves.push({
          title: next.taskTitle,
          oldValue: `${prev.date} (${prev.plannedHours}h)`,
          newValue: `${next.date} (${next.plannedHours}h)`,
          type: 'shifted',
        });
      }
    });
    return moves;
  }

  public async generateReplanExplanation(
    user: UserProfile,
    tasks: Task[],
    beforeSessions: WorkSession[],
    afterSessions: WorkSession[],
    trigger: string
  ): Promise<string> {
    const offline = this.buildOfflineReplanExplanation(beforeSessions, afterSessions, trigger);

    try {
      const response = await fetch('/api/gemini/replan-explanation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user,
          trigger,
          tasks: tasks.filter((t) => t.status !== 'Completed').map((t) => ({
            title: t.title,
            remainingHours: getRemainingHours(t),
            priority: t.priority,
          })),
          beforeSessions: beforeSessions.slice(0, 8).map((s) => ({
            taskTitle: s.taskTitle,
            date: s.date,
            plannedHours: s.plannedHours,
          })),
          afterSessions: afterSessions.slice(0, 8).map((s) => ({
            taskTitle: s.taskTitle,
            date: s.date,
            plannedHours: s.plannedHours,
          })),
        }),
      });
      if (!response.ok) throw new Error('HTTP error');
      const data = await response.json();
      if (data.explanation) return data.explanation;
    } catch (_) {
      // fall through
    }

    return offline;
  }

  private buildOfflineReplanExplanation(
    before: WorkSession[],
    after: WorkSession[],
    trigger: string
  ): string {
    const today = this.getLocalDateString(new Date());
    const todayAfter = after.filter((s) => s.date === today && s.status === 'Scheduled');
    const todayHours = todayAfter.reduce((sum, s) => sum + s.plannedHours, 0);

    const moves = this.diffSessions(before, after);
    if (moves.length > 0) {
      const first = moves[0];
      return `${trigger}: Moved "${first.title}" from ${first.oldValue} to ${first.newValue} because daily capacity was exceeded. Today: ${todayHours.toFixed(1)}h across ${todayAfter.length} session(s).`;
    }

    if (todayAfter.length > 0) {
      const names = todayAfter.map((s) => `${s.taskTitle} (${s.plannedHours}h)`).join(', ');
      return `${trigger}: Today's plan — ${names}. Total ${todayHours.toFixed(1)}h within your daily limit.`;
    }

    return `${trigger}: Schedule recalculated based on remaining effort and priorities.`;
  }

  public getTodaysSessions(sessions: WorkSession[]): WorkSession[] {
    const today = this.getLocalDateString(new Date());
    return sessions
      .filter((s) => s.date === today && s.status !== 'Completed')
      .sort((a, b) => new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime());
  }

  public async generateTodaysMission(
    user: UserProfile,
    tasks: Task[],
    sessions: WorkSession[]
  ): Promise<string> {
    const todaySessions = this.getTodaysSessions(sessions);
    if (todaySessions.length === 0) {
      const active = tasks.filter((t) => t.status !== 'Completed' && getRemainingHours(t) > 0);
      if (active.length === 0) {
        return 'Backlog secure! All missions completed. Enjoy your productivity victory! 🎉';
      }
      return `No sessions scheduled for today. Open Backlog or trigger replanning to generate today's work blocks.`;
    }

    const summary = todaySessions
      .map((s) => `${s.taskTitle} (${s.plannedHours}h)`)
      .join(', ');

    try {
      const response = await fetch('/api/gemini/todays-mission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user,
          tasks: todaySessions.map((s) => ({
            title: s.taskTitle,
            priority: s.priority,
            durationHours: s.plannedHours,
          })),
        }),
      });
      if (!response.ok) throw new Error('HTTP error');
      const data = await response.json();
      if (data.tagline) return data.tagline;
    } catch (_) {
      // fallback
    }

    return `Today's Mission: ${summary} during your ${user.preferredWorkPeriod} focus window.`;
  }

  private getSchedulingStart(user: UserProfile): Date {
    const start = new Date();
    this.adjustTimeToPreferredPeriod(start, user.preferredWorkPeriod);
    if (start.getTime() < Date.now()) {
      start.setTime(Date.now());
    }
    return start;
  }

  private buildDayStart(date: Date, period: UserProfile['preferredWorkPeriod']): Date {
    const d = new Date(date);
    d.setHours(this.getPeriodStartHour(period), 0, 0, 0);
    return d;
  }

  private getPeriodStartHour(period: UserProfile['preferredWorkPeriod']): number {
    switch (period) {
      case 'Morning':
        return 9;
      case 'Afternoon':
        return 13;
      case 'Evening':
        return 18;
    }
  }

  private adjustTimeToPreferredPeriod(date: Date, period: UserProfile['preferredWorkPeriod']): void {
    date.setHours(this.getPeriodStartHour(period), 0, 0, 0);
  }

  private getLocalDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private getStoredDailyHours(): number {
    try {
      const storedUser = localStorage.getItem('planpilot_user');
      if (storedUser) {
        const profile = JSON.parse(storedUser);
        if (profile && typeof profile.dailyWorkHours === 'number') {
          return profile.dailyWorkHours;
        }
      }
    } catch (_) {}
    return 6;
  }
}
