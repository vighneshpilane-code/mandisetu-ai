import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { sanitizeRecord } from '@/lib/security/sanitize';
import {
  getSessionCookieOptions,
  isHttpsRequest,
  signSessionToken,
  verifyOnboardingToken,
} from '@/lib/security/session';
import {
  demoOtpAuthProvider,
  firebaseAuthProvider,
  upsertFirestoreUserProfile,
} from '@/lib/auth/firebase-admin';
import {
  SupportedLanguageSchema,
  UserProfileSchema,
  UserRoleSchema,
  type UserProfile,
} from '@/types';

const OnboardingProfileSchema = z.object({
  name: z.string().min(2).max(80),
  role: UserRoleSchema,
  language: SupportedLanguageSchema.default('en'),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(60),
  primaryCrops: z.array(z.string().min(1)).min(1).max(10),
});

const SessionRequestSchema = z.object({
  mode: z.enum(['firebase', 'demo', 'sms-otp']).default('demo'),
  idToken: z.string().optional(),
  otpCode: z.string().optional(),
  onboardingToken: z.string().optional(),
  phone: z.string().optional(),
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

    let identity: {
      uid: string;
      phone: string;
      authMode: 'firebase' | 'demo';
      existingProfile?: UserProfile | null;
    };

    if (parsed.mode === 'sms-otp') {
      if (!parsed.onboardingToken) {
        throw new AppError('Missing verified onboarding token', 400, 'MISSING_TOKEN');
      }
      const verifiedOnboarding = await verifyOnboardingToken(parsed.onboardingToken);
      if (!verifiedOnboarding) {
        throw new AppError(
          'Onboarding token expired or invalid. Verify OTP again.',
          401,
          'INVALID_TOKEN',
        );
      }
      identity = {
        uid: verifiedOnboarding.uid,
        phone: verifiedOnboarding.phone,
        authMode: 'demo',
        existingProfile: null,
      };
    } else {
      const provider = parsed.mode === 'firebase' ? firebaseAuthProvider : demoOtpAuthProvider;
      const tokenOrOtp = parsed.mode === 'firebase' ? parsed.idToken : parsed.otpCode;
      if (!tokenOrOtp) {
        throw new AppError('Missing verification token or OTP code', 400, 'MISSING_TOKEN');
      }
      identity = await provider.verifyServerToken(tokenOrOtp, parsed.phone);
    }

    let profile: UserProfile | null = identity.existingProfile ?? null;

    if (parsed.profile) {
      const sanitizedProfile = sanitizeRecord(parsed.profile);
      profile = UserProfileSchema.parse({
        uid: identity.uid,
        phone: identity.phone,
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
      return NextResponse.json({
        authenticated: false,
        needsOnboarding: true,
        identity: {
          uid: identity.uid,
          phone: identity.phone,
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
