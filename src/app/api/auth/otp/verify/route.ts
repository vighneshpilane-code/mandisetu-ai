import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/errors';
import { getClientIdentifier } from '@/lib/security/rate-limit';
import { verifySmsOtp } from '@/lib/auth/sms-otp';
import { getFirestoreUserProfile } from '@/lib/auth/firebase-admin';
import {
  getSessionCookieOptions,
  isHttpsRequest,
  signOnboardingToken,
  signSessionToken,
} from '@/lib/security/session';

const VerifyOtpSchema = z.object({
  phone: z.string().min(10).max(20),
  code: z.string().min(6).max(6),
});

export async function POST(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const body = VerifyOtpSchema.parse(await request.json());
    const verified = await verifySmsOtp(body.phone, body.code, clientIp);

    const uid = `sms_${verified.phone.replace('+', '')}`;
    const existingProfile = await getFirestoreUserProfile(uid);

    if (!existingProfile) {
      const onboardingToken = await signOnboardingToken(uid, verified.phone);
      return NextResponse.json({
        verified: true,
        authenticated: false,
        needsOnboarding: true,
        onboardingToken,
        provider: verified.provider,
      });
    }

    const sessionToken = await signSessionToken(existingProfile, 'demo');
    const response = NextResponse.json({
      verified: true,
      authenticated: true,
      needsOnboarding: false,
      user: existingProfile,
      provider: verified.provider,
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
