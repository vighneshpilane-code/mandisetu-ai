import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  exchangeGoogleCodeForIdentity,
  GOOGLE_OAUTH_STATE_COOKIE,
  resolveGoogleRedirectUri,
} from '@/lib/auth/google-oauth';
import {
  getSessionCookieOptions,
  isHttpsRequest,
  signOnboardingToken,
  signSessionToken,
} from '@/lib/security/session';
import { logger } from '@/lib/logger';
import { sanitizeNextPath } from '@/lib/security/sanitize';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const stateParam = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  if (oauthError) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(oauthError)}`, request.url),
    );
  }

  if (!code || !stateParam) {
    return NextResponse.redirect(new URL('/login?error=missing_oauth_code', request.url));
  }

  try {
    const decodedState = JSON.parse(Buffer.from(stateParam, 'base64url').toString('utf8')) as {
      nonce?: string;
      next?: string;
    };

    const cookieStore = await cookies();
    const expectedNonce = cookieStore.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
    if (!expectedNonce || !decodedState.nonce || decodedState.nonce !== expectedNonce) {
      return NextResponse.redirect(new URL('/login?error=invalid_oauth_state', request.url));
    }

    const nextPath = sanitizeNextPath(decodedState.next, '/dashboard');

    const identity = await exchangeGoogleCodeForIdentity({
      code,
      redirectUri: resolveGoogleRedirectUri(request.url),
    });

    if (identity.existingProfile) {
      const sessionToken = await signSessionToken(identity.existingProfile, 'google');
      const response = NextResponse.redirect(new URL(nextPath, request.url));
      response.cookies.set({
        ...getSessionCookieOptions(isHttpsRequest(request)),
        value: sessionToken,
      });
      response.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
      return response;
    }

    const onboardingToken = await signOnboardingToken({
      uid: identity.uid,
      email: identity.email,
      name: identity.name,
      avatarUrl: identity.avatarUrl,
      authMode: 'google',
    });

    const onboardingUrl = new URL('/login', request.url);
    onboardingUrl.searchParams.set('onboarding', onboardingToken);
    onboardingUrl.searchParams.set('email', identity.email);
    if (identity.name) onboardingUrl.searchParams.set('name', identity.name);
    onboardingUrl.searchParams.set('next', nextPath);

    const response = NextResponse.redirect(onboardingUrl);
    response.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
    return response;
  } catch (err) {
    logger.warn('Google OAuth callback error', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.redirect(new URL('/login?error=google_auth_failed', request.url));
  }
}
