/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Application constants and configurations.
export const APP_NAME = 'PlanPilot';
export const APP_VERSION = '1.0.0-beta.1';

// Firebase configuration structure (planpilot-963bb)
export const FIREBASE_CONFIG_TEMPLATE = {
  apiKey: "AIzaSyB7Wx-MxxpKoxD26FsRFcsSGaSSCrEZnig",
  authDomain: "planpilot-963bb.firebaseapp.com",
  projectId: "planpilot-963bb",
  storageBucket: "planpilot-963bb.firebasestorage.app",
  messagingSenderId: "770017778276",
  appId: "1:770017778276:web:0b17ad54171774b9b79d71",
  measurementId: "G-4HCL68Z4SF"
};

// Default setup values for local/fallback storage when credentials aren't configured yet.
export const DEFAULT_DAILY_WORK_HOURS = 6;
export const DEFAULT_WORK_PERIOD = 'Afternoon' as const;

// Key definitions for localStorage
export const STORAGE_KEYS = {
  THEME: 'planpilot_theme',
  USER: 'planpilot_user',
  TASKS: 'planpilot_tasks',
  INSIGHTS: 'planpilot_insights',
  LOGS: 'planpilot_logs',
  CHECKIN_DATE: 'planpilot_checkin_date',
  BRIEF_DATE: 'planpilot_brief_date',
  NOTIFICATIONS: 'planpilot_notifications',
};
