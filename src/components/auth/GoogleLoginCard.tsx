'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Mail, ShieldCheck, Sprout } from 'lucide-react';
import {
  getFirebaseClientAuth,
  isFirebaseClientConfigured,
  signInWithGooglePopup,
} from '@/lib/auth/firebase-client';
import { useApp } from '@/components/providers/AppProvider';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';
import { sanitizeNextPath } from '@/lib/security/sanitize';
import type { SupportedLanguage, UserProfile, UserRole } from '@/types';

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    'Google OAuth popup is not configured yet (add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env.local). You can sign in directly using your Gmail / Email address below.',
  invalid_oauth_state: 'Security check failed (state mismatch). Please try signing in again.',
  missing_oauth_code: 'Google sign-in did not return an authorization code. Please try again.',
  google_auth_failed: 'Could not verify your Google account. Please try again.',
  access_denied: 'Google sign-in was cancelled.',
};

export function GoogleLoginCard({ googleOAuthEnabled = false }: { googleOAuthEnabled?: boolean }) {
  const searchParams = useSearchParams();
  const { setUser, language, setLanguage } = useApp();

  const [step, setStep] = useState<'signin' | 'onboarding'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onboardingToken, setOnboardingToken] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');

  // Onboarding profile fields
  const [name, setName] = useState('Ramesh Patidar');
  const [role, setRole] = useState<UserRole>('farmer');
  const [stateName, setStateName] = useState<string>(DEMO_STATES[0]);
  const [district, setDistrict] = useState('Nashik');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['Soybean', 'Onion']);

  const firebaseReady = isFirebaseClientConfigured();
  const oauthReady = googleOAuthEnabled || firebaseReady;

  useEffect(() => {
    const errParam = searchParams.get('error');
    if (errParam) {
      setError(ERROR_MESSAGES[errParam] || `Google sign-in error: ${errParam}`);
    }

    const tokenParam = searchParams.get('onboarding');
    const emailParam = searchParams.get('email');
    const nameParam = searchParams.get('name');
    if (tokenParam && emailParam) {
      setOnboardingToken(tokenParam);
      setVerifiedEmail(emailParam);
      if (nameParam) setName(nameParam);
      setStep('onboarding');
    }
  }, [searchParams]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid Gmail or email address (e.g. name@gmail.com).');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'email',
          email: trimmed,
        }),
      });

      const data = (await res.json()) as {
        needsOnboarding?: boolean;
        onboardingToken?: string;
        identity?: { email: string; name?: string };
        user?: UserProfile;
        error?: { message: string };
      };

      if (!res.ok) {
        throw new Error(data.error?.message || 'Sign-in failed.');
      }

      if (data.needsOnboarding && data.onboardingToken) {
        setOnboardingToken(data.onboardingToken);
        setVerifiedEmail(data.identity?.email || trimmed);
        const defaultName = trimmed.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Farmer';
        setName(defaultName.replace(/\b\w/g, (c) => c.toUpperCase()));
        setStep('onboarding');
      } else if (data.user) {
        setUser(data.user);
        setLanguage(data.user.language);
        const nextUrl = sanitizeNextPath(searchParams.get('next'), '/dashboard');
        window.location.assign(nextUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuthSignIn = async () => {
    setError(null);
    const nextUrl = sanitizeNextPath(searchParams.get('next'), '/dashboard');

    if (firebaseReady) {
      const auth = getFirebaseClientAuth();
      if (auth) {
        setLoading(true);
        try {
          const cred = await signInWithGooglePopup(auth);
          const idToken = await cred.user.getIdToken();

          const res = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: 'firebase',
              idToken,
            }),
          });
          const data = (await res.json()) as {
            needsOnboarding?: boolean;
            onboardingToken?: string;
            identity?: { email: string; name?: string };
            user?: UserProfile;
            error?: { message: string };
          };

          if (!res.ok) {
            throw new Error(data.error?.message || 'Google sign-in failed.');
          }

          if (data.needsOnboarding && data.onboardingToken) {
            setOnboardingToken(data.onboardingToken);
            setVerifiedEmail(data.identity?.email || cred.user.email || '');
            if (data.identity?.name || cred.user.displayName) {
              setName(data.identity?.name || cred.user.displayName || 'Farmer');
            }
            setStep('onboarding');
          } else if (data.user) {
            setUser(data.user);
            setLanguage(data.user.language);
            window.location.assign(nextUrl);
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Google sign-in failed.');
        } finally {
          setLoading(false);
        }
        return;
      }
    }

    setLoading(true);
    window.location.assign(`/api/auth/google?next=${encodeURIComponent(nextUrl)}`);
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
          mode: 'google-onboarding',
          onboardingToken,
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
      const nextUrl = sanitizeNextPath(searchParams.get('next'), '/dashboard');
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

  return (
    <div className="glass-card mx-auto w-full max-w-lg rounded-3xl p-6 shadow-glass sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-agri-600 to-harvest-500 text-white shadow">
            <Sprout className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-extrabold">MANDISETU Sign In</h1>
            <p className="text-xs opacity-75">
              {oauthReady
                ? 'Verified Google OAuth 2.0 active — with optional Judge Demo login'
                : 'Google OAuth unconfigured — Judge & Farmer Demo Preview active'}
            </p>
          </div>
        </div>
        <span
          data-testid="auth-mode-badge"
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
            oauthReady
              ? 'border border-agri-400/50 bg-agri-500/20 text-agri-200'
              : 'border border-harvest-400/50 bg-harvest-500/20 text-harvest-200'
          }`}
        >
          {oauthReady ? 'Google OAuth Ready' : 'DEMO Auth Mode'}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {step === 'signin' && (
        <div className="space-y-5">
          {oauthReady && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGoogleOAuthSignIn()}
                data-testid="google-signin-btn"
                className="touch-target flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-6 py-3.5 text-base font-bold text-slate-900 shadow-xl transition hover:bg-slate-100 disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.91 6.72-4.91z"
                  />
                </svg>
                <span>Continue with Google (OAuth)</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-agri-500/25" />
                <span className="mx-3 text-xs font-semibold uppercase opacity-60">
                  or demo email
                </span>
                <div className="flex-grow border-t border-agri-500/25" />
              </div>
            </>
          )}

          <form onSubmit={handleEmailSignIn} className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="email-input" className="block text-sm font-semibold">
                  Gmail / Email Address
                </label>
                <span className="rounded bg-harvest-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-harvest-700 dark:text-harvest-200">
                  DEMO LOGIN
                </span>
              </div>
              <div className="mt-2 flex items-center rounded-2xl border border-agri-500/35 bg-white/80 px-4 py-1 dark:bg-agri-950/60">
                <Mail className="mr-2.5 h-4 w-4 text-harvest-500" aria-hidden="true" />
                <input
                  id="email-input"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="yourname@gmail.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  data-testid="email-input"
                  className="h-12 w-full bg-transparent text-base font-semibold outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="email-signin-btn"
              className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-agri-700 px-6 py-3.5 text-base font-bold text-white shadow-lg transition hover:from-agri-500 hover:to-agri-600 disabled:opacity-60"
            >
              <span>{loading ? 'Signing in…' : 'Sign in with Demo Email'}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>

          {!oauthReady && (
            <div className="space-y-3 rounded-2xl border border-harvest-500/30 bg-harvest-500/10 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold uppercase tracking-wider text-harvest-700 dark:text-harvest-300">
                  DEMO / Judge Quick Access
                </span>
                <span className="rounded bg-harvest-500/25 px-2 py-0.5 text-[10px] font-bold">
                  No SMS OTP
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEmailInput('ramesh.farmer@gmail.com')}
                data-testid="fill-demo-email-btn"
                className="touch-target w-full rounded-xl bg-harvest-500 px-4 py-2.5 text-sm font-extrabold text-agri-950 transition hover:bg-harvest-400"
              >
                Use Sample Demo Gmail (ramesh.farmer@gmail.com)
              </button>
              <p className="opacity-85">
                Real Google Consent OAuth activates automatically when <code>GOOGLE_CLIENT_ID</code>{' '}
                &amp; <code>GOOGLE_CLIENT_SECRET</code> (Redirect URI:{' '}
                <code>/api/auth/google/callback</code>) are configured in production env vars.
              </p>
            </div>
          )}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs opacity-75">
            <ShieldCheck className="h-4 w-4 text-agri-500" />
            Secured with HMAC-signed httpOnly session cookies (5-day TTL)
          </p>
        </div>
      )}

      {step === 'onboarding' && (
        <form onSubmit={handleCompleteOnboarding} className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-agri-500/15 px-3 py-2 text-xs font-semibold text-agri-700 dark:text-agri-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Signed in as <strong>{verifiedEmail}</strong>! Set up your profile.
            </span>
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
