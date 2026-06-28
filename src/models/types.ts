/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoUrl?: string;
  isOnboarded: boolean;
  dailyWorkHours: number;
  preferredWorkPeriod: 'Morning' | 'Afternoon' | 'Evening';
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string;
  /** Total estimated effort in hours */
  durationHours: number;
  /** Hours logged as completed toward this task */
  completedHours: number;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed' | 'Overdue';
  isAiScheduled: boolean;
  scheduledTime?: string;
  tags: string[];
  createdAt: string;
  userId?: string;
}

export interface WorkSession {
  id: string;
  taskId: string;
  taskTitle: string;
  userId?: string;
  /** Calendar day YYYY-MM-DD */
  date: string;
  scheduledTime: string;
  plannedHours: number;
  completedHours: number;
  status: 'Scheduled' | 'Completed' | 'Partial';
  priority: 'High' | 'Medium' | 'Low';
  sessionIndex: number;
}

export interface RecoveryProposal {
  explanation: string;
  requiredHours: number;
  availableHours: number;
  shortfall: number;
  recommendations: string[];
  sessionMoves: Array<{ title: string; oldValue: string; newValue: string; type: 'shifted' }>;
  canRecover: boolean;
  onTrack: boolean;
  timestamp: string;
}

export interface AIInsight {
  id: string;
  type: 'Warning' | 'Recommendation' | 'Success' | 'Tip';
  title: string;
  message: string;
  timestamp: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  type: 'Task' | 'System' | 'AI' | 'Auth';
}

export type RiskLevel = 'Safe' | 'Tight' | 'High Risk';

export interface AINotification {
  id: string;
  emoji: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'warning' | 'success' | 'alert' | 'info';
}

export interface DailyBrief {
  greeting: string;
  sessionLines: string[];
  totalHours: number;
  taskCount: number;
  deadlinesTomorrow: number;
  statusLine: string;
  recommendation: string;
  generatedAt: string;
}

export interface WeeklySummary {
  tasksCompleted: number;
  hoursWorked: number;
  completionRate: number;
  productivityTrend: string;
  headline: string;
}

export function getRemainingHours(task: Task): number {
  return Math.max(0, task.durationHours - (task.completedHours ?? 0));
}

export function normalizeTask(task: Task): Task {
  return {
    ...task,
    completedHours: task.completedHours ?? 0,
    tags: task.tags ?? [],
    isAiScheduled: task.isAiScheduled ?? false,
  };
}
