import type { UserProfile } from '@/types';

/**
 * AuthProvider abstraction decouples Google identity verification from session issuance.
 * Supports:
 * 1. Google OAuth 2.0 Authorization Code flow (/api/auth/google -> /api/auth/google/callback)
 * 2. Firebase Google Sign-In (GoogleAuthProvider popup -> firebase-admin verifyIdToken)
 */
export interface VerifiedIdentity {
  uid: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  authMode: 'google' | 'firebase';
  existingProfile?: UserProfile | null;
}

export interface AuthProvider {
  readonly name: string;
  verifyServerToken(token: string): Promise<VerifiedIdentity>;
}
