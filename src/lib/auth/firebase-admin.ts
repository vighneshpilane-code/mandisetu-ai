import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getServerEnv, isFirebaseAdminConfigured } from '@/lib/env';
import type { UserProfile } from '@/types';
import type { AuthProvider, VerifiedIdentity } from '@/lib/auth/provider';
import { AppError } from '@/lib/errors';

let adminApp: App | null = null;

// In-memory store used when Firestore is not configured in local/CI environments
const localProfileStore = new Map<string, UserProfile>();

function getAdminApp(): App | null {
  if (!isFirebaseAdminConfigured()) return null;
  if (adminApp) return adminApp;

  const existing = getApps()[0];
  if (existing) {
    adminApp = existing;
    return adminApp;
  }

  const env = getServerEnv();
  adminApp = initializeApp({
    credential: cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    }),
  });
  return adminApp;
}

export async function getFirestoreUserProfile(uid: string): Promise<UserProfile | null> {
  const app = getAdminApp();
  if (!app) {
    return localProfileStore.get(uid) ?? null;
  }

  const db = getFirestore(app);
  const snap = await db.collection('users').doc(uid).get();
  if (!snap.exists) return null;
  return snap.data() as UserProfile;
}

export async function upsertFirestoreUserProfile(profile: UserProfile): Promise<void> {
  localProfileStore.set(profile.uid, profile);
  const app = getAdminApp();
  if (!app) {
    return;
  }

  const db = getFirestore(app);
  await db.collection('users').doc(profile.uid).set(profile, { merge: true });
}

export function getKnownUserStats() {
  const users = Array.from(localProfileStore.values());
  return {
    totalRegisteredUsers: users.length,
    farmers: users.filter((u) => u.role === 'farmer').length,
    buyers: users.filter((u) => u.role === 'buyer').length,
    fpos: users.filter((u) => u.role === 'fpo').length,
    admins: users.filter((u) => u.role === 'admin').length,
    recentUsers: users.slice(0, 10).map((u) => ({
      uid: u.uid,
      name: u.name,
      role: u.role,
      state: u.state,
      district: u.district,
      createdAt: u.createdAt,
    })),
  };
}

export const firebaseAuthProvider: AuthProvider = {
  name: 'FirebaseGoogleAuthProvider',
  async verifyServerToken(token: string): Promise<VerifiedIdentity> {
    const app = getAdminApp();
    if (!app) {
      throw new AppError(
        'Firebase Admin is not configured on this server',
        503,
        'AUTH_UNAVAILABLE',
      );
    }

    const decoded = await getAuth(app).verifyIdToken(token);
    if (!decoded.email) {
      throw new AppError('Google account email is required.', 400, 'MISSING_EMAIL');
    }

    const existingProfile = await getFirestoreUserProfile(decoded.uid);
    return {
      uid: decoded.uid,
      email: decoded.email,
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      avatarUrl: typeof decoded.picture === 'string' ? decoded.picture : undefined,
      authMode: 'firebase',
      existingProfile,
    };
  },
};
