import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  detectConfiguredSmsProvider,
  generateSecureOtpCode,
  getChallengeDebugMetadataForTests,
  hashOtpCode,
  OTP_TTL_MS,
  resetSmsOtpStore,
  sendSmsOtp,
  verifyOtpHash,
  verifySmsOtp,
} from '@/lib/auth/sms-otp';
import { resetEnvCache } from '@/lib/env';
import { resetRateLimits } from '@/lib/security/rate-limit';
import { signOnboardingToken, verifyOnboardingToken } from '@/lib/security/session';

describe('Backend SMS OTP Security (CSPRNG, Hash, Expiry, Rate Limit, Adapters)', () => {
  beforeEach(() => {
    resetSmsOtpStore();
    resetRateLimits();
    resetEnvCache();
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_VERIFY_SID;
    delete process.env.MSG91_AUTH_KEY;
    delete process.env.MSG91_TEMPLATE_ID;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetEnvCache();
  });

  it('generates 6-digit CSPRNG codes and verifies salted SHA-256 hashes safely', () => {
    const code = generateSecureOtpCode();
    expect(code).toMatch(/^\d{6}$/);

    const hash = hashOtpCode('+919876543210', code, 'salt-1');
    expect(hash).toHaveLength(64);
    expect(verifyOtpHash('+919876543210', code, 'salt-1', hash)).toBe(true);
    expect(verifyOtpHash('+919876543210', '000000', 'salt-1', hash)).toBe(false);
    expect(verifyOtpHash('+919876543210', code, 'wrong-salt', hash)).toBe(false);
  });

  it('enforces single-use invalidation, 5-minute expiry, and 5-attempt lockout without exposing OTP', async () => {
    const now = 1_700_000_000_000;
    const sendRes = await sendSmsOtp('+919999999999', '1.2.3.4', now);
    expect(sendRes).toEqual({ sent: true, provider: 'hashed-local', expiresInSeconds: 300 });
    expect(JSON.stringify(sendRes)).not.toContain('123456');

    const meta = getChallengeDebugMetadataForTests('+919999999999');
    expect(meta.exists).toBe(true);

    // Wrong OTP increments attempts
    await expect(verifySmsOtp('+919999999999', '000000', '1.2.3.4', now + 1000)).rejects.toThrow(
      /Invalid OTP/,
    );
    expect(getChallengeDebugMetadataForTests('+919999999999').attempts).toBe(1);

    // Correct OTP succeeds and invalidates immediately (single-use)
    const verified = await verifySmsOtp('+919999999999', '123456', '1.2.3.4', now + 2000);
    expect(verified.verified).toBe(true);
    expect(getChallengeDebugMetadataForTests('+919999999999').exists).toBe(false);

    // Reusing the same OTP fails
    await expect(verifySmsOtp('+919999999999', '123456', '1.2.3.4', now + 3000)).rejects.toThrow(
      /No active OTP/,
    );

    // Expired OTP (> 5 minutes) fails
    await sendSmsOtp('+919999999999', '1.2.3.4', now + 5000);
    await expect(
      verifySmsOtp('+919999999999', '123456', '1.2.3.4', now + 5000 + OTP_TTL_MS + 1),
    ).rejects.toThrow(/expired/i);
  });

  it('enforces per-phone and per-IP rate limits, invalid format checks, and 5-attempt lockout', async () => {
    await expect(sendSmsOtp('12345', '10.0.0.1')).rejects.toThrow(/Valid \+91/);
    await expect(verifySmsOtp('12345', '123456', '10.0.0.1')).rejects.toThrow(/Valid \+91/);
    await expect(verifySmsOtp('+919876543210', 'abc', '10.0.0.1')).rejects.toThrow(/6-digit/);

    await sendSmsOtp('+919876543210', '10.0.0.1');
    // 5 failed attempts delete/lock the challenge
    for (let i = 0; i < 5; i += 1) {
      await expect(verifySmsOtp('+919876543210', '000000', '10.0.0.1')).rejects.toThrow(
        /Invalid OTP/,
      );
    }
    expect(getChallengeDebugMetadataForTests('+919876543210').exists).toBe(false);

    await sendSmsOtp('+919876543210', '10.0.0.2');
    await sendSmsOtp('+919876543210', '10.0.0.3');
    await expect(sendSmsOtp('+919876543210', '10.0.0.4')).rejects.toThrow(/Too many OTP requests/);

    // IP limit (10 per IP)
    for (let i = 0; i < 10; i += 1) {
      await sendSmsOtp(`+91987650001${i}`, '9.9.9.9');
    }
    await expect(sendSmsOtp('+919876500099', '9.9.9.9')).rejects.toThrow(/this IP/);
  });

  it('handles Twilio Verify and MSG91 error responses cleanly', async () => {
    process.env.TWILIO_ACCOUNT_SID = 'AC123';
    process.env.TWILIO_AUTH_TOKEN = 'tok123';
    process.env.TWILIO_VERIFY_SID = 'VA123';
    resetEnvCache();

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('bad', { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'pending' }), { status: 200 }));

    await expect(sendSmsOtp('+919876500003', '4.4.4.4')).rejects.toThrow(/Twilio Verify/);
    await expect(verifySmsOtp('+919876500003', '111111', '4.4.4.4')).rejects.toThrow(
      /Invalid or expired/,
    );

    delete process.env.TWILIO_ACCOUNT_SID;
    process.env.MSG91_AUTH_KEY = 'msg-key';
    process.env.MSG91_TEMPLATE_ID = 'dlt-tpl-01';
    resetEnvCache();
    fetchSpy.mockResolvedValueOnce(new Response('bad', { status: 500 }));
    await expect(sendSmsOtp('+919876500004', '5.5.5.5')).rejects.toThrow(/MSG91/);
  });

  it('throws 503 SMS_NOT_CONFIGURED in production when no SMS provider is configured', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_DEMO_OTP_ENABLED = 'false';
    resetEnvCache();

    await expect(sendSmsOtp('+919876500005', '6.6.6.6')).rejects.toThrow(/not configured/i);

    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
    delete process.env.NEXT_PUBLIC_DEMO_OTP_ENABLED;
    resetEnvCache();
  });

  it('supports Twilio Verify and MSG91 India DLT adapters via REST fetch', async () => {
    process.env.TWILIO_ACCOUNT_SID = 'AC123';
    process.env.TWILIO_AUTH_TOKEN = 'tok123';
    process.env.TWILIO_VERIFY_SID = 'VA123';
    resetEnvCache();
    expect(detectConfiguredSmsProvider()).toBe('twilio-verify');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ sid: 'VE1' }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'approved' }), { status: 200 }));

    const twilioSend = await sendSmsOtp('+919876500001', '2.2.2.2');
    expect(twilioSend.provider).toBe('twilio-verify');
    const twilioVerify = await verifySmsOtp('+919876500001', '654321', '2.2.2.2');
    expect(twilioVerify.verified).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Switch to MSG91 DLT
    delete process.env.TWILIO_ACCOUNT_SID;
    process.env.MSG91_AUTH_KEY = 'msg-key';
    process.env.MSG91_TEMPLATE_ID = 'dlt-tpl-01';
    resetEnvCache();
    expect(detectConfiguredSmsProvider()).toBe('msg91-dlt');

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ type: 'success' }), { status: 200 }),
    );
    const msgSend = await sendSmsOtp('+919876500002', '3.3.3.3');
    expect(msgSend.provider).toBe('msg91-dlt');
  });

  it('signs and verifies short-lived onboarding tokens', async () => {
    const token = await signOnboardingToken('sms_919999999999', '+919999999999');
    const decoded = await verifyOnboardingToken(token);
    expect(decoded?.uid).toBe('sms_919999999999');
    expect(decoded?.purpose).toBe('onboarding');
    expect(await verifyOnboardingToken('tampered.token')).toBeNull();
  });
});
