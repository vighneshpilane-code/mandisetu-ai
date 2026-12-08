'use client';

import Link from 'next/link';
import { CalendarRange, Milk, Moon, Sprout, Sun } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { LanguageVoiceBar } from '@/components/shared/LanguageVoiceBar';
import { LiveTicker } from '@/components/landing/LiveTicker';
import { OneSeasonLanding } from '@/components/landing/OneSeasonLanding';

export default function LandingPage() {
  const { theme, toggleTheme, t } = useApp();

  return (
    <div className="min-h-screen bg-[#4a3426]">
      <header className="sticky top-0 z-40 border-b border-[#e3ebe4]/20 bg-[#322117]/90 text-[#f6f8f5] backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6fae3d] to-[#e0a526] text-[#1d1611] shadow">
              <Sprout className="h-5 w-5" />
            </span>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight">MANDISETU</span>
              <p className="hidden text-[11px] text-[#e3ebe4]/80 sm:block">{t.tagline}</p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/crop-guide"
              data-testid="nav-crop-guide"
              className="touch-target inline-flex items-center rounded-full border border-[#e3ebe4]/30 bg-white/10 px-3.5 py-2 text-xs font-bold text-[#f6f8f5] hover:bg-white/20"
            >
              Crop Guide &amp; QR
            </Link>
            <Link
              href="/finance"
              data-testid="nav-year-finance"
              className="touch-target inline-flex items-center gap-1.5 rounded-full border border-[#e0a526]/45 bg-[#e0a526]/15 px-3.5 py-2 text-xs font-bold text-[#f6f8f5] hover:bg-[#e0a526]/25"
            >
              <CalendarRange className="h-3.5 w-3.5 text-[#e0a526]" aria-hidden="true" />
              Year Finance
            </Link>
            <Link
              href="/dairy"
              data-testid="nav-dairy-mode"
              className="touch-target inline-flex items-center gap-1.5 rounded-full border border-sky-400/45 bg-sky-500/20 px-3.5 py-2 text-xs font-bold text-[#f6f8f5] hover:bg-sky-500/30"
            >
              <Milk className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Dairy Mode
            </Link>
            <LanguageVoiceBar darkSurface />
            <button
              type="button"
              onClick={toggleTheme}
              className="touch-target rounded-xl border border-[#e3ebe4]/25 bg-white/10 p-2.5"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#e0a526]" />
              ) : (
                <Moon className="h-4 w-4 text-[#e3ebe4]" />
              )}
            </button>
            <Link
              href="/login"
              className="touch-target inline-flex items-center rounded-full bg-[#e0a526] px-4 py-2 text-xs font-extrabold text-[#1d1611] shadow hover:brightness-105"
            >
              {t.nav.login}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <LiveTicker />
        <OneSeasonLanding />
      </main>

      <footer className="border-t border-[#e3ebe4]/15 bg-[#322117] px-4 py-8 text-center text-xs text-[#e3ebe4]">
        <p className="font-bold">
          MANDISETU • PromptWars x HackAegis (Google for Developers, H2S) • PS2: Transparent Markets
          &amp; Collective Selling
        </p>
        <p className="mt-1 opacity-80">
          Verified Market Data sourced from Agmarknet schema. AI &amp; net realization projections
          are estimates only and not guaranteed.
        </p>
      </footer>
    </div>
  );
}
