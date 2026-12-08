'use client';

import { useEffect, useRef } from 'react';
import { OTP_LENGTH, parseOtpPaste } from '@/lib/auth/otp-helpers';

export function OtpInput({
  digits,
  onChange,
  disabled,
}: {
  digits: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // WebOTP API auto-read support on compatible mobile browsers
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('OTPCredential' in window)) return;
    const ac = new AbortController();

    navigator.credentials
      .get({
        otp: { transport: ['sms'] },
        signal: ac.signal,
      } as CredentialRequestOptions)
      .then((cred) => {
        const otpCred = cred as { code?: string } | null;
        if (otpCred?.code) {
          onChange(parseOtpPaste(otpCred.code));
        }
      })
      .catch(() => undefined);

    return () => ac.abort();
  }, [onChange]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length > 1) {
      const pasted = parseOtpPaste(clean);
      onChange(pasted);
      const nextFocus = Math.min(OTP_LENGTH - 1, clean.length);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    onChange(next);

    if (clean && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text');
    const parsed = parseOtpPaste(text);
    onChange(parsed);
    const filled = parsed.filter(Boolean).length;
    inputRefs.current[Math.min(OTP_LENGTH - 1, filled)]?.focus();
  };

  return (
    <div
      className="flex items-center justify-center gap-2 sm:gap-3"
      role="group"
      aria-label="6-digit OTP input"
    >
      {Array.from({ length: OTP_LENGTH }).map((_, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          value={digits[idx] ?? ''}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          aria-label={`OTP digit ${idx + 1}`}
          data-testid={`otp-digit-${idx}`}
          className="h-14 w-11 rounded-xl border border-agri-500/35 bg-white/80 text-center font-display text-xl font-bold text-agri-950 outline-none transition focus:border-harvest-500 focus:ring-2 focus:ring-harvest-500/30 disabled:opacity-50 dark:bg-agri-950/70 dark:text-white sm:w-12"
        />
      ))}
    </div>
  );
}
