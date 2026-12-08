import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GET as getPrices } from '@/app/api/prices/route';
import { GET as getGoogleAuth } from '@/app/api/auth/google/route';
import { POST as postSession } from '@/app/api/auth/session/route';
import { POST as postRecommend } from '@/app/api/ai/recommend/route';
import { POST as postChat } from '@/app/api/ai/chat/route';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getGoogleCallback } from '@/app/api/auth/google/callback/route';
import { middleware } from '@/middleware';
import { NextRequest } from 'next/server';
import { GET as getMe, PATCH as patchMe } from '@/app/api/auth/me/route';
import { POST as postLogout } from '@/app/api/auth/logout/route';
import { GET as getOrders } from '@/app/api/orders/route';
import { POST as postAdvanceOrder } from '@/app/api/orders/[id]/advance/route';
import { POST as postJoinPool } from '@/app/api/pools/[id]/join/route';
import { GET as getPools, POST as postPools } from '@/app/api/pools/route';
import { POST as postInquire } from '@/app/api/buyers/inquire/route';
import { GET as getAdminMetrics } from '@/app/api/admin/metrics/route';
import { POST as postModerateListing } from '@/app/api/admin/listings/[id]/moderate/route';
import { GET as getListings, POST as postListings } from '@/app/api/listings/route';
import { DELETE as deleteListing } from '@/app/api/listings/[id]/route';
import { POST as postListingInquire } from '@/app/api/listings/[id]/inquire/route';
import { GET as getWeather } from '@/app/api/weather/route';
import * as SessionModule from '@/lib/security/session';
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

  it('enforces authentication (401), handles malformed JSON (400), sanitizes XSS, and clears session on logout', async () => {
    const healthRes = await getHealth();
    expect(healthRes.status).toBe(200);
    const healthBody = await healthRes.json();
    expect(healthBody.status).toBe('ok');

    // Open redirect attempt on OAuth route must not redirect off-origin
    process.env.GOOGLE_CLIENT_ID = 'cid';
    process.env.GOOGLE_CLIENT_SECRET = 'csec';
    resetEnvCache();
    const evilOauth = await getGoogleAuth(
      new Request('http://localhost:3005/api/auth/google?next=//evil.com'),
    );
    const location = evilOauth.headers.get('location') || '';
    const stateRaw = new URL(location).searchParams.get('state') || '';
    const stateObj = JSON.parse(Buffer.from(stateRaw, 'base64url').toString('utf8')) as {
      next: string;
    };
    expect(stateObj.next).toBe('/dashboard');

    // Malformed JSON -> 400 INVALID_JSON instead of 500
    const badJsonRes = await postSession(
      new Request('http://localhost/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json',
      }),
    );
    expect(badJsonRes.status).toBe(400);
    const badJsonBody = await badJsonRes.json();
    expect(badJsonBody.error.code).toBe('INVALID_JSON');

    // PATCH /api/auth/me strips XSS tags
    const patchRes = await patchMe(
      new Request('http://localhost/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ district: '<script>xss</script>Nashik' }),
      }),
    );
    expect(patchRes.status).toBe(200);
    const patchBody = await patchRes.json();
    expect(patchBody.user.district).toBe('xssNashik');

    // Not-found 404 edge cases
    const missingPool = await postJoinPool(
      new Request('http://localhost/api/pools/nonexistent/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantityQuintals: 10 }),
      }),
      { params: Promise.resolve({ id: 'nonexistent' }) },
    );
    expect(missingPool.status).toBe(404);

    const missingOrder = await postAdvanceOrder(
      new Request('http://localhost/api/orders/nonexistent/advance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: 'nonexistent' }) },
    );
    expect(missingOrder.status).toBe(404);

    // Logout clears session cookie
    const logoutRes = await postLogout();
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get('set-cookie')).toContain('Max-Age=0');

    // Session probe returns authenticated: false cleanly (200) without console errors
    vi.mocked(SessionModule.getServerSession).mockResolvedValueOnce(null);
    const unauthMe = await getMe();
    expect(unauthMe.status).toBe(200);
    expect((await unauthMe.json()).authenticated).toBe(false);

    vi.mocked(SessionModule.getServerSession).mockResolvedValueOnce(null);
    expect((await getOrders()).status).toBe(401);

    vi.mocked(SessionModule.getServerSession).mockResolvedValueOnce(null);
    expect(
      (
        await postChat(
          new Request('http://localhost/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: 'test', language: 'en' }),
          }),
        )
      ).status,
    ).toBe(401);

    vi.mocked(SessionModule.getServerSession).mockResolvedValueOnce(null);
    expect(
      (
        await postRecommend(
          new Request('http://localhost/api/ai/recommend', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ commodity: 'Soybean', quantityQuintals: 10, language: 'en' }),
          }),
        )
      ).status,
    ).toBe(401);
  });

  it('prevents role self-escalation to admin, enforces RBAC on listing moderation & runs marketplace/weather/admin routes', async () => {
    // Role escalation check: farmer cannot PATCH self to 'admin'
    const escRes = await patchMe(
      new Request('http://localhost/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'admin' }),
      }),
    );
    expect(escRes.status).toBe(400);

    // Farmer cannot moderate listings -> 403 FORBIDDEN
    const forbiddenMod = await postModerateListing(
      new Request('http://localhost/api/admin/listings/LST-101/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'flagged' }),
      }),
      { params: Promise.resolve({ id: 'LST-101' }) },
    );
    expect(forbiddenMod.status).toBe(403);

    // Marketplace CRUD + inquiry
    const listCreateRes = await postListings(
      new Request('http://localhost/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity: 'Soybean',
          variety: 'JS-335',
          grade: 'FAQ',
          quantityQuintals: 40,
          expectedPricePerQuintal: 4880,
          state: 'Maharashtra',
          district: 'Latur',
          harvestReadyDate: '2026-12-12',
          notes: 'Clean seed',
        }),
      }),
    );
    expect(listCreateRes.status).toBe(201);
    const createdListing = (await listCreateRes.json()).listing;

    const listFetchRes = await getListings(
      new Request('http://localhost/api/listings?commodity=Soybean'),
    );
    expect(listFetchRes.status).toBe(200);

    const listInqRes = await postListingInquire(
      new Request(`http://localhost/api/listings/${createdListing.id}/inquire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantityQuintals: 20,
          offeredPricePerQuintal: 4850,
          message: 'Interested in 20 Q lot',
        }),
      }),
      { params: Promise.resolve({ id: createdListing.id }) },
    );
    expect(listInqRes.status).toBe(201);

    // Admin metrics route returns live calculated values
    const metricsRes = await getAdminMetrics();
    expect(metricsRes.status).toBe(200);
    const metricsBody = await metricsRes.json();
    expect(metricsBody.marketplace.totalListings).toBeGreaterThanOrEqual(4);
    expect(metricsBody.marketDataHealth.totalQuotes).toBeGreaterThanOrEqual(24);

    // FPO role can moderate listing, and owner can delete it
    vi.mocked(SessionModule.getServerSession).mockResolvedValueOnce({
      user: { ...mockUser, role: 'fpo' },
      exp: Math.floor(Date.now() / 1000) + 3600,
      authMode: 'google',
    });
    const okMod = await postModerateListing(
      new Request(`http://localhost/api/admin/listings/${createdListing.id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'flagged' }),
      }),
      { params: Promise.resolve({ id: createdListing.id }) },
    );
    expect(okMod.status).toBe(200);

    const delRes = await deleteListing(
      new Request(`http://localhost/api/listings/${createdListing.id}`, { method: 'DELETE' }),
      { params: Promise.resolve({ id: createdListing.id }) },
    );
    expect(delRes.status).toBe(200);

    // Weather route returns safe response (live or offline fallback)
    const weatherRes = await getWeather(
      new Request('http://localhost/api/weather?district=Nashik'),
    );
    expect(weatherRes.status).toBe(200);
    const weatherBody = await weatherRes.json();
    expect(weatherBody.district).toBe('Nashik');
  });

  it('middleware enforces auth & blocks unauthorized/expired access, and Google callback validates state', async () => {
    const unauthApi = await middleware(new NextRequest('http://localhost/api/orders'));
    expect(unauthApi.status).toBe(401);

    const badCookieReq = new NextRequest('http://localhost/dashboard/prices', {
      headers: { cookie: 'mandisetu_session=invalid.tampered' },
    });
    const unauthPage = await middleware(badCookieReq);
    expect(unauthPage.status).toBe(307);
    expect(unauthPage.headers.get('location')).toContain('/login?next=%2Fdashboard%2Fprices');

    const validTok = await signSessionToken(mockUser, 'google');
    const validReq = new NextRequest('http://localhost/dashboard/prices', {
      headers: { cookie: `mandisetu_session=${validTok}` },
    });
    const okNext = await middleware(validReq);
    expect(okNext.status).toBe(200);

    // Callback without code -> missing_oauth_code redirect
    const cbMissing = await getGoogleCallback(
      new NextRequest('http://localhost/api/auth/google/callback'),
    );
    expect(cbMissing.status).toBe(307);
    expect(cbMissing.headers.get('location')).toContain('error=missing_oauth_code');

    // Callback with error=access_denied
    const cbDenied = await getGoogleCallback(
      new NextRequest('http://localhost/api/auth/google/callback?error=access_denied'),
    );
    expect(cbDenied.status).toBe(307);
    expect(cbDenied.headers.get('location')).toContain('error=access_denied');
  });
});
