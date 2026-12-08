'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { SupportedLanguage, UserProfile } from '@/types';
import { getTranslations, type TranslationBundle } from '@/lib/i18n';

export type UiMode = 'simple' | 'advanced';
export type ThemeMode = 'dark' | 'light';

interface AppContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationBundle;
  uiMode: UiMode;
  setUiMode: (mode: UiMode) => void;
  dairyMode: boolean;
  setDairyMode: (v: boolean) => void;
  lowBandwidth: boolean;
  setLowBandwidth: (v: boolean) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  refreshSession: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const [uiMode, setUiModeState] = useState<UiMode>('advanced');
  const [dairyMode, setDairyModeState] = useState(false);
  const [lowBandwidth, setLowBandwidthState] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [user, setUser] = useState<UserProfile | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { user?: UserProfile };
        if (data.user) {
          setUser(data.user);
          const storedLang = window.localStorage.getItem('mandisetu_lang');
          if (!storedLang) {
            setLanguageState(data.user.language);
          }
        }
      }
    } catch {
      // Ignore offline fetch failures
    }
  }, []);

  useEffect(() => {
    const savedLang = window.localStorage.getItem('mandisetu_lang') as SupportedLanguage | null;
    if (savedLang && ['en', 'hi', 'mr'].includes(savedLang)) {
      setLanguageState(savedLang);
    }
    const savedMode = window.localStorage.getItem('mandisetu_ui_mode') as UiMode | null;
    if (savedMode === 'simple' || savedMode === 'advanced') {
      setUiModeState(savedMode);
    }
    const savedDairyMode = window.localStorage.getItem('mandisetu_dairy_mode') === 'true';
    setDairyModeState(savedDairyMode);
    const savedTheme = window.localStorage.getItem('mandisetu_theme') as ThemeMode | null;
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    const savedLowBw = window.localStorage.getItem('mandisetu_low_bw') === 'true';
    setLowBandwidthState(savedLowBw);

    void refreshSession();

    if ('caches' in window) {
      caches.delete('mandisetu-offline-v1').catch(() => undefined);
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update())
        .catch(() => undefined);
    }
  }, [refreshSession]);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    window.localStorage.setItem('mandisetu_lang', lang);
    if (user) {
      void fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: lang }),
      }).catch(() => undefined);
    }
  };

  const setUiMode = (mode: UiMode) => {
    setUiModeState(mode);
    window.localStorage.setItem('mandisetu_ui_mode', mode);
  };

  const setDairyMode = (v: boolean) => {
    setDairyModeState(v);
    window.localStorage.setItem('mandisetu_dairy_mode', String(v));
  };

  const setLowBandwidth = (v: boolean) => {
    setLowBandwidthState(v);
    window.localStorage.setItem('mandisetu_low_bw', String(v));
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    window.localStorage.setItem('mandisetu_theme', next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        t: getTranslations(language),
        uiMode,
        setUiMode,
        dairyMode,
        setDairyMode,
        lowBandwidth,
        setLowBandwidth,
        theme,
        toggleTheme,
        user,
        setUser,
        refreshSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
