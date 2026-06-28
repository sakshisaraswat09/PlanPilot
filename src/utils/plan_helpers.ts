/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RiskLevel } from '../models/types';

export interface RiskSnapshot {
  inJeopardyCount: number;
  shortfall: number;
  requiredHours: number;
  availableHours: number;
}

export function getDaysUntilDeadline(deadline: string): number {
  const ms = new Date(deadline).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export function formatDeadlineCountdown(deadline: string): string {
  const days = getDaysUntilDeadline(deadline);
  if (days === 0) return 'Due today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export function getRiskLevel(risk: RiskSnapshot): RiskLevel {
  if (risk.inJeopardyCount > 0 || risk.shortfall > 0) return 'High Risk';
  if (risk.requiredHours > risk.availableHours * 0.8) return 'Tight';
  return 'Safe';
}

export function getRiskLevelStyle(level: RiskLevel): { bg: string; text: string; dot: string } {
  switch (level) {
    case 'Safe':
      return { bg: 'bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-500', dot: '🟢' };
    case 'Tight':
      return { bg: 'bg-amber-500/10', text: 'text-amber-700 dark:text-amber-500', dot: '🟡' };
    case 'High Risk':
      return { bg: 'bg-red-500/10', text: 'text-red-700 dark:text-red-500', dot: '🔴' };
  }
}

export function isEveningCheckInTime(): boolean {
  return new Date().getHours() >= 20;
}

export function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
