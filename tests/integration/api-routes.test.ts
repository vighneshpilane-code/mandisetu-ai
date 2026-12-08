import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GET as getPrices } from '@/app/api/prices/route';
import { POST as postOtpSend } from '@/app/api/auth/otp/send/route';
import { POST as postOtpVerify } from '@/app/api/auth/otp/verify/route';
import { POST as postSession } from '@/app/api/auth/session/route';
import { POST as postRecommend } from '@/app/api/ai/recommend/route';
import { POST as postChat } from '@/app/api/ai/chat/route';
import { GET as getPools, POST as postPools } from '@/app/api/pools/route';
import { POST as postInquire } from '@/app/api/buyers/inquire/route';
import type * as SessionModule from '@/lib/security/session';
import { signSessionToken } from '@/lib/security/session';
import { resetRateLimits } from '@/lib/security/rate-limit';
import { clearDataCache } from '@/lib/data/cache';
import { resetEnvCache } from '@/lib/env';

const mockUser = {
  uid: 'demo_919999999999',
  phone: '+919999999999',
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
      authMode: 'demo',
    })),
  };
});

describe('API Route Handlers Integration', () => {
  beforeEach(() => {
    resetRateLimits();
    clearDataCache();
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

  it('POST /api/auth/session rejects demo mode by default (403) and allows it only when explicitly enabled', async () => {
    resetEnvCache();
    delete process.env.NEXT_PUBLIC_DEMO_OTP_ENABLED;
    const reqDisabled = new Request('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'demo',
        otpCode: '123456',
        phone: '+919999999999',
      }),
    });
    expect((await postSession(reqDisabled)).status).toBe(403);

    process.env.NEXT_PUBLIC_DEMO_OTP_ENABLED = 'true';
    resetEnvCache();
    const req = new Request('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'demo',
        otpCode: '123456',
        phone: '+919999999999',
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
    expect(body.user.name).toBe('Ramesh Patidar');
    expect(res.headers.get('set-cookie')).toContain('mandisetu_session=');

    delete process.env.NEXT_PUBLIC_DEMO_OTP_ENABLED;
    resetEnvCache();
    const token = await signSessionToken(mockUser, 'demo');
    expect(token.split('.')).toHaveLength(2);
  });

  it('POST /api/auth/otp/send -> /api/auth/otp/verify -> /api/auth/session completes single-use hashed OTP flow', async () => {
    const sendRes = await postOtpSend(
      new Request('http://localhost/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+919999999999' }),
      }),
    );
    expect(sendRes.status).toBe(200);
    const sendBody = await sendRes.json();
    expect(sendBody.sent).toBe(true);
    expect(JSON.stringify(sendBody)).not.toContain('123456');

    const verifyRes = await postOtpVerify(
      new Request('http://localhost/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+919999999999', code: '123456' }),
      }),
    );
    expect(verifyRes.status).toBe(200);
    const verifyBody = await verifyRes.json();
    expect(verifyBody.verified).toBe(true);
    expect(verifyBody.onboardingToken).toBeTruthy();

    const finishRes = await postSession(
      new Request('http://localhost/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'sms-otp',
          onboardingToken: verifyBody.onboardingToken,
          profile: {
            name: 'Ramesh Patidar',
            role: 'farmer',
            language: 'en',
            state: 'Maharashtra',
            district: 'Nashik',
            primaryCrops: ['Onion'],
          },
        }),
      }),
    );
    expect(finishRes.status).toBe(200);
    expect(finishRes.headers.get('set-cookie')).toContain('mandisetu_session=');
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
