import { NextResponse } from 'next/server';
import { getServerEnv, isGoogleOAuthConfigured } from '@/lib/env';
import { isHttpsRequest } from '@/lib/security/session';
import {
  buildGoogleAuthorizeUrl,
  GOOGLE_OAUTH_STATE_COOKIE,
  resolveGoogleRedirectUri,
} from '@/lib/auth/google-oauth';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const nextPath = searchParams.get('next') || '/dashboard';

  if (!isGoogleOAuthConfigured()) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('error', 'google_not_configured');
    loginUrl.searchParams.set('next', nextPath);
    return NextResponse.redirect(loginUrl);
  }

  const env = getServerEnv();
  const nonce = crypto.randomUUID();
  const statePayload = JSON.stringify({
    nonce,
    next: nextPath.startsWith('/') ? nextPath : '/dashboard',
  });
  const encodedState = Buffer.from(statePayload, 'utf8').toString('base64url');
  const redirectUri = resolveGoogleRedirectUri(request.url);

  const authUrl = buildGoogleAuthorizeUrl({
    clientId: env.GOOGLE_CLIENT_ID,
    redirectUri,
    state: encodedState,
  });

  const response = NextResponse.redirect(authUrl);
  response.cookies.set({
    name: GOOGLE_OAUTH_STATE_COOKIE,
    value: nonce,
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(request),
    path: '/',
    maxAge: 600,
  });

  return response;
}
