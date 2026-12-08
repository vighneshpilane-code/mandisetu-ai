'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, KeyRound, Phone, ShieldCheck, Sprout } from 'lucide-react';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import {
  createInvisibleRecaptcha,
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
  sendFirebaseOtp,
} from '@/lib/auth/firebase-client';
import {
  canResendOtp,
  isAttemptLimitReached,
  isValidOtpCode,
  JUDGE_TEST_OTP,
  JUDGE_TEST_PHONE,
  maskPhone,
  MAX_OTP_ATTEMPTS,
  normalizeIndianPhone,
  OTP_RESEND_SECONDS,
} from '@/lib/auth/otp-helpers';
import { OtpInput } from '@/components/auth/OtpInput';
import { useApp } from '@/components/providers/AppProvider';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';
import type { SupportedLanguage, UserProfile, UserRole } from '@/types';

type Step = 'phone' | 'otp' | 'onboarding';

export function PhoneLoginForm() {
  const searchParams = useSearchParams();
  const { setUser, language, setLanguage } = useApp();

  const [step, setStep] = useState<Step>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [normalizedPhone, setNormalizedPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(6).fill(''));
  const [resendTimer, setResendTimer] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'firebase' | 'sms-otp'>('sms-otp');
  const [verifiedToken, setVerifiedToken] = useState<string>('');

  // Onboarding fields
  const [name, setName] = useState('Ramesh Patidar');
  const [role, setRole] = useState<UserRole>('farmer');
  const [stateName, setStateName] = useState<string>(DEMO_STATES[0]);
  const [district, setDistrict] = useState('Nashik');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['Soybean', 'Onion']);

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const firebaseReady = isFirebaseClientConfigured();

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    const e164 = normalizeIndianPhone(phoneInput);
    if (!e164) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }

    setLoading(true);
    try {
      const auth = getFirebaseClientAuth();
      if (firebaseReady && auth) {
        if (!recaptchaRef.current) {
          recaptchaRef.current = createInvisibleRecaptcha('recaptcha-container', auth);
        }
        confirmationRef.current = await sendFirebaseOtp(auth, e164, recaptchaRef.current);
        setAuthMode('firebase');
      } else {
        const res = await fetch('/api/auth/otp/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: e164 }),
        });
        const sendData = (await res.json()) as { error?: { message: string } };
        if (!res.ok) {
          throw new Error(sendData.error?.message || 'Could not send OTP.');
        }
        setAuthMode('sms-otp');
      }
      setNormalizedPhone(e164);
      setOtpDigits(Array(6).fill(''));
      setAttempts(0);
      setResendTimer(OTP_RESEND_SECONDS);
      setStep('otp');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send OTP. Check phone number or reCAPTCHA settings.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isAttemptLimitReached(attempts)) {
      setError('Maximum OTP attempts reached. Please request a new OTP.');
      return;
    }

    const code = otpDigits.join('');
    if (!isValidOtpCode(code)) {
      setError('Please enter all 6 digits of the OTP.');
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'firebase' && confirmationRef.current) {
        const cred = await confirmationRef.current.confirm(code);
        const idToken = await cred.user.getIdToken();
        setVerifiedToken(idToken);

        const res = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'firebase',
            idToken,
            phone: normalizedPhone,
          }),
        });
        const data = (await res.json()) as {
          needsOnboarding?: boolean;
          user?: UserProfile;
          error?: { message: string };
        };
        if (!res.ok) {
          setAttempts((a) => a + 1);
          throw new Error(data.error?.message || 'OTP verification failed.');
        }
        if (data.needsOnboarding) {
          setStep('onboarding');
        } else if (data.user) {
          setUser(data.user);
          setLanguage(data.user.language);
          const nextUrl = searchParams.get('next') || '/dashboard';
          window.location.assign(nextUrl);
        }
      } else {
        const res = await fetch('/api/auth/otp/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: normalizedPhone,
            code,
          }),
        });
        const data = (await res.json()) as {
          needsOnboarding?: boolean;
          onboardingToken?: string;
          user?: UserProfile;
          error?: { message: string };
        };
        if (!res.ok) {
          setAttempts((a) => a + 1);
          throw new Error(data.error?.message || 'OTP verification failed.');
        }
        if (data.needsOnboarding && data.onboardingToken) {
          setVerifiedToken(data.onboardingToken);
          setStep('onboarding');
        } else if (data.user) {
          setUser(data.user);
          setLanguage(data.user.language);
          const nextUrl = searchParams.get('next') || '/dashboard';
          window.location.assign(nextUrl);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedCrops.length === 0) {
      setError('Select at least one primary crop.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: authMode,
          idToken: authMode === 'firebase' ? verifiedToken : undefined,
          onboardingToken: authMode === 'sms-otp' ? verifiedToken : undefined,
          phone: normalizedPhone,
          profile: {
            name,
            role,
            language,
            state: stateName,
            district,
            primaryCrops: selectedCrops,
          },
        }),
      });

      const data = (await res.json()) as {
        user?: UserProfile;
        error?: { message: string };
      };

      if (!res.ok || !data.user) {
        throw new Error(data.error?.message || 'Could not save profile.');
      }

      setUser(data.user);
      const nextUrl = searchParams.get('next') || '/dashboard';
      window.location.assign(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profile setup failed.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCrop = (crop: string) => {
    setSelectedCrops((prev) =>
      prev.includes(crop) ? prev.filter((c) => c !== crop) : [...prev, crop],
    );
  };

  const fillJudgeDemo = () => {
    setPhoneInput(JUDGE_TEST_PHONE.replace('+91', ''));
    setError(null);
  };

  return (
    <div className="glass-card mx-auto w-full max-w-lg rounded-3xl p-6 shadow-glass sm:p-8">
      <div id="recaptcha-container" />

      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-agri-600 to-harvest-500 text-white shadow">
          <Sprout className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-extrabold">MANDISETU Login</h1>
          <p className="text-xs opacity-75">
            {firebaseReady
              ? 'Secured by Firebase Phone Auth + Invisible reCAPTCHA'
              : 'Judge Demo OTP Mode active (Firebase Test Number compatible)'}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {step === 'phone' && (
        <form onSubmit={handleSendOtp} className="space-y-5">
          <div>
            <label htmlFor="phone-input" className="block text-sm font-semibold">
              Mobile Number (+91 India)
            </label>
            <div className="mt-2 flex items-center rounded-2xl border border-agri-500/35 bg-white/80 px-4 py-1 dark:bg-agri-950/60">
              <Phone className="mr-2 h-4 w-4 text-agri-500" aria-hidden="true" />
              <span className="mr-2 font-bold text-agri-600 dark:text-agri-300">+91</span>
              <input
                id="phone-input"
                type="tel"
                inputMode="numeric"
                maxLength={14}
                required
                placeholder="98765 43210"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                data-testid="phone-input"
                className="h-12 w-full bg-transparent text-base font-semibold outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            data-testid="send-otp-btn"
            className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-agri-700 px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:from-agri-500 hover:to-agri-600 disabled:opacity-60"
          >
            <span>{loading ? 'Sending OTP…' : 'Send 6-Digit OTP'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>

          <div className="rounded-2xl border border-harvest-500/30 bg-harvest-500/10 p-4 text-xs">
            <p className="font-bold text-harvest-700 dark:text-harvest-300">
              Hackathon Judge Test Credentials
            </p>
            <p className="mt-1 opacity-85">
              Phone: <code>+91 9999999999</code> • Test OTP: <code>{JUDGE_TEST_OTP}</code>
            </p>
            <button
              type="button"
              onClick={fillJudgeDemo}
              data-testid="fill-demo-phone-btn"
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-harvest-500 px-3 py-1.5 font-bold text-agri-950 transition hover:bg-harvest-400"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Use Judge Test Number
            </button>
          </div>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div className="text-center">
            <p className="text-sm opacity-80">
              Enter the 6-digit OTP sent to{' '}
              <span className="font-bold text-agri-600 dark:text-agri-300">
                {maskPhone(normalizedPhone)}
              </span>
            </p>
            {authMode === 'sms-otp' && normalizedPhone === JUDGE_TEST_PHONE && (
              <p className="mt-1 text-xs font-semibold text-harvest-600 dark:text-harvest-300">
                Judge Test OTP: {JUDGE_TEST_OTP}
              </p>
            )}
          </div>

          <OtpInput
            digits={otpDigits}
            onChange={setOtpDigits}
            disabled={loading || isAttemptLimitReached(attempts)}
          />

          <div className="flex items-center justify-between text-xs">
            <span className="opacity-75">
              Attempts: {attempts}/{MAX_OTP_ATTEMPTS}
            </span>
            <button
              type="button"
              disabled={!canResendOtp(resendTimer) || loading}
              onClick={() => void handleSendOtp()}
              className="font-bold text-harvest-600 disabled:opacity-50 dark:text-harvest-300"
            >
              {canResendOtp(resendTimer) ? 'Resend OTP' : `Resend in ${resendTimer}s`}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || isAttemptLimitReached(attempts)}
            data-testid="verify-otp-btn"
            className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-agri-700 px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:from-agri-500 hover:to-agri-600 disabled:opacity-60"
          >
            <ShieldCheck className="h-5 w-5" />
            <span>{loading ? 'Verifying…' : 'Verify OTP & Continue'}</span>
          </button>

          <button
            type="button"
            onClick={() => setStep('phone')}
            className="w-full text-center text-xs font-semibold opacity-75 hover:opacity-100"
          >
            Change mobile number
          </button>
        </form>
      )}

      {step === 'onboarding' && (
        <form onSubmit={handleCompleteOnboarding} className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-agri-500/15 px-3 py-2 text-xs font-semibold text-agri-700 dark:text-agri-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>Mobile {maskPhone(normalizedPhone)} verified! Set up your profile.</span>
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-bold uppercase tracking-wider"
            >
              Full Name / FPO Name
            </label>
            <input
              id="profile-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="onboarding-name"
              className="mt-1 h-12 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm font-semibold dark:bg-agri-950/60"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['farmer', 'fpo', 'buyer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                data-testid={`role-${r}`}
                className={`touch-target rounded-xl border px-3 py-2.5 text-xs font-bold uppercase transition ${
                  role === r
                    ? 'border-harvest-500 bg-harvest-500 text-agri-950 shadow'
                    : 'border-agri-500/25 bg-agri-500/10'
                }`}
              >
                {r === 'fpo' ? 'FPO Admin' : r}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-state"
                className="block text-xs font-bold uppercase tracking-wider"
              >
                State
              </label>
              <select
                id="profile-state"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm font-semibold dark:bg-agri-950/60"
              >
                {DEMO_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="profile-district"
                className="block text-xs font-bold uppercase tracking-wider"
              >
                District
              </label>
              <input
                id="profile-district"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 h-12 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm font-semibold dark:bg-agri-950/60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-lang"
              className="block text-xs font-bold uppercase tracking-wider"
            >
              Preferred Language
            </label>
            <select
              id="profile-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="mt-1 h-12 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm font-semibold dark:bg-agri-950/60"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider">Primary Crops</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMO_COMMODITIES.slice(0, 6).map((crop) => {
                const active = selectedCrops.includes(crop);
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => toggleCrop(crop)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-agri-500 bg-agri-600 text-white'
                        : 'border-agri-500/25 bg-agri-500/10'
                    }`}
                  >
                    {crop}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            data-testid="complete-onboarding-btn"
            className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-6 py-3.5 text-base font-extrabold text-agri-950 shadow-lg"
          >
            {loading ? 'Creating Profile…' : 'Enter MANDISETU Dashboard'}
          </button>
        </form>
      )}
    </div>
  );
}
