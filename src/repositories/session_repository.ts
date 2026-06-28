/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WorkSession } from '../models/types';
import { FirebaseService } from '../services/firebase_service';

export class SessionRepository {
  private static instance: SessionRepository;
  private firebaseService: FirebaseService;

  private constructor() {
    this.firebaseService = FirebaseService.getInstance();
  }

  public static getInstance(): SessionRepository {
    if (!this.instance) {
      this.instance = new SessionRepository();
    }
    return this.instance;
  }

  public async getSessions(userId: string): Promise<WorkSession[]> {
    try {
      return await this.firebaseService.fetchSessions(userId);
    } catch (error) {
      console.error('Failed to load sessions:', error);
      return [];
    }
  }

  public async saveSessions(sessions: WorkSession[], userId: string): Promise<void> {
    await this.firebaseService.replaceSessions(sessions, userId);
  }
}
