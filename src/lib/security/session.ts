import { cookies } from 'next/headers';
import { getServerEnv } from '@/lib/env';
import type { UserProfile } from '@/types';
import { UserProfileSchema } from '@/types';

export const SESSION_COOKIE_NAME = 'mandisetu_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 5; // 5 days

export interface SessionPayload {
  user: UserProfile;
  exp: number;
  authMode: 'google' | 'firebase';
}

const encoder = new TextEncoder();

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function signSessionToken(
  user: UserProfile,
  authMode: 'google' | 'firebase',
  secret?: string,
): Promise<string> {
  const keySecret = secret ?? getServerEnv().SESSION_SECRET;
  const payload: SessionPayload = {
    user,
    authMode,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const data = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey(keySecret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data)));
  return `${data}.${toBase64Url(sig)}`;
}

export async function verifySessionToken(
  token: string,
  secret?: string,
): Promise<SessionPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    if (!data || !sig) return null;

    const keySecret = secret ?? getServerEnv().SESSION_SECRET;
    const key = await getHmacKey(keySecret);
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(sig), encoder.encode(data));
    if (!valid) return null;

    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(data))) as SessionPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    const userParsed = UserProfileSchema.safeParse(decoded.user);
    if (!userParsed.success) return null;

    return {
      user: userParsed.data,
      exp: decoded.exp,
      authMode: decoded.authMode === 'firebase' ? 'firebase' : 'google',
    };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0]?.trim() === 'https';
  return request.url.startsWith('https://');
}

export function getSessionCookieOptions(secureCookie = false) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: secureCookie,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

export interface OnboardingTokenPayload {
  uid: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  authMode: 'google' | 'firebase';
  purpose: 'onboarding';
  exp: number;
}

export async function signOnboardingToken(input: {
  uid: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  authMode: 'google' | 'firebase';
}): Promise<string> {
  const keySecret = getServerEnv().SESSION_SECRET;
  const payload: OnboardingTokenPayload = {
    uid: input.uid,
    email: input.email,
    name: input.name,
    avatarUrl: input.avatarUrl,
    authMode: input.authMode,
    purpose: 'onboarding',
    exp: Math.floor(Date.now() / 1000) + 600, // 10 minutes
  };
  const data = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey(keySecret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(data)));
  return `${data}.${toBase64Url(sig)}`;
}

export async function verifyOnboardingToken(token: string): Promise<OnboardingTokenPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    if (!data || !sig) return null;

    const key = await getHmacKey(getServerEnv().SESSION_SECRET);
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(sig), encoder.encode(data));
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(fromBase64Url(data)),
    ) as OnboardingTokenPayload;
    if (
      decoded.purpose !== 'onboarding' ||
      !decoded.exp ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
