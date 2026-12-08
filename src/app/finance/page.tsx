'use client';

import Link from 'next/link';
import { ArrowLeft, CalendarRange, Milk, Sprout } from 'lucide-react';
import { AnnualFinanceStudio } from '@/components/finance/AnnualFinanceStudio';
import { LanguageVoiceBar } from '@/components/shared/LanguageVoiceBar';

export default function PublicFinancePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <header className="print:hidden sticky top-0 z-40 border-b border-agri-500/20 bg-[#322117]/95 text-[#f6f8f5] backdrop-blur-lg">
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
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6fae3d] to-[#e0a526] text-[#1d1611]">
                <CalendarRange className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold">
                MANDISETU • Farmer Finance of the Year
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dairy"
              className="touch-target inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/20 px-3.5 py-2 text-xs font-bold text-[#f6f8f5] hover:bg-sky-500/30"
            >
              <Milk className="h-3.5 w-3.5" aria-hidden="true" />
              Dairy Mode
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
        <AnnualFinanceStudio />
      </main>
    </div>
  );
}
