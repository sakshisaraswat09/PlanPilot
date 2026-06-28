/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task } from '../models/types';
import { FirebaseService } from './firebase_service';

/**
 * CalendarService manages the integration with Google Calendar API.
 * It connects to Google Calendar via OAuth and exports scheduled focus blocks as events.
 */
export class CalendarService {
  private static instance: CalendarService;

  private constructor() {}

  public static getInstance(): CalendarService {
    if (!this.instance) {
      this.instance = new CalendarService();
    }
    return this.instance;
  }

  /**
   * Checks whether the user has authorized Google Calendar integration
   */
  public isConnected(): boolean {
    return localStorage.getItem('google_calendar_access_token') !== null;
  }

  /**
   * Connects/authorizes Google Calendar via Google Auth scopes.
   */
  public async connectGoogleCalendar(): Promise<boolean> {
    if (this.isConnected()) {
      return true;
    }
    try {
      const firebaseSvc = FirebaseService.getInstance();
      await firebaseSvc.authorizeGoogleCalendar();
      return this.isConnected();
    } catch (e) {
      console.error('Failed to authorize Google Calendar:', e);
      throw e;
    }
  }

  /**
   * Disconnects Google Calendar Integration
   */
  public async disconnectGoogleCalendar(): Promise<void> {
    localStorage.removeItem('google_calendar_access_token');
  }

  /**
   * Synchronizes work sessions as events on Google Calendar.
   */
  public async syncSessionsToCalendar(sessions: import('../models/types').WorkSession[]): Promise<{ syncedCount: number; error?: string }> {
    const token = localStorage.getItem('google_calendar_access_token');
    if (!token) {
      return { syncedCount: 0, error: 'Google Calendar is not authorized or connected.' };
    }

    try {
      const scheduled = sessions.filter((s) => s.status !== 'Completed');
      if (scheduled.length === 0) {
        return { syncedCount: 0 };
      }

      let syncedCount = 0;
      for (const session of scheduled) {
        const start = new Date(session.scheduledTime);
        const end = new Date(start.getTime() + session.plannedHours * 3600 * 1000);

        const event = {
          summary: `[PlanPilot] ${session.taskTitle}`,
          description: `Work session ${session.sessionIndex}: ${session.plannedHours}h planned`,
          start: { dateTime: start.toISOString() },
          end: { dateTime: end.toISOString() },
          reminders: { useDefault: true },
        };

        const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(event),
        });

        if (response.ok) {
          syncedCount++;
        } else if (response.status === 401) {
          this.disconnectGoogleCalendar();
          return { syncedCount, error: 'Authorization expired. Please reconnect Google Calendar.' };
        }
      }

      return { syncedCount };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Calendar sync failed';
      return { syncedCount: 0, error: message };
    }
  }

  /** @deprecated Use syncSessionsToCalendar */
  public async syncTasksToCalendar(tasks: Task[]): Promise<{ syncedCount: number; error?: string }> {
    const token = localStorage.getItem('google_calendar_access_token');
    if (!token) {
      return { syncedCount: 0, error: 'Google Calendar is not authorized or connected.' };
    }

    try {
      // Export scheduled pending/in-progress tasks to calendar
      const scheduledTasks = tasks.filter(t => t.scheduledTime && t.isAiScheduled && t.status !== 'Completed');
      if (scheduledTasks.length === 0) {
        return { syncedCount: 0 };
      }

      let syncedCount = 0;
      for (const task of scheduledTasks) {
        const start = new Date(task.scheduledTime!);
        const end = new Date(start.getTime() + task.durationHours * 3600 * 1000);

        const event = {
          summary: `[PlanPilot] ${task.title}`,
          description: task.description || 'Calibrated focus block scheduled by PlanPilot AI.',
          start: {
            dateTime: start.toISOString(),
          },
          end: {
            dateTime: end.toISOString(),
          },
          reminders: {
            useDefault: true
          }
        };

        const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(event),
        });

        if (response.ok) {
          syncedCount++;
        } else {
          const errData = await response.json().catch(() => ({}));
          console.error('Failed to export task event to Google Calendar:', errData);
          // If token has expired, remove it so the user can re-authenticate
          if (response.status === 401) {
            this.disconnectGoogleCalendar();
            return { syncedCount, error: 'Authorization expired. Please reconnect Google Calendar.' };
          }
        }
      }

      return { syncedCount };
    } catch (err: any) {
      console.error('Error in syncTasksToCalendar:', err);
      return { syncedCount: 0, error: err.message };
    }
  }
}
