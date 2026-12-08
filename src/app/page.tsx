'use client';

import Link from 'next/link';
import { Moon, Sprout, Sun } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { LanguageVoiceBar } from '@/components/shared/LanguageVoiceBar';
import { BridgeHero } from '@/components/landing/BridgeHero';
import { LiveTicker } from '@/components/landing/LiveTicker';
import { TiltFeatureCards } from '@/components/landing/TiltFeatureCards';
import { StorytellingSection } from '@/components/landing/StorytellingSection';

export default function LandingPage() {
  const { theme, toggleTheme, t } = useApp();

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <header className="sticky top-0 z-40 border-b border-agri-500/20 bg-[var(--bg-primary)]/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-agri-600 to-harvest-500 text-white shadow">
              <Sprout className="h-5 w-5" />
            </span>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight">MANDISETU</span>
              <p className="hidden text-[11px] opacity-75 sm:block">{t.tagline}</p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageVoiceBar />
            <button
              type="button"
              onClick={toggleTheme}
              className="touch-target rounded-xl border border-agri-500/25 bg-agri-500/10 p-2.5"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-harvest-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/login"
              className="touch-target inline-flex items-center rounded-xl bg-agri-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-agri-500"
            >
              {t.nav.login}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <LiveTicker />
        <BridgeHero />
        <StorytellingSection />
        <TiltFeatureCards />
      </main>

      <footer className="border-t border-agri-500/20 px-4 py-8 text-center text-xs opacity-75">
        <p className="font-bold">
          MANDISETU • PromptWars x HackAegis (Google for Developers, H2S) • PS2: Transparent Markets
          &amp; Collective Selling
        </p>
        <p className="mt-1">
          Verified Market Data sourced from Agmarknet schema. AI &amp; net realization projections
          are estimates only and not guaranteed.
        </p>
      </footer>
    </div>
  );
}
