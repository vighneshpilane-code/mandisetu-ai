export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 30;
export const MAX_OTP_ATTEMPTS = 5;

export const JUDGE_TEST_PHONE = '+919999999999';
export const JUDGE_TEST_OTP = '123456';

/**
 * Normalizes an Indian mobile number to E.164 (+91XXXXXXXXXX).
 * Accepts 10-digit numbers starting with 6-9, 0-prefixed, or +91/91-prefixed numbers.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');

  let localTen = '';
  if (digits.length === 10) {
    localTen = digits;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    localTen = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    localTen = digits.slice(2);
  } else {
    return null;
  }

  if (!/^[6-9]\d{9}$/.test(localTen)) {
    return null;
  }

  return `+91${localTen}`;
}

export function maskPhone(e164Phone: string): string {
  const normalized = normalizeIndianPhone(e164Phone);
  if (!normalized) return '+91 •••••• ••••';
  return `+91 •••••• ${normalized.slice(-4)}`;
}

export function isValidOtpCode(code: string): boolean {
  return /^\d{6}$/.test(code.trim());
}

export function parseOtpPaste(raw: string): string[] {
  const digits = raw.replace(/\D/g, '').slice(0, OTP_LENGTH).split('');
  return Array.from({ length: OTP_LENGTH }, (_, idx) => digits[idx] ?? '');
}

export function canResendOtp(secondsLeft: number): boolean {
  return secondsLeft <= 0;
}

export function isAttemptLimitReached(attempts: number, max = MAX_OTP_ATTEMPTS): boolean {
  return attempts >= max;
}
