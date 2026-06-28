/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task } from '../models/types';
import { FirebaseService } from '../services/firebase_service';

/**
 * TaskRepository handles fetching, saving, deleting and caching tasks.
 * Following Clean Architecture, screens and view controllers interact with this Repository,
 * isolating them from specific database/Firestore SDK implementations.
 */
export class TaskRepository {
  private static instance: TaskRepository;
  private firebaseService: FirebaseService;

  private constructor() {
    this.firebaseService = FirebaseService.getInstance();
  }

  public static getInstance(): TaskRepository {
    if (!this.instance) {
      this.instance = new TaskRepository();
    }
    return this.instance;
  }

  public async getTasks(userId: string): Promise<Task[]> {
    try {
      return await this.firebaseService.fetchTasks(userId);
    } catch (error) {
      console.error('Failed to load tasks from repository:', error);
      return [];
    }
  }

  public async saveTask(task: Task): Promise<boolean> {
    try {
      await this.firebaseService.saveTask(task);
      return true;
    } catch (error) {
      console.error('Failed to save task in repository:', error);
      return false;
    }
  }

  public async deleteTask(taskId: string): Promise<boolean> {
    try {
      await this.firebaseService.deleteTask(taskId);
      return true;
    } catch (error) {
      console.error('Failed to delete task in repository:', error);
      return false;
    }
  }
}
