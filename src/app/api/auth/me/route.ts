import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getServerSession,
  getSessionCookieOptions,
  isHttpsRequest,
  signSessionToken,
} from '@/lib/security/session';
import { handleApiError, AppError } from '@/lib/errors';
import { sanitizeRecord } from '@/lib/security/sanitize';
import { SupportedLanguageSchema, UserRoleSchema } from '@/types';
import { upsertFirestoreUserProfile } from '@/lib/auth/firebase-admin';

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    user: session.user,
    authMode: session.authMode,
  });
}

const PatchUserSchema = z.object({
  language: SupportedLanguageSchema.optional(),
  role: UserRoleSchema.optional(),
  district: z.string().min(2).max(60).optional(),
  state: z.string().min(2).max(60).optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const parsed = PatchUserSchema.parse(await request.json());
    const body = sanitizeRecord(parsed);
    const updatedUser = {
      ...session.user,
      ...body,
    };
    await upsertFirestoreUserProfile(updatedUser);
    const token = await signSessionToken(updatedUser, session.authMode);

    const response = NextResponse.json({ user: updatedUser });
    response.cookies.set({
      ...getSessionCookieOptions(isHttpsRequest(request)),
      value: token,
    });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
