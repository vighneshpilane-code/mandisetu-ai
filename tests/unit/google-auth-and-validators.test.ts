import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildGoogleAuthorizeUrl,
  exchangeGoogleCodeForIdentity,
  resolveGoogleRedirectUri,
} from '@/lib/auth/google-oauth';
import { resetEnvCache } from '@/lib/env';
import { sanitizeNextPath, sanitizeRecord, sanitizeText } from '@/lib/security/sanitize';
import {
  signOnboardingToken,
  signSessionToken,
  verifyOnboardingToken,
  verifySessionToken,
} from '@/lib/security/session';
import { UserProfileSchema } from '@/types';

describe('Google OAuth Helpers, Onboarding Tokens & Security Sanitizers', () => {
  beforeEach(() => {
    resetEnvCache();
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_REDIRECT_URI;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetEnvCache();
  });

  it('builds Google OAuth authorize URL and resolves redirect URI', () => {
    expect(resolveGoogleRedirectUri('http://localhost:3005/api/auth/google')).toBe(
      'http://localhost:3005/api/auth/google/callback',
    );
    process.env.GOOGLE_REDIRECT_URI = 'https://mandisetu.app/api/auth/google/callback';
    resetEnvCache();
    expect(resolveGoogleRedirectUri('http://localhost:3005/api/auth/google')).toBe(
      'https://mandisetu.app/api/auth/google/callback',
    );

    const url = buildGoogleAuthorizeUrl({
      clientId: 'client-123',
      redirectUri: 'http://localhost:3005/api/auth/google/callback',
      state: 'state-xyz',
    });
    expect(url).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url).toContain('client_id=client-123');
    expect(url).toContain('scope=openid+email+profile');
  });

  it('exchanges Google OAuth code for verified Gmail identity and handles errors', async () => {
    await expect(
      exchangeGoogleCodeForIdentity({
        code: 'c1',
        redirectUri: 'http://localhost:3005/api/auth/google/callback',
      }),
    ).rejects.toThrow(/not configured/i);

    process.env.GOOGLE_CLIENT_ID = 'cid';
    process.env.GOOGLE_CLIENT_SECRET = 'csec';
    resetEnvCache();

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: 'ya29.token' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            sub: '108999',
            email: 'ramesh.farmer@gmail.com',
            email_verified: true,
            name: 'Ramesh Patidar',
            picture: 'https://lh3.googleusercontent.com/avatar.png',
          }),
          { status: 200 },
        ),
      );

    const identity = await exchangeGoogleCodeForIdentity({
      code: 'auth-code',
      redirectUri: 'http://localhost:3005/api/auth/google/callback',
    });
    expect(identity.uid).toBe('google_108999');
    expect(identity.email).toBe('ramesh.farmer@gmail.com');
    expect(identity.authMode).toBe('google');
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Token endpoint error
    fetchSpy.mockResolvedValueOnce(new Response('err', { status: 400 }));
    await expect(
      exchangeGoogleCodeForIdentity({ code: 'bad', redirectUri: 'http://localhost/cb' }),
    ).rejects.toThrow(/authorization code/i);

    // Missing access token
    fetchSpy.mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));
    await expect(
      exchangeGoogleCodeForIdentity({ code: 'bad2', redirectUri: 'http://localhost/cb' }),
    ).rejects.toThrow(/access token/i);

    // Userinfo failure
    fetchSpy
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'ok' }), { status: 200 }))
      .mockResolvedValueOnce(new Response('err', { status: 401 }));
    await expect(
      exchangeGoogleCodeForIdentity({ code: 'bad3', redirectUri: 'http://localhost/cb' }),
    ).rejects.toThrow(/account profile/i);

    // Unverified Gmail
    fetchSpy
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: 'ok' }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ sub: '1', email: 'unverified@gmail.com', email_verified: false }),
          { status: 200 },
        ),
      );
    await expect(
      exchangeGoogleCodeForIdentity({ code: 'bad4', redirectUri: 'http://localhost/cb' }),
    ).rejects.toThrow(/verified Gmail/i);
  });

  it('signs and verifies Google onboarding tokens', async () => {
    const token = await signOnboardingToken({
      uid: 'google_123',
      email: 'farmer@gmail.com',
      name: 'Ramesh Patidar',
      authMode: 'google',
    });
    const verified = await verifyOnboardingToken(token);
    expect(verified?.email).toBe('farmer@gmail.com');
    expect(verified?.purpose).toBe('onboarding');
    expect(await verifyOnboardingToken('bad.token')).toBeNull();
  });

  it('sanitizes HTML tags and validates UserProfile schema with Gmail email', () => {
    expect(sanitizeText('<script>alert(1)</script>  Indore   Mandi\u0000')).toBe(
      'alert(1) Indore Mandi',
    );
    const cleaned = sanitizeRecord({ name: '<b>Ramesh</b>', crops: ['<i>Soybean</i>'] });
    expect(cleaned).toEqual({ name: 'Ramesh', crops: ['Soybean'] });

    const valid = UserProfileSchema.safeParse({
      uid: 'google_123',
      email: 'ramesh@gmail.com',
      name: 'Ramesh Patidar',
      role: 'farmer',
      language: 'hi',
      state: 'Madhya Pradesh',
      district: 'Indore',
      primaryCrops: ['Soybean'],
      createdAt: '2026-12-08T00:00:00Z',
    });
    expect(valid.success).toBe(true);
  });

  it('prevents open redirects via sanitizeNextPath and rejects tampered session tokens', async () => {
    expect(sanitizeNextPath('/dashboard/finance')).toBe('/dashboard/finance');
    expect(sanitizeNextPath('https://evil.example.com')).toBe('/dashboard');
    expect(sanitizeNextPath('//evil.com/phish')).toBe('/dashboard');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/dashboard');
    expect(sanitizeNextPath('')).toBe('/dashboard');

    const token = await signSessionToken(
      {
        uid: 'u1',
        email: 'f@gmail.com',
        name: 'Farmer Test',
        role: 'farmer',
        language: 'en',
        state: 'Maharashtra',
        district: 'Nashik',
        primaryCrops: ['Onion'],
        createdAt: '2026-12-08T00:00:00Z',
      },
      'google',
    );
    expect(await verifySessionToken(token)).not.toBeNull();
    expect(await verifySessionToken(`${token}tampered`)).toBeNull();

    // Expired session & onboarding tokens must fail verification
    const originalNow = Date.now;
    try {
      Date.now = () => originalNow() + 6 * 24 * 60 * 60 * 1000;
      expect(await verifySessionToken(token)).toBeNull();
      const onboardingTok = await signOnboardingToken({
        uid: 'google_exp',
        email: 'exp@gmail.com',
        authMode: 'google',
      });
      Date.now = () => originalNow() + 10 * 24 * 60 * 60 * 1000;
      expect(await verifyOnboardingToken(onboardingTok)).toBeNull();
    } finally {
      Date.now = originalNow;
    }
  });
});
