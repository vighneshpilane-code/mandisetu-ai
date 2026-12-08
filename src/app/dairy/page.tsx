'use client';

import Link from 'next/link';
import { ArrowLeft, CalendarRange, Milk, Sprout } from 'lucide-react';
import { DairyModeStudio } from '@/components/dairy/DairyModeStudio';
import { LanguageVoiceBar } from '@/components/shared/LanguageVoiceBar';

export default function PublicDairyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <header className="print:hidden sticky top-0 z-40 border-b border-sky-500/25 bg-[#122636]/95 text-[#f6f8f5] backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1.5 text-xs font-bold hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Home
            </Link>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-emerald-400 text-[#0f172a]">
                <Milk className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold">MANDISETU • Dairy Mode</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/finance"
              className="touch-target inline-flex items-center gap-1.5 rounded-full border border-[#e0a526]/40 bg-[#e0a526]/20 px-3.5 py-2 text-xs font-bold text-[#f6f8f5] hover:bg-[#e0a526]/30"
            >
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
              Year Finance
            </Link>
            <Link
              href="/crop-guide"
              className="touch-target inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-2 text-xs font-bold text-[#f6f8f5] hover:bg-white/10"
            >
              <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
              Crop Guide
            </Link>
            <LanguageVoiceBar darkSurface />
            <Link
              href="/login"
              className="touch-target inline-flex items-center rounded-full bg-[#e0a526] px-4 py-2 text-xs font-extrabold text-[#1d1611]"
            >
              Sign in with Google
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <DairyModeStudio />
      </main>
    </div>
  );
}
