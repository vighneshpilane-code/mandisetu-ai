'use client';

import { useState } from 'react';
import { CheckCircle2, Save, ShieldCheck, UserCog } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';
import type { PublicUserRole, SupportedLanguage, UserProfile } from '@/types';

export function ProfileSettingsStudio() {
  const {
    user,
    setUser,
    language,
    setLanguage,
    uiMode,
    setUiMode,
    dairyMode,
    setDairyMode,
    lowBandwidth,
    setLowBandwidth,
  } = useApp();

  const [name, setName] = useState(user?.name || 'Ramesh Patidar');
  const [role, setRole] = useState<PublicUserRole>(
    user?.role === 'fpo' || user?.role === 'buyer' ? user.role : 'farmer',
  );
  const [stateName, setStateName] = useState(user?.state || DEMO_STATES[0]);
  const [district, setDistrict] = useState(user?.district || 'Nashik');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(
    user?.primaryCrops || ['Soybean', 'Onion'],
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleCrop = (crop: string) => {
    setSelectedCrops((prev) =>
      prev.includes(crop)
        ? prev.length > 1
          ? prev.filter((c) => c !== crop)
          : prev
        : [...prev, crop].slice(0, 10),
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSavedMsg(null);

    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          role,
          language,
          state: stateName,
          district,
          primaryCrops: selectedCrops,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        user?: UserProfile;
        error?: { message?: string };
      };
      if (!res.ok || !body.user) {
        throw new Error(body.error?.message || 'Failed to update profile.');
      }
      setUser(body.user);
      setSavedMsg('Profile & role preferences updated and re-signed in httpOnly session cookie.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="profile-settings-studio">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          Profile, Role &amp; Accessibility Settings
        </h1>
        <p className="text-sm opacity-75">
          Manage your farmer/FPO/buyer profile, preferred crops, Marathi/Hindi/English voice
          language, Lite Bandwidth mode, and Dairy workspace mode.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {savedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-agri-500/40 bg-agri-500/15 px-4 py-3 text-xs font-semibold text-agri-700 dark:text-agri-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{savedMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSaveProfile}
          className="glass-card space-y-4 rounded-3xl p-6 lg:col-span-2"
        >
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <UserCog className="h-5 w-5 text-agri-500" aria-hidden="true" />
            Account &amp; Farm Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold">
              Full Name
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="profile-name-input"
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              />
            </label>

            <label className="text-xs font-semibold">
              Account Role
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as PublicUserRole)}
                data-testid="profile-role-select"
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              >
                <option value="farmer">Farmer / Grower</option>
                <option value="fpo">FPO Leader / Co-op Admin</option>
                <option value="buyer">Verified Buyer / Processor</option>
              </select>
            </label>

            <label className="text-xs font-semibold">
              State
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              >
                {DEMO_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold">
              District
              <input
                required
                minLength={2}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              />
            </label>
          </div>

          <div>
            <p className="text-xs font-semibold">Primary Crops (up to 10)</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMO_COMMODITIES.slice(0, 12).map((crop) => {
                const active = selectedCrops.includes(crop);
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => toggleCrop(crop)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      active ? 'bg-agri-600 text-white' : 'border border-agri-500/25 bg-agri-500/10'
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
            disabled={saving}
            data-testid="save-profile-btn"
            className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-harvest-500 px-6 py-3 text-sm font-extrabold text-white shadow"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving…' : 'Save Profile & Preferences'}
          </button>
        </form>

        {/* Accessibility & Security Panel */}
        <div className="glass-card space-y-4 rounded-3xl p-6 text-xs">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <ShieldCheck className="h-5 w-5 text-harvest-500" aria-hidden="true" />
            Rural Accessibility &amp; Session
          </h2>

          <label className="block font-semibold">
            Interface &amp; Voice Language
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
            >
              <option value="en">English</option>
              <option value="mr">मराठी (Marathi-First)</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </label>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => setUiMode(uiMode === 'simple' ? 'advanced' : 'simple')}
              className="touch-target flex w-full items-center justify-between rounded-xl border border-agri-500/25 bg-agri-500/10 px-4 py-2.5 font-bold"
            >
              <span>Simple Farmer Mode</span>
              <span>{uiMode === 'simple' ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setDairyMode(!dairyMode)}
              className="touch-target flex w-full items-center justify-between rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-2.5 font-bold"
            >
              <span>Dairy Mode</span>
              <span>{dairyMode ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLowBandwidth(!lowBandwidth)}
              className="touch-target flex w-full items-center justify-between rounded-xl border border-harvest-500/25 bg-harvest-500/10 px-4 py-2.5 font-bold"
            >
              <span>Low-Bandwidth Lite Mode</span>
              <span>{lowBandwidth ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {user && (
            <div className="rounded-2xl bg-agri-500/10 p-3.5 space-y-1 opacity-85">
              <p className="font-bold">Authenticated Email</p>
              <p className="font-mono text-[11px] break-all">{user.email}</p>
              <p className="text-[11px]">Cookie: httpOnly HMAC-SHA256 signed</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
