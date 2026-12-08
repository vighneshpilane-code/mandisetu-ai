import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getServerEnv, isFirebaseAdminConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import type { UserProfile } from '@/types';
import type { AuthProvider, VerifiedIdentity } from '@/lib/auth/provider';
import { JUDGE_TEST_OTP, JUDGE_TEST_PHONE, normalizeIndianPhone } from '@/lib/auth/otp-helpers';
import { AppError } from '@/lib/errors';

let adminApp: App | null = null;

// In-memory store used when Firestore is not configured in local/CI demo environments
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
  const app = getAdminApp();
  if (!app) {
    localProfileStore.set(profile.uid, profile);
    return;
  }

  const db = getFirestore(app);
  await db.collection('users').doc(profile.uid).set(profile, { merge: true });
}

export const firebaseAuthProvider: AuthProvider = {
  name: 'FirebasePhoneAuthProvider',
  async verifyServerToken(token: string, phoneHint?: string): Promise<VerifiedIdentity> {
    const app = getAdminApp();
    if (!app) {
      throw new AppError(
        'Firebase Admin is not configured on this server',
        503,
        'AUTH_UNAVAILABLE',
      );
    }

    const decoded = await getAuth(app).verifyIdToken(token);
    const phone = decoded.phone_number || phoneHint || '';
    const existingProfile = await getFirestoreUserProfile(decoded.uid);

    return {
      uid: decoded.uid,
      phone,
      authMode: 'firebase',
      existingProfile,
    };
  },
};

export const demoOtpAuthProvider: AuthProvider = {
  name: 'JudgeDemoOtpAuthProvider',
  async verifyServerToken(otpCode: string, phoneHint?: string): Promise<VerifiedIdentity> {
    const env = getServerEnv();
    if (env.NEXT_PUBLIC_DEMO_OTP_ENABLED !== 'true') {
      throw new AppError('Demo OTP mode is disabled', 403, 'DEMO_DISABLED');
    }

    const normalized = phoneHint ? normalizeIndianPhone(phoneHint) : null;
    if (!normalized) {
      throw new AppError('Valid +91 Indian mobile number is required', 400, 'INVALID_PHONE');
    }

    // In judge/demo mode, accept the documented test OTP (123456) for test phone or any valid +91 test number
    if (otpCode.trim() !== JUDGE_TEST_OTP) {
      throw new AppError(
        `Invalid OTP. For Judge Demo Mode use ${JUDGE_TEST_OTP} (test number ${JUDGE_TEST_PHONE}).`,
        401,
        'INVALID_OTP',
      );
    }

    const uid = `demo_${normalized.replace('+', '')}`;
    const existingProfile = await getFirestoreUserProfile(uid);
    logger.info('Verified demo OTP session', { uid, phoneLast4: normalized.slice(-4) });

    return {
      uid,
      phone: normalized,
      authMode: 'demo',
      existingProfile,
    };
  },
};
