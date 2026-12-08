'use client';

import { Globe, Volume2, VolumeX, Wifi } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { speakText, stopSpeaking } from '@/lib/i18n/speech';
import type { SupportedLanguage } from '@/types';

const LANG_OPTIONS: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मरा' },
];

export function LanguageVoiceBar({
  readAloudSummary,
  darkSurface = false,
}: {
  readAloudSummary?: string;
  darkSurface?: boolean;
}) {
  const { language, setLanguage, lowBandwidth, setLowBandwidth, t } = useApp();
  const [speaking, setSpeaking] = useState(false);

  const handleReadAloud = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = readAloudSummary || `${t.brand}. ${t.tagline} ${t.simpleMode.subtitle}`;
    const ok = speakText(text, language, () => setSpeaking(false));
    if (ok) setSpeaking(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className="inline-flex items-center rounded-xl border border-agri-500/25 bg-agri-500/10 p-1"
        role="group"
        aria-label="Language switcher"
      >
        <Globe className="mx-1.5 h-4 w-4 text-agri-500" aria-hidden="true" />
        {LANG_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLanguage(opt.code)}
            data-testid={`lang-btn-${opt.code}`}
            className={`min-h-[36px] rounded-lg px-2.5 text-xs font-bold transition ${
              language === opt.code
                ? 'bg-agri-600 text-white shadow'
                : darkSurface
                  ? 'text-[#e3ebe4] hover:bg-white/10'
                  : 'text-agri-800 hover:bg-agri-500/15 dark:text-agri-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={handleReadAloud}
        className={`touch-target inline-flex items-center gap-1.5 rounded-xl border border-harvest-500/35 bg-harvest-500/15 px-3 py-2 text-xs font-semibold transition hover:bg-harvest-500/25 ${
          darkSurface ? 'text-[#fdf2d6]' : 'text-harvest-700 dark:text-harvest-200'
        }`}
        aria-label={speaking ? t.voice.stopReading : t.voice.readAloud}
      >
        {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        <span>{speaking ? t.voice.stopReading : t.voice.readAloud}</span>
      </button>

      <button
        type="button"
        onClick={() => setLowBandwidth(!lowBandwidth)}
        aria-pressed={lowBandwidth}
        title="Low-bandwidth mode disables heavy animations"
        className={`touch-target inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
          lowBandwidth
            ? 'border-saffron-500 bg-saffron-500/20 text-saffron-300'
            : darkSurface
              ? 'border-white/20 bg-white/10 text-[#e3ebe4]'
              : 'border-agri-500/25 bg-agri-500/10 text-agri-700 dark:text-agri-200'
        }`}
      >
        <Wifi className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{lowBandwidth ? 'Lite: ON' : 'Lite Mode'}</span>
      </button>
    </div>
  );
}
