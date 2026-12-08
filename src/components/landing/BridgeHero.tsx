'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { CountUpNumber } from '@/components/shared/CountUpNumber';

export function BridgeHero() {
  const { t, lowBandwidth } = useApp();
  const bridgePathRef = useRef<SVGPathElement | null>(null);
  const pulseDotRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    if (lowBandwidth) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const ctx = gsap.context(() => {
      if (bridgePathRef.current) {
        const len = bridgePathRef.current.getTotalLength();
        gsap.set(bridgePathRef.current, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(bridgePathRef.current, {
          strokeDashoffset: 0,
          duration: 1.6,
          ease: 'power3.out',
        });
      }
      if (pulseDotRef.current) {
        gsap.to(pulseDotRef.current, {
          cx: 560,
          duration: 3.2,
          repeat: -1,
          ease: 'sine.inOut',
          yoyo: true,
        });
      }
    });

    return () => ctx.revert();
  }, [lowBandwidth]);

  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-12 sm:pt-20">
      <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-agri-500/20 blur-3xl" />
      <div className="pointer-events-none absolute right-1/4 top-20 h-80 w-80 rounded-full bg-harvest-500/15 blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2">
        <motion.div
          initial={lowBandwidth ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-harvest-500/40 bg-harvest-500/15 px-3.5 py-1.5 text-xs font-bold text-harvest-600 dark:text-harvest-300">
            <Sparkles className="h-3.5 w-3.5" />
            {t.hero.badge}
          </span>

          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            <span className="bg-gradient-to-r from-agri-500 via-harvest-400 to-saffron-500 bg-clip-text text-transparent">
              MANDISETU
            </span>
            <br />
            <span>{t.tagline}</span>
          </h1>

          <p className="max-w-xl text-base opacity-85 sm:text-lg">
            Discover verified Agmarknet mandi rates, calculate true net realization after transport
            &amp; fees, get Gemini AI guidance in your language, pool harvests via FPOs, and connect
            directly with audited buyers.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/login"
              data-testid="hero-login-cta"
              className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-6 py-3.5 text-base font-extrabold text-agri-950 shadow-xl transition hover:brightness-105"
            >
              {t.hero.ctaPrimary}
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/dashboard/prices"
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/40 bg-agri-500/10 px-6 py-3.5 text-base font-bold transition hover:bg-agri-500/20"
            >
              {t.hero.ctaSecondary}
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="glass-card rounded-2xl p-3.5">
              <p className="font-display text-2xl font-extrabold text-harvest-500">
                <CountUpNumber value={10} suffix="+" />
              </p>
              <p className="text-xs opacity-75">Crops Tracked</p>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <p className="font-display text-2xl font-extrabold text-agri-500">
                <CountUpNumber value={3} />
              </p>
              <p className="text-xs opacity-75">Languages + Voice</p>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <p className="font-display text-2xl font-extrabold text-saffron-500">
                <CountUpNumber value={100} suffix="%" />
              </p>
              <p className="text-xs opacity-75">Verified vs Estimate</p>
            </div>
          </div>
        </motion.div>

        {/* Animated SVG Bridge connecting Farm Field -> Verified Mandi / Buyer */}
        <div className="glass-card relative rounded-3xl p-6 shadow-glass">
          <div className="mb-3 flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-agri-500">
              <ShieldCheck className="h-4 w-4" />
              Farm-to-Market Transparency Bridge
            </span>
            <span className="rounded-full bg-harvest-500/20 px-2.5 py-0.5 text-harvest-500">
              Live Intelligence
            </span>
          </div>

          <svg
            viewBox="0 0 680 340"
            className="h-auto w-full"
            role="img"
            aria-label="Animated bridge connecting a farmer's field to a verified mandi and FPO buyer"
          >
            <defs>
              <linearGradient id="bridgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#56a36e" />
                <stop offset="50%" stopColor="#efad40" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
              <linearGradient id="fieldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2f854d" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#0d2b1a" stopOpacity="0.9" />
              </linearGradient>
            </defs>

            {/* Sky glow */}
            <circle cx="340" cy="76" r="34" fill="#efad40" opacity="0.22" />
            <circle cx="340" cy="76" r="18" fill="#f97316" opacity="0.85" />

            {/* Left: Farm Field */}
            <rect
              x="24"
              y="210"
              width="180"
              height="96"
              rx="18"
              fill="url(#fieldGrad)"
              stroke="#56a36e"
              strokeWidth="2"
            />
            <path d="M40 246 Q114 230 188 246" stroke="#8bc39b" strokeWidth="2" fill="none" />
            <path d="M40 268 Q114 252 188 268" stroke="#8bc39b" strokeWidth="2" fill="none" />
            <text x="114" y="294" textAnchor="middle" fill="#f1f8f3" fontSize="14" fontWeight="700">
              FARMER FIELD
            </text>

            {/* Right: Verified Mandi / Buyer Hub */}
            <rect
              x="476"
              y="196"
              width="180"
              height="110"
              rx="18"
              fill="#154428"
              stroke="#efad40"
              strokeWidth="2"
            />
            <path d="M498 228 L566 204 L634 228 Z" fill="#efad40" opacity="0.85" />
            <rect
              x="520"
              y="232"
              width="92"
              height="44"
              rx="6"
              fill="#0d2b1a"
              stroke="#efad40"
              strokeWidth="1.5"
            />
            <text x="566" y="259" textAnchor="middle" fill="#efad40" fontSize="12" fontWeight="800">
              BEST NET ₹
            </text>
            <text x="566" y="294" textAnchor="middle" fill="#f1f8f3" fontSize="14" fontWeight="700">
              VERIFIED MANDI
            </text>

            {/* Connecting Setu Bridge Arch */}
            <path
              ref={bridgePathRef}
              d="M120 210 C220 90, 460 90, 560 196"
              fill="none"
              stroke="url(#bridgeGrad)"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <line
              x1="120"
              y1="210"
              x2="560"
              y2="210"
              stroke="#56a36e"
              strokeWidth="3"
              strokeDasharray="6 6"
              opacity="0.6"
            />

            {/* Moving intelligence pulse */}
            <circle ref={pulseDotRef} cx="120" cy="148" r="9" fill="#efad40" />

            {/* Midpoint Gemini + FPO pill */}
            <rect
              x="255"
              y="114"
              width="170"
              height="36"
              rx="18"
              fill="#0d2b1a"
              stroke="#efad40"
              strokeWidth="1.5"
            />
            <text x="340" y="137" textAnchor="middle" fill="#fdf2d6" fontSize="12" fontWeight="700">
              Gemini AI + FPO Pool
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
}
