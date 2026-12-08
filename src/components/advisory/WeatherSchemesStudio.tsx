'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CloudRain,
  ExternalLink,
  Landmark,
  ShieldAlert,
  ThermometerSun,
  Wind,
} from 'lucide-react';
import { AGRI_WEATHER_DISTRICTS, GOVT_AGRI_SCHEMES } from '@/lib/data/weather';
import type { AgriWeatherResponse } from '@/types';

const SYMPTOM_GUIDES = [
  {
    id: 'leaf-spot',
    symptom: 'Yellow/brown concentric spots on Soybean or Onion leaves',
    possibleCause: 'Possible Alternaria / Purple Blotch or Rust under high humidity',
    firstStep:
      'Remove heavily infected lower leaves, avoid overhead irrigation, and check morning dew drainage.',
  },
  {
    id: 'wilt-root',
    symptom: 'Sudden midday wilting despite moist soil (Tur / Gram / Tomato)',
    possibleCause: 'Possible Fusarium Wilt or Root Rot in waterlogged patches',
    firstStep:
      'Inspect collar region for browning and do not flood-irrigate affected patches until tested.',
  },
  {
    id: 'sucking-pest',
    symptom: 'Leaf curling, sticky honeydew, or silver streaks (Chilli / Cotton / Okra)',
    possibleCause: 'Possible Thrips, Aphids, or Whitefly vector pressure',
    firstStep:
      'Install yellow/blue sticky traps (15/acre) and count pests per leaf before selecting spray.',
  },
];

