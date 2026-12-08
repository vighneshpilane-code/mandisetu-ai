import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GET as getPrices } from '@/app/api/prices/route';
import { GET as getGoogleAuth } from '@/app/api/auth/google/route';
import { POST as postSession } from '@/app/api/auth/session/route';
import { POST as postRecommend } from '@/app/api/ai/recommend/route';
import { POST as postChat } from '@/app/api/ai/chat/route';
import { GET as getPools, POST as postPools } from '@/app/api/pools/route';
import { POST as postInquire } from '@/app/api/buyers/inquire/route';
import type * as SessionModule from '@/lib/security/session';
import { signOnboardingToken, signSessionToken } from '@/lib/security/session';
import { resetRateLimits } from '@/lib/security/rate-limit';
import { clearDataCache } from '@/lib/data/cache';
import { resetEnvCache } from '@/lib/env';

const mockUser = {
  uid: 'google_12345',
  email: 'ramesh.patidar@gmail.com',
  name: 'Ramesh Patidar',
  role: 'farmer' as const,
  language: 'en' as const,
  state: 'Madhya Pradesh',
  district: 'Indore',
  primaryCrops: ['Soybean'],
  createdAt: '2026-12-08T00:00:00Z',
};

vi.mock('@/lib/security/session', async (importOriginal) => {
  const actual = await importOriginal<typeof SessionModule>();
  return {
    ...actual,
    getServerSession: vi.fn(async () => ({
      user: mockUser,
      exp: Math.floor(Date.now() / 1000) + 3600,
      authMode: 'google',
    })),
  };
});

describe('API Route Handlers Integration', () => {
  beforeEach(() => {
    resetRateLimits();
    clearDataCache();
    resetEnvCache();
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
  });

  it('GET /api/prices returns normalized prices with demo fallback banner metadata', async () => {
    const req = new Request('http://localhost/api/prices?commodity=Soybean');
    const res = await getPrices(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.isDemoData).toBe(true);
    expect(body.prices.length).toBeGreaterThan(0);
    expect(body.prices[0].unit).toBe('Quintal');
  });

  it('GET /api/auth/google handles missing config cleanly and builds OAuth redirect when configured', async () => {
    const unconfigured = await getGoogleAuth(new Request('http://localhost:3005/api/auth/google'));
    expect(unconfigured.status).toBe(307);
    expect(unconfigured.headers.get('location')).toContain('error=google_not_configured');

    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
    resetEnvCache();

    const configured = await getGoogleAuth(new Request('http://localhost:3005/api/auth/google'));
    expect(configured.status).toBe(307);
    expect(configured.headers.get('location')).toContain(
      'https://accounts.google.com/o/oauth2/v2/auth',
    );
    expect(configured.headers.get('set-cookie')).toContain('mandisetu_google_state=');
  });

  it('POST /api/auth/session completes Google onboarding with signed token and issues httpOnly cookie', async () => {
    const onboardingToken = await signOnboardingToken({
      uid: 'google_999',
      email: 'farmer.gmail@gmail.com',
      name: 'Ramesh Patidar',
      authMode: 'google',
    });

    const req = new Request('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'google-onboarding',
        onboardingToken,
        profile: {
          name: 'Ramesh Patidar',
          role: 'farmer',
          language: 'en',
          state: 'Madhya Pradesh',
          district: 'Indore',
          primaryCrops: ['Soybean'],
        },
      }),
    });

    const res = await postSession(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.authenticated).toBe(true);
    expect(body.user.email).toBe('farmer.gmail@gmail.com');
    expect(res.headers.get('set-cookie')).toContain('mandisetu_session=');

    const token = await signSessionToken(mockUser, 'google');
    expect(token.split('.')).toHaveLength(2);

    // Direct Gmail / Email sign-in flow
    const emailRes = await postSession(
      new Request('http://localhost/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'email',
          email: 'sita.farmer@gmail.com',
        }),
      }),
    );
    expect(emailRes.status).toBe(200);
    const emailBody = await emailRes.json();
    expect(emailBody.needsOnboarding).toBe(true);
    expect(emailBody.onboardingToken).toBeTruthy();
  });

  it('POST /api/ai/recommend & /api/ai/chat return grounded structured advice with disclaimer', async () => {
    const recReq = new Request('http://localhost/api/ai/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commodity: 'Soybean',
        quantityQuintals: 30,
        language: 'hi',
      }),
    });
    const recRes = await postRecommend(recReq);
    expect(recRes.status).toBe(200);
    const recBody = await recRes.json();
    expect(recBody.recommendation.disclaimer).toBe('Estimate only. Not guaranteed.');
    expect(recBody.recommendation.dataPointsUsed.length).toBeGreaterThan(0);

    const chatReq = new Request('http://localhost/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'Which market pays best for Soybean?',
        commodity: 'Soybean',
        language: 'en',
      }),
    });
    const chatRes = await postChat(chatReq);
    expect(chatRes.status).toBe(200);
    const chatBody = await chatRes.json();
    expect(chatBody.disclaimer).toBe('Estimate only. Not guaranteed.');
  });

  it('POST /api/pools and POST /api/buyers/inquire mutate domain stores safely', async () => {
    const poolReq = new Request('http://localhost/api/pools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Integration Test Onion Pool',
        fpoName: 'Sahyadri FPO',
        commodity: 'Onion',
        grade: 'Grade A',
        state: 'Maharashtra',
        district: 'Nashik',
        targetQuintals: 150,
        baseModalPrice: 2560,
        initialQuintals: 40,
        closingDate: '2026-12-20',
      }),
    });
    const poolRes = await postPools(poolReq);
    expect(poolRes.status).toBe(201);

    const listRes = await getPools();
    const listBody = await listRes.json();
    expect(
      listBody.pools.some((p: { title: string }) => p.title === 'Integration Test Onion Pool'),
    ).toBe(true);

    const inqReq = new Request('http://localhost/api/buyers/inquire', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        buyerId: 'buyer-itc-choupal',
        commodity: 'Soybean',
        quantityQuintals: 50,
        expectedPricePerQuintal: 4950,
        notes: 'Moisture <11%',
      }),
    });
    const inqRes = await postInquire(inqReq);
    expect(inqRes.status).toBe(201);
    const inqBody = await inqRes.json();
    expect(inqBody.inquiry.status).toBe('Offer Received');
    expect(inqBody.order.currentStage).toBe('Offer');
  });
});
