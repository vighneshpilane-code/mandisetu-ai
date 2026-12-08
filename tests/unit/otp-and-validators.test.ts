import { describe, expect, it } from 'vitest';
import {
  canResendOtp,
  isAttemptLimitReached,
  isValidOtpCode,
  maskPhone,
  normalizeIndianPhone,
  parseOtpPaste,
} from '@/lib/auth/otp-helpers';
import { sanitizeRecord, sanitizeText } from '@/lib/security/sanitize';
import { UserProfileSchema } from '@/types';

describe('OTP Helpers & Security Sanitizers', () => {
  it('normalizes valid Indian mobile formats to +91 E.164', () => {
    expect(normalizeIndianPhone('9999999999')).toBe('+919999999999');
    expect(normalizeIndianPhone('+91 98765-43210')).toBe('+919876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('+919876543210');
    expect(normalizeIndianPhone('1234567890')).toBeNull();
    expect(normalizeIndianPhone('98765')).toBeNull();
  });

  it('masks phone numbers and parses pasted OTP digits', () => {
    expect(maskPhone('+919876543210')).toBe('+91 •••••• 3210');
    expect(parseOtpPaste('Your OTP is 123456')).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(isValidOtpCode('123456')).toBe(true);
    expect(isValidOtpCode('12a456')).toBe(false);
    expect(canResendOtp(0)).toBe(true);
    expect(canResendOtp(12)).toBe(false);
    expect(isAttemptLimitReached(5)).toBe(true);
    expect(isAttemptLimitReached(2)).toBe(false);
  });

  it('sanitizes HTML tags and control characters', () => {
    expect(sanitizeText('<script>alert(1)</script>  Indore   Mandi\u0000')).toBe(
      'alert(1) Indore Mandi',
    );
    const cleaned = sanitizeRecord({ name: '<b>Ramesh</b>', crops: ['<i>Soybean</i>'] });
    expect(cleaned).toEqual({ name: 'Ramesh', crops: ['Soybean'] });
  });

  it('validates UserProfile schema with Zod', () => {
    const valid = UserProfileSchema.safeParse({
      uid: 'u1',
      phone: '+919999999999',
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
});