export function WeatherSchemesStudio() {
  const [district, setDistrict] = useState('Nashik');
  const [weather, setWeather] = useState<AgriWeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [symptomId, setSymptomId] = useState(SYMPTOM_GUIDES[0]!.id);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/weather?district=${encodeURIComponent(district)}`)
      .then((r) => r.json())
      .then((d: AgriWeatherResponse) => setWeather(d))
      .catch(() =>
        setWeather({
          district,
          latitude: 19.99,
          longitude: 73.78,
          source: 'Offline fallback',
          fetchedAt: new Date().toISOString(),
          isLive: false,
          fallbackReason: 'Network unavailable — live weather cannot be loaded offline.',
          current: null,
          daily: [],
        }),
      )
      .finally(() => setLoading(false));
  }, [district]);

  const activeSymptom = SYMPTOM_GUIDES.find((s) => s.id === symptomId) ?? SYMPTOM_GUIDES[0]!;

  return (
    <div className="space-y-6" data-testid="weather-schemes-studio">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          Live Agri Weather, Disease Triage &amp; Government Schemes
        </h1>
        <p className="text-sm opacity-75">
          Real Open-Meteo district forecasts for spray &amp; harvest planning, cautious symptom
          triage, and official .gov.in farmer welfare portals.
        </p>
      </div>

      {/* Live Weather Panel */}
      <section className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
              {weather?.isLive ? 'Live Open-Meteo Forecast' : 'Weather Service Status'}
            </span>
            <h2 className="mt-2 font-display text-xl font-extrabold">
              5-Day District Spray &amp; Harvest Weather
            </h2>
          </div>

          <label className="text-xs font-bold">
            Select District Hub
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              data-testid="weather-district-select"
              className="mt-1 block h-11 rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
            >
              {AGRI_WEATHER_DISTRICTS.map((d) => (
                <option key={d.district} value={d.district}>
                  {d.district} ({d.state})
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <p className="text-sm opacity-75">Fetching live Open-Meteo weather…</p>
        ) : weather?.isLive && weather.current ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-amber-500/15 p-4">
                <p className="inline-flex items-center gap-1 text-xs font-semibold opacity-80">
                  <ThermometerSun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  Temperature
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold">
                  {weather.current.tempC}°C
                </p>
              </div>
              <div className="rounded-2xl bg-sky-500/15 p-4">
                <p className="inline-flex items-center gap-1 text-xs font-semibold opacity-80">
                  <Wind className="h-4 w-4 text-sky-500" aria-hidden="true" />
                  Wind Speed
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold">
                  {weather.current.windKmh} km/h
                </p>
              </div>
              <div className="rounded-2xl bg-cyan-500/15 p-4">
                <p className="inline-flex items-center gap-1 text-xs font-semibold opacity-80">
                  <CloudRain className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  Rainfall
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold">
                  {weather.current.rainMm} mm
                </p>
              </div>
              <div className="rounded-2xl bg-agri-500/15 p-4 text-xs">
                <p className="font-bold text-agri-700 dark:text-agri-300">Field Advisory</p>
                <p className="mt-1 font-medium">{weather.current.advisory}</p>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-5">
              {weather.daily.map((day) => (
                <div key={day.date} className="rounded-2xl bg-agri-500/10 p-3 text-xs">
                  <p className="font-bold">{day.date}</p>
                  <p className="mt-1">
                    {day.tempMinC}° – <strong>{day.tempMaxC}°C</strong>
                  </p>
                  <p className="opacity-75">
                    Rain: {day.rainMm}mm • Wind: {day.windKmh} km/h
                  </p>
                </div>
              ))}
            </div>
            <p className="text-[11px] opacity-70">Source: {weather.source}</p>
          </div>
        ) : (
          <div
            role="status"
            className="flex items-start gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/15 p-4 text-xs font-medium"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span>
              {weather?.fallbackReason ||
                'Live weather unavailable right now. MANDISETU never fabricates forecast numbers.'}
            </span>
          </div>
        )}
      </section>

      {/* Crop Disease Symptom Check + Uncertainty Warning */}
      <section className="glass-card rounded-3xl border border-amber-500/35 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-extrabold">
            <ShieldAlert className="h-5 w-5 text-amber-500" aria-hidden="true" />
            Preliminary Crop Symptom Triage (Non-Diagnostic)
          </h2>
          <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
            Verify with Local KVK Officer
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {SYMPTOM_GUIDES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSymptomId(s.id)}
              className={`touch-target rounded-xl border px-3.5 py-2 text-left text-xs font-bold transition ${
                symptomId === s.id
                  ? 'border-amber-500 bg-amber-500 text-agri-950'
                  : 'border-agri-500/25 bg-agri-500/10'
              }`}
            >
              {s.symptom.split('(')[0]}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-agri-500/10 p-4 text-xs space-y-2">
          <p className="font-bold">Observed Symptom: {activeSymptom.symptom}</p>
          <p>
            <strong>Tentative Possibility:</strong> {activeSymptom.possibleCause}
          </p>
          <p>
            <strong>Safe Initial Field Action:</strong> {activeSymptom.firstStep}
          </p>
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 font-semibold">
            Uncertainty Warning: Visual symptom matching is an estimate only and cannot confirm
            pathogen species. Confirm dosage and diagnosis with your local Krishi Vigyan Kendra
            (KVK) or state Agriculture Officer before chemical application.
          </p>
        </div>
      </section>

      {/* Official Government Schemes */}
      <section className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="inline-flex items-center gap-2 font-display text-xl font-extrabold">
          <Landmark className="h-5 w-5 text-harvest-500" aria-hidden="true" />
          Official Indian Government Farmer Schemes (.gov.in)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GOVT_AGRI_SCHEMES.map((scheme) => (
            <div
              key={scheme.id}
              className="flex flex-col justify-between rounded-2xl border border-agri-500/20 bg-agri-500/5 p-4 text-xs space-y-3"
            >
              <div>
                <p className="text-[11px] font-bold opacity-70">{scheme.ministry}</p>
                <h3 className="mt-1 font-display text-base font-extrabold">{scheme.name}</h3>
                <p className="mt-2 font-semibold text-agri-700 dark:text-agri-300">
                  {scheme.benefit}
                </p>
                <p className="mt-1 opacity-80">Eligibility: {scheme.eligibility}</p>
              </div>
              <a
                href={scheme.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-sky-600 hover:underline dark:text-sky-300"
              >
                Visit Official Portal
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
