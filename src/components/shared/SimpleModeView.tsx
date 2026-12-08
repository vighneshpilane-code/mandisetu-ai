'use client';

import Link from 'next/link';
import {
  BarChart3,
  Calculator,
  CalendarRange,
  Mic,
  Milk,
  PackageCheck,
  Users,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { speakText, startVoiceRecognition } from '@/lib/i18n/speech';
import { useRouter } from 'next/navigation';

export function SimpleModeView() {
  const { t, language } = useApp();
  const router = useRouter();
  const [listening, setListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const cards = [
    {
      href: '/dashboard/prices',
      title: t.simpleMode.checkPrice,
      desc: t.simpleMode.checkPriceDesc,
      icon: BarChart3,
      gradient: 'from-agri-600 to-agri-700',
    },
    {
      href: '/dashboard/advisor',
      title: t.simpleMode.whereToSell,
      desc: t.simpleMode.whereToSellDesc,
      icon: Calculator,
      gradient: 'from-harvest-500 to-harvest-600',
    },
    {
      href: '/dashboard/pools',
      title: t.simpleMode.joinGroup,
      desc: t.simpleMode.joinGroupDesc,
      icon: Users,
      gradient: 'from-saffron-500 to-saffron-600',
    },
    {
      href: '/dashboard/orders',
      title: t.simpleMode.myOrders,
      desc: t.simpleMode.myOrdersDesc,
      icon: PackageCheck,
      gradient: 'from-emerald-600 to-teal-700',
    },
    {
      href: '/dashboard/finance',
      title: t.nav.finance,
      desc: 'Track annual crop + dairy income, costs & profit (Apr–Mar)',
      icon: CalendarRange,
      gradient: 'from-amber-600 to-orange-700',
    },
    {
      href: '/dashboard/dairy',
      title: t.nav.dairy,
      desc: 'Calculate Fat/SNF milk payout, herd yield & fodder ration',
      icon: Milk,
      gradient: 'from-sky-600 to-indigo-700',
    },
  ];

  const handleVoiceAction = () => {
    setListening(true);
    setVoiceFeedback(null);
    const stop = startVoiceRecognition(
      language,
      (transcript) => {
        setVoiceFeedback(transcript);
        const lower = transcript.toLowerCase();
        if (lower.includes('price') || lower.includes('भाव') || lower.includes('दर')) {
          router.push('/dashboard/prices');
        } else if (
          lower.includes('pool') ||
          lower.includes('group') ||
          lower.includes('समूह') ||
          lower.includes('गट')
        ) {
          router.push('/dashboard/pools');
        } else if (lower.includes('order') || lower.includes('ऑर्डर')) {
          router.push('/dashboard/orders');
        } else {
          router.push(`/dashboard/advisor?q=${encodeURIComponent(transcript)}`);
        }
      },
      () => setListening(false),
    );
    if (!stop) {
      setListening(false);
      setVoiceFeedback(t.voice.unsupported);
    }
  };

  return (
    <section className="space-y-6" data-testid="simple-mode-view">
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">{t.simpleMode.title}</h2>
            <p className="mt-1 text-sm opacity-80">{t.simpleMode.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                speakText(
                  `${t.simpleMode.title}. ${t.simpleMode.checkPrice}. ${t.simpleMode.whereToSell}. ${t.simpleMode.joinGroup}. ${t.simpleMode.myOrders}.`,
                  language,
                )
              }
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/30 bg-agri-500/15 px-4 py-3 text-sm font-bold"
            >
              <Volume2 className="h-5 w-5" />
              {t.voice.readAloud}
            </button>
            <button
              type="button"
              onClick={handleVoiceAction}
              className={`touch-target inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-lg transition ${
                listening ? 'animate-pulse bg-rose-600' : 'bg-agri-600 hover:bg-agri-500'
              }`}
            >
              <Mic className="h-5 w-5" />
              {listening ? t.voice.listening : t.voice.speakHint}
            </button>
          </div>
        </div>
        {voiceFeedback && (
          <p className="mt-3 rounded-xl bg-agri-500/10 px-4 py-2 text-sm font-medium">
            {voiceFeedback}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className={`group flex min-h-[168px] flex-col justify-between rounded-3xl bg-gradient-to-br ${card.gradient} p-7 text-white shadow-xl transition-transform hover:-translate-y-1 active:scale-[0.99]`}
            >
              <div className="flex items-center justify-between">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                  <Icon className="h-9 w-9" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                  Tap
                </span>
              </div>
              <div className="mt-4">
                <h3 className="font-display text-2xl font-extrabold">{card.title}</h3>
                <p className="mt-1 text-sm text-white/90">{card.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
