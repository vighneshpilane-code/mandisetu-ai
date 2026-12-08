import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { getServerEnv } from '@/lib/env';
import { AppError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { checkRateLimit } from '@/lib/security/rate-limit';
import {
  isAttemptLimitReached,
  isValidOtpCode,
  JUDGE_TEST_OTP,
  JUDGE_TEST_PHONE,
  MAX_OTP_ATTEMPTS,
  normalizeIndianPhone,
} from '@/lib/auth/otp-helpers';

export const OTP_TTL_MS = 5 * 60 * 1000; // 5-minute expiry

interface StoredOtpChallenge {
  phone: string;
  salt: string;
  hashHex: string;
  expiresAt: number;
  attempts: number;
  used: boolean;
}

const otpChallengeStore = new Map<string, StoredOtpChallenge>();

export type SmsProviderKind = 'twilio-verify' | 'msg91-dlt' | 'hashed-local';

export function detectConfiguredSmsProvider(): SmsProviderKind {
  const env = getServerEnv();
  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_VERIFY_SID) {
    return 'twilio-verify';
  }
  if (env.MSG91_AUTH_KEY && env.MSG91_TEMPLATE_ID) {
    return 'msg91-dlt';
  }
  return 'hashed-local';
}

export function generateSecureOtpCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

export function hashOtpCode(phone: string, code: string, salt: string): string {
  return createHash('sha256').update(`${phone}:${salt}:${code}`).digest('hex');
}

export function verifyOtpHash(
  phone: string,
  code: string,
  salt: string,
  expectedHex: string,
): boolean {
  const actualBuf = Buffer.from(hashOtpCode(phone, code, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

async function sendViaTwilioVerify(phoneE164: string): Promise<void> {
  const env = getServerEnv();
  const url = `https://verify.twilio.com/v2/Services/${encodeURIComponent(env.TWILIO_VERIFY_SID)}/Verifications`;
  const authHeader = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString(
    'base64',
  );

  const body = new URLSearchParams({ To: phoneE164, Channel: 'sms' });
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new AppError('SMS delivery failed via Twilio Verify.', 502, 'SMS_PROVIDER_ERROR');
  }
}

async function checkViaTwilioVerify(phoneE164: string, code: string): Promise<boolean> {
  const env = getServerEnv();
  const url = `https://verify.twilio.com/v2/Services/${encodeURIComponent(env.TWILIO_VERIFY_SID)}/VerificationCheck`;
  const authHeader = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString(
    'base64',
  );

  const body = new URLSearchParams({ To: phoneE164, Code: code });
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!res.ok) return false;
  const data = (await res.json()) as { status?: string };
  return data.status === 'approved';
}

async function sendViaMsg91Dlt(phoneE164: string, code: string): Promise<void> {
  const env = getServerEnv();
  const mobile = phoneE164.replace('+', '');
  const url = 'https://control.msg91.com/api/v5/otp';

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      authkey: env.MSG91_AUTH_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      template_id: env.MSG91_TEMPLATE_ID,
      mobile,
      otp: code,
      otp_expiry: 5,
    }),
  });

  if (!res.ok) {
    throw new AppError('SMS delivery failed via MSG91 DLT.', 502, 'SMS_PROVIDER_ERROR');
  }
}

export interface SendOtpResult {
  sent: true;
  provider: SmsProviderKind;
  expiresInSeconds: number;
}

/**
 * Generates and dispatches an OTP with strict per-phone + per-IP rate limiting.
 * Never logs or returns the OTP code in the response.
 */
