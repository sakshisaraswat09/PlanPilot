/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup,
  reauthenticateWithPopup,
  GoogleAuthProvider, 
  signOut as firebaseSignOut, 
  Auth,
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  deleteDoc,
  Firestore
} from 'firebase/firestore';

import { UserProfile, Task, AIInsight, ActivityLog, WorkSession } from '../models/types';
import { STORAGE_KEYS } from '../core/config';
import firebaseConfig from '../../firebase-applet-config.json';

type FirebaseAppletConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
};

const config = firebaseConfig as FirebaseAppletConfig;

// Initialize Firebase client
const app = initializeApp(config);
export const auth: Auth = getAuth(app);
export const db: Firestore = config.firestoreDatabaseId
  ? getFirestore(app, config.firestoreDatabaseId)
  : getFirestore(app);

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * FirebaseService handles Firebase Authentication and Cloud Firestore operations.
 */
export class FirebaseService {
  private static instance: FirebaseService;

  private constructor() {}

  public static getInstance(): FirebaseService {
    if (!this.instance) {
      this.instance = new FirebaseService();
    }
    return this.instance;
  }

  // --- AUTHENTICATION ---

  /**
   * Real Google Sign-In with Firebase Auth (identity only).
   * Calendar scopes are requested separately via authorizeGoogleCalendar().
   */
  public async signInWithGoogle(): Promise<UserProfile> {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const result = await signInWithPopup(auth, provider);
    return this.buildProfileFromAuthUser(result.user);
  }

  /**
   * Requests Google Calendar OAuth scopes after the user is already signed in.
   */
  public async authorizeGoogleCalendar(): Promise<boolean> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Sign in with Google before connecting Calendar.');
    }

    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/calendar.events');
    provider.addScope('https://www.googleapis.com/auth/calendar');
    provider.setCustomParameters({ prompt: 'consent' });

    const result = await reauthenticateWithPopup(currentUser, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google did not return a Calendar access token. Enable the Calendar API in Google Cloud Console.');
    }

    localStorage.setItem('google_calendar_access_token', credential.accessToken);
    return true;
  }

  private async buildProfileFromAuthUser(user: NonNullable<typeof auth.currentUser>): Promise<UserProfile> {
    const existingProfile = await this.getUserProfile(user.uid).catch(() => null);

    if (existingProfile) {
      const updated: UserProfile = {
        ...existingProfile,
        name: user.displayName || existingProfile.name,
        email: user.email || existingProfile.email,
        photoUrl: user.photoURL || existingProfile.photoUrl,
      };
      await this.persistUserProfile(updated);
      return updated;
    }

    const newProfile: UserProfile = {
      uid: user.uid,
      name: user.displayName || 'Google User',
      email: user.email || '',
      photoUrl: user.photoURL || undefined,
      isOnboarded: false,
      dailyWorkHours: 6,
      preferredWorkPeriod: 'Afternoon',
      createdAt: new Date().toISOString(),
    };
    await this.persistUserProfile(newProfile);
    return newProfile;
  }

  private async persistUserProfile(profile: UserProfile): Promise<void> {
    try {
      await this.saveUserProfile(profile);
    } catch (error) {
      console.error('Firestore profile save failed; continuing with cached profile:', error);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(profile));
    }
  }

  /**
   * Signs out current user
   */
  public async signOut(): Promise<void> {
    await firebaseSignOut(auth);
    localStorage.removeItem('google_calendar_access_token');
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.TASKS);
  }

  // --- FIRESTORE USER PROFILE ---

  public async saveUserProfile(profile: UserProfile): Promise<void> {
    try {
      await setDoc(doc(db, 'users', profile.uid), profile);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(profile));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${profile.uid}`);
    }
  }

  public async getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data() as UserProfile;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  }

  // --- FIRESTORE TASKS ---

  public async fetchTasks(uid?: string): Promise<Task[]> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) return [];
    try {
      const q = query(collection(db, 'tasks'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => doc.data() as Task);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    }
  }

  public async saveTask(task: Task, uid?: string): Promise<void> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) throw new Error('Cannot save task: User is not authenticated');
    const taskWithUser = { ...task, userId };
    try {
      await setDoc(doc(db, 'tasks', task.id), taskWithUser);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `tasks/${task.id}`);
    }
  }

  public async deleteTask(taskId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
    }
  }

  // --- FIRESTORE WORK SESSIONS ---

  public async fetchSessions(uid?: string): Promise<WorkSession[]> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) return [];
    try {
      const q = query(collection(db, 'sessions'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      const sessions = querySnapshot.docs.map((d) => d.data() as WorkSession);
      return sessions.sort(
        (a, b) => new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'sessions');
    }
  }

  public async replaceSessions(sessions: WorkSession[], uid?: string): Promise<void> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) throw new Error('Cannot save sessions: User is not authenticated');

    try {
      const existing = await this.fetchSessions(userId);
      await Promise.all(existing.map((s) => deleteDoc(doc(db, 'sessions', s.id)).catch(err => {
        handleFirestoreError(err, OperationType.DELETE, `sessions/${s.id}`);
      })));

      await Promise.all(
        sessions.map((session) =>
          setDoc(doc(db, 'sessions', session.id), { ...session, userId }).catch(err => {
            handleFirestoreError(err, OperationType.WRITE, `sessions/${session.id}`);
          })
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sessions');
    }
  }

  public async saveSession(session: WorkSession, uid?: string): Promise<void> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) throw new Error('Cannot save session: User is not authenticated');
    try {
      await setDoc(doc(db, 'sessions', session.id), { ...session, userId });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sessions/${session.id}`);
    }
  }

  // --- FIRESTORE PLAN LOGS ---

  public async savePlanLog(log: ActivityLog, uid?: string): Promise<void> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) return; // fail safe for system logs during startup/logout
    try {
      await setDoc(doc(db, 'planLogs', log.id), { ...log, userId });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `planLogs/${log.id}`);
    }
  }

  public async fetchPlanLogs(uid?: string): Promise<ActivityLog[]> {
    const userId = uid || auth.currentUser?.uid;
    if (!userId) return [];
    try {
      const q = query(collection(db, 'planLogs'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      const fetched = querySnapshot.docs.map(doc => doc.data() as ActivityLog);
      return fetched.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'planLogs');
    }
  }
}
