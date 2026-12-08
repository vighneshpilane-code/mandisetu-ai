import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { sanitizeRecord, sanitizeText } from '@/lib/security/sanitize';
import {
  getSessionCookieOptions,
  isHttpsRequest,
  signOnboardingToken,
  signSessionToken,
  verifyOnboardingToken,
} from '@/lib/security/session';
import {
  firebaseAuthProvider,
  getFirestoreUserProfile,
  upsertFirestoreUserProfile,
} from '@/lib/auth/firebase-admin';
import { getServerEnv } from '@/lib/env';
import {
  PublicUserRoleSchema,
  SupportedLanguageSchema,
  UserProfileSchema,
  type UserProfile,
} from '@/types';

const OnboardingProfileSchema = z.object({
  name: z.string().min(2).max(80),
  role: PublicUserRoleSchema,
  language: SupportedLanguageSchema.default('en'),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(60),
  primaryCrops: z.array(z.string().min(1)).min(1).max(10),
});

const SessionRequestSchema = z.object({
  mode: z.enum(['firebase', 'google-onboarding', 'email', 'google-test']).default('email'),
  idToken: z.string().optional(),
  onboardingToken: z.string().optional(),
  email: z.string().email().optional(),
  testEmail: z.string().email().optional(),
  testName: z.string().optional(),
  profile: OnboardingProfileSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const rate = checkRateLimit(`auth-session:${clientIp}`, 20, 60_000);
    if (!rate.allowed) {
      throw new AppError(
        'Too many authentication attempts. Please wait a minute.',
        429,
        'RATE_LIMITED',
      );
    }

    const rawBody = await request.json();
    const parsed = SessionRequestSchema.parse(rawBody);
    const env = getServerEnv();

    let identity: {
      uid: string;
      email: string;
      name?: string;
      avatarUrl?: string;
      authMode: 'google' | 'firebase';
      existingProfile?: UserProfile | null;
    };

    if (parsed.mode === 'google-onboarding') {
      if (!parsed.onboardingToken) {
        throw new AppError('Missing Google onboarding token', 400, 'MISSING_TOKEN');
      }
      const verified = await verifyOnboardingToken(parsed.onboardingToken);
      if (!verified) {
        throw new AppError(
          'Google onboarding token expired or invalid. Sign in with Google again.',
          401,
          'INVALID_TOKEN',
        );
      }
      identity = {
        uid: verified.uid,
        email: verified.email,
        name: verified.name,
        avatarUrl: verified.avatarUrl,
        authMode: verified.authMode,
        existingProfile: await getFirestoreUserProfile(verified.uid),
      };
    } else if (parsed.mode === 'email') {
      if (!parsed.email) {
        throw new AppError('Please enter a valid Gmail or email address.', 400, 'MISSING_EMAIL');
      }
      const cleanEmail = parsed.email.trim().toLowerCase();
      const uid = `email_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`;
      const localName = cleanEmail.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Farmer';
      identity = {
        uid,
        email: cleanEmail,
        name: parsed.profile?.name || localName,
        authMode: 'google',
        existingProfile: await getFirestoreUserProfile(uid),
      };
    } else if (parsed.mode === 'google-test') {
      if (env.NODE_ENV !== 'test' && env.ENABLE_TEST_GOOGLE_AUTH !== 'true') {
        throw new AppError('Test Google auth is disabled.', 403, 'FORBIDDEN');
      }
      const email = parsed.testEmail || 'farmer.demo@gmail.com';
      const uid = `google_test_${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
      identity = {
        uid,
        email,
        name: parsed.testName ? sanitizeText(parsed.testName, 80) : 'Ramesh Patidar',
        authMode: 'google',
        existingProfile: await getFirestoreUserProfile(uid),
      };
    } else {
      if (!parsed.idToken) {
        throw new AppError('Missing Firebase Google ID token', 400, 'MISSING_TOKEN');
      }
      identity = await firebaseAuthProvider.verifyServerToken(parsed.idToken);
    }

    let profile: UserProfile | null = identity.existingProfile ?? null;

    if (parsed.profile) {
      const sanitizedProfile = sanitizeRecord(parsed.profile);
      profile = UserProfileSchema.parse({
        uid: identity.uid,
        email: identity.email,
        avatarUrl: identity.avatarUrl,
        name: sanitizedProfile.name,
        role: sanitizedProfile.role,
        language: sanitizedProfile.language,
        state: sanitizedProfile.state,
        district: sanitizedProfile.district,
        primaryCrops: sanitizedProfile.primaryCrops,
        createdAt: profile?.createdAt ?? new Date().toISOString(),
      });
      await upsertFirestoreUserProfile(profile);
    }

    if (!profile) {
      const onboardingToken = await signOnboardingToken({
        uid: identity.uid,
        email: identity.email,
        name: identity.name,
        avatarUrl: identity.avatarUrl,
        authMode: identity.authMode,
      });
      return NextResponse.json({
        authenticated: false,
        needsOnboarding: true,
        onboardingToken,
        identity: {
          uid: identity.uid,
          email: identity.email,
          name: identity.name,
          authMode: identity.authMode,
        },
      });
    }

    const sessionToken = await signSessionToken(profile, identity.authMode);
    const response = NextResponse.json({
      authenticated: true,
      needsOnboarding: false,
      user: profile,
      authMode: identity.authMode,
    });
    response.cookies.set({
      ...getSessionCookieOptions(isHttpsRequest(request)),
      value: sessionToken,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