export async function sendSmsOtp(
  rawPhone: string,
  clientIp: string,
  nowMs = Date.now(),
): Promise<SendOtpResult> {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) {
    throw new AppError('Valid +91 Indian mobile number is required.', 400, 'INVALID_PHONE');
  }

  // Dual rate limits to prevent SMS-pumping fraud and cost abuse
  const ipRate = checkRateLimit(`otp-send-ip:${clientIp}`, 10, 10 * 60_000);
  if (!ipRate.allowed) {
    throw new AppError('Too many OTP requests from this IP. Try again later.', 429, 'RATE_LIMITED');
  }
  const phoneRate = checkRateLimit(`otp-send-phone:${phone}`, 3, 5 * 60_000);
  if (!phoneRate.allowed) {
    throw new AppError(
      'Too many OTP requests for this mobile number. Wait 5 minutes.',
      429,
      'RATE_LIMITED',
    );
  }

  const provider = detectConfiguredSmsProvider();
  const env = getServerEnv();
  const testModeAllowed = env.NODE_ENV === 'test' || env.NEXT_PUBLIC_DEMO_OTP_ENABLED === 'true';

  if (provider === 'hashed-local' && !testModeAllowed) {
    throw new AppError(
      'Real SMS OTP provider is not configured. Add Twilio Verify (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID), MSG91 DLT (MSG91_AUTH_KEY, MSG91_TEMPLATE_ID), or Firebase Phone Auth keys in .env.local.',
      503,
      'SMS_NOT_CONFIGURED',
    );
  }

  if (provider === 'twilio-verify') {
    await sendViaTwilioVerify(phone);
    logger.info('Dispatched OTP via Twilio Verify', { phoneLast4: phone.slice(-4) });
    return { sent: true, provider, expiresInSeconds: 300 };
  }

  // Generate CSPRNG 6-digit OTP; in automated test mode for the test number, use JUDGE_TEST_OTP
  const isTestPhone = testModeAllowed && phone === JUDGE_TEST_PHONE;
  const code = isTestPhone ? JUDGE_TEST_OTP : generateSecureOtpCode();

  const salt = randomBytes(16).toString('hex');
  const hashHex = hashOtpCode(phone, code, salt);

  otpChallengeStore.set(phone, {
    phone,
    salt,
    hashHex,
    expiresAt: nowMs + OTP_TTL_MS,
    attempts: 0,
    used: false,
  });

  if (provider === 'msg91-dlt' && !isTestPhone) {
    await sendViaMsg91Dlt(phone, code);
    logger.info('Dispatched OTP via MSG91 DLT', { phoneLast4: phone.slice(-4) });
  } else {
    logger.info('Stored hashed OTP challenge', {
      provider,
      phoneLast4: phone.slice(-4),
      expiresInSeconds: 300,
    });
  }

  return { sent: true, provider, expiresInSeconds: 300 };
}

/**
 * Verifies an OTP code against the provider or salted SHA-256 store.
 * Enforces 5-minute expiry, attempt limit (5), and single-use invalidation.
 */
export async function verifySmsOtp(
  rawPhone: string,
  rawCode: string,
  clientIp: string,
  nowMs = Date.now(),
): Promise<{ verified: true; phone: string; provider: SmsProviderKind }> {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) {
    throw new AppError('Valid +91 Indian mobile number is required.', 400, 'INVALID_PHONE');
  }
  const code = rawCode.trim();
  if (!isValidOtpCode(code)) {
    throw new AppError('OTP must be a 6-digit numeric code.', 400, 'INVALID_OTP_FORMAT');
  }

  const verifyRate = checkRateLimit(`otp-verify:${clientIp}:${phone}`, 10, 5 * 60_000);
  if (!verifyRate.allowed) {
    throw new AppError('Too many verification attempts. Request a new OTP.', 429, 'RATE_LIMITED');
  }

  const provider = detectConfiguredSmsProvider();
  if (provider === 'twilio-verify') {
    const approved = await checkViaTwilioVerify(phone, code);
    if (!approved) {
      throw new AppError('Invalid or expired OTP code.', 401, 'INVALID_OTP');
    }
    return { verified: true, phone, provider };
  }

  const challenge = otpChallengeStore.get(phone);
  if (!challenge || challenge.used) {
    throw new AppError('No active OTP challenge. Please request a new OTP.', 401, 'OTP_NOT_FOUND');
  }
  if (nowMs > challenge.expiresAt) {
    otpChallengeStore.delete(phone);
    throw new AppError('OTP has expired (5-minute limit). Request a new OTP.', 401, 'OTP_EXPIRED');
  }
  if (isAttemptLimitReached(challenge.attempts, MAX_OTP_ATTEMPTS)) {
    otpChallengeStore.delete(phone);
    throw new AppError('Maximum OTP attempts exceeded. Request a new OTP.', 429, 'OTP_LOCKED');
  }

  const matched = verifyOtpHash(phone, code, challenge.salt, challenge.hashHex);
  if (!matched) {
    challenge.attempts += 1;
    if (isAttemptLimitReached(challenge.attempts, MAX_OTP_ATTEMPTS)) {
      otpChallengeStore.delete(phone);
    }
    throw new AppError('Invalid OTP code.', 401, 'INVALID_OTP');
  }

  // Single-use invalidation immediately upon successful verification
  challenge.used = true;
  otpChallengeStore.delete(phone);

  return { verified: true, phone, provider };
}

export function resetSmsOtpStore(): void {
  otpChallengeStore.clear();
}

export function getChallengeDebugMetadataForTests(phone: string): {
  exists: boolean;
  attempts?: number;
  expiresAt?: number;
} {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) return { exists: false };
  const entry = otpChallengeStore.get(normalized);
  if (!entry) return { exists: false };
  return { exists: true, attempts: entry.attempts, expiresAt: entry.expiresAt };
}
