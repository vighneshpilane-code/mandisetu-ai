import { getServerEnv } from '@/lib/env';
import { AppError } from '@/lib/errors';
import { getFirestoreUserProfile } from '@/lib/auth/firebase-admin';
import type { VerifiedIdentity } from '@/lib/auth/provider';

export const GOOGLE_OAUTH_STATE_COOKIE = 'mandisetu_google_state';

export function resolveGoogleRedirectUri(requestUrl: string): string {
  const env = getServerEnv();
  if (env.GOOGLE_REDIRECT_URI) return env.GOOGLE_REDIRECT_URI;
  const origin = new URL(requestUrl).origin;
  return `${origin}/api/auth/google/callback`;
}

export function buildGoogleAuthorizeUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', params.clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', params.state);
  url.searchParams.set('prompt', 'select_account');
  url.searchParams.set('access_type', 'online');
  return url.toString();
}

export async function exchangeGoogleCodeForIdentity(params: {
  code: string;
  redirectUri: string;
}): Promise<VerifiedIdentity> {
  const env = getServerEnv();
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw new AppError(
      'Google OAuth credentials are not configured.',
      503,
      'GOOGLE_NOT_CONFIGURED',
    );
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: params.code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: params.redirectUri,
      grant_type: 'authorization_code',
    }).toString(),
  });

  if (!tokenRes.ok) {
    throw new AppError('Failed to exchange Google authorization code.', 401, 'GOOGLE_TOKEN_ERROR');
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new AppError('Missing Google access token.', 401, 'GOOGLE_TOKEN_ERROR');
  }

  const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userRes.ok) {
    throw new AppError('Failed to fetch Google account profile.', 401, 'GOOGLE_PROFILE_ERROR');
  }

  const info = (await userRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!info.sub || !info.email || info.email_verified === false) {
    throw new AppError('A verified Gmail / Google account is required.', 403, 'UNVERIFIED_GMAIL');
  }

  const uid = `google_${info.sub}`;
  const existingProfile = await getFirestoreUserProfile(uid);

  return {
    uid,
    email: info.email,
    name: info.name,
    avatarUrl: info.picture,
    authMode: 'google',
    existingProfile,
  };
}
