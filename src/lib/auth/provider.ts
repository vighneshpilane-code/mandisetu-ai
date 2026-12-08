import type { UserProfile } from '@/types';

/**
 * AuthProvider abstraction decouples OTP delivery/verification from session issuance.
 *
 * Default implementation: FirebasePhoneAuthProvider (Firebase Phone Auth + reCAPTCHA).
 * Production India scale note: Swap or add a DLT-registered SMS adapter
 * (e.g. MSG91AuthProvider or TwilioVerifyAuthProvider) implementing this interface
 * for TRAI DLT compliance and lower per-SMS cost at scale.
 */
export interface OtpChallenge {
  verificationId: string;
  provider: 'firebase' | 'demo';
}

export interface VerifiedIdentity {
  uid: string;
  phone: string;
  authMode: 'firebase' | 'demo';
  existingProfile?: UserProfile | null;
}

export interface AuthProvider {
  readonly name: string;
  verifyServerToken(token: string, phoneHint?: string): Promise<VerifiedIdentity>;
}
