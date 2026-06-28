/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task } from '../models/types';

/**
 * GeminiService prepares the integration of Google's Gemini models.
 * Routes all requests through our secure Express API endpoints, protecting the API key.
 */
export class GeminiService {
  private static instance: GeminiService;

  private constructor() {}

  public static getInstance(): GeminiService {
    if (!this.instance) {
      this.instance = new GeminiService();
    }
    return this.instance;
  }

  /**
   * AI Scheduling Assistant - Drafts schedules and priority recommendations.
   */
  public async generateSmartSchedule(
    userContext: { dailyHours: number; period: string },
    tasks: any[]
  ): Promise<string> {
    try {
      const response = await fetch('/api/gemini/adaptive-reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: {
            dailyWorkHours: userContext.dailyHours,
            preferredWorkPeriod: userContext.period
          },
          tasks
        })
      });
      if (!response.ok) throw new Error('HTTP error ' + response.status);
      const data = await response.json();
      return data.explanation || 'Schedule optimized.';
    } catch (error: any) {
      console.warn('Gemini Service warning:', error.message);
      return `Fallback Scheduling Recommendation: Priority should be assigned based on Earliest Deadline First (EDF) rules.`;
    }
  }

  /**
   * Generates AI productivity Insights based on current tasks & completion rates.
   */
  public async generateProductivityInsights(tasks: any[]): Promise<string[]> {
    try {
      const response = await fetch('/api/gemini/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks })
      });
      if (!response.ok) throw new Error('HTTP error ' + response.status);
      const data = await response.json();
      return data.insights || [];
    } catch (error: any) {
      console.error('Error generating productivity insights:', error);
      return [
        'Complete high-priority tasks in the morning to maximize focus energy.',
        'Consider splitting multi-hour projects into 45-minute sprint intervals.',
        'Schedule a 15-minute buffer block before your upcoming 6:00 PM deadline.'
      ];
    }
  }

  /**
   * Extracts task attributes from user speech text.
   */
  public async extractTaskFromSpeech(text: string, currentDateTime: string): Promise<{
    title: string | null;
    deadline: string | null;
    durationHours: number | null;
    priority: 'High' | 'Medium' | 'Low' | null;
  }> {
    try {
      const response = await fetch('/api/gemini/extract-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, currentDateTime })
      });
      if (!response.ok) throw new Error('HTTP error ' + response.status);
      const data = await response.json();
      
      let priorityVal: 'High' | 'Medium' | 'Low' | null = null;
      if (data.priority === 'High' || data.priority === 'Medium' || data.priority === 'Low') {
        priorityVal = data.priority;
      }

      return {
        title: data.title || null,
        deadline: data.deadline || null,
        durationHours: typeof data.durationHours === 'number' ? data.durationHours : null,
        priority: priorityVal
      };
    } catch (e) {
      console.error('Error parsing speech with Gemini API proxy:', e);
    }

    return {
      title: null,
      deadline: null,
      durationHours: null,
      priority: null
    };
  }
}
