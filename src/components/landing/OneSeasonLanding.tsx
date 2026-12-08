'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, CheckCircle2, QrCode, ShieldAlert, Sprout, X } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { CountUpNumber } from '@/components/shared/CountUpNumber';
import { TiltFeatureCards } from '@/components/landing/TiltFeatureCards';
import { CropGuideQrStudio } from '@/components/crops/CropGuideQrStudio';

const WHATSAPP_NUMBER = '919876543210';

interface CropShowcaseItem {
  id: string;
  name: string;
  cluster: string;
  price: string;
  origin: string;
  desc: string;
  img: string;
}

const CROPS: CropShowcaseItem[] = [
  {
    id: 'onion',
    name: 'Lasalgaon Red Onion (Grade A)',
    cluster: 'Nashik Cluster • 55mm+ Export Grade',
    price: '₹2,560 / Quintal • ₹420 / 12kg Box',
    origin: 'Nashik FPO Cluster • 55mm+ Cured Bulbs',
    desc: 'Sun-cured 21 days for strong shelf life, zero sprouting, and direct FPO farm-gate traceability.',
    img: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=700&q=75',
  },
  {
    id: 'millet',
    name: 'Satara Golden Millet (Jawar & Bajra)',
    cluster: 'Satara Cluster • Rain-fed Heirloom',
    price: '₹3,450 / Quintal • ₹640 / 10kg Box',
    origin: 'Satara Dryland Co-op • Unpolished & Stone-Cleaned',
    desc: 'Rain-fed heirloom millets harvested in October, stone-cleaned without chemical bleaching.',
    img: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=75',
  },
  {
    id: 'tur',
    name: 'Latur Unpolished Tur Dal',
    cluster: 'Latur Cluster • Chakki-Milled',
    price: '₹9,920 / Quintal • ₹890 / 5kg Box',
    origin: 'Latur Pulse Collective • Zero Oil Polish',
    desc: 'Slow-milled on traditional chakkis by our women-led FPO unit in Latur for rich aroma.',
    img: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=700&q=75',
  },
];

const CALENDAR_MONTHS = [
  {
    month: 'Jan',
    season: 'Rabi',
    crop: 'Rabi Onion & Wheat',
    color: '#6fae3d',
    dark: false,
    info: 'January (Rabi Peak): Rabi Onion curing, Chana pod-fill, and Mustard bloom.',
    regionalFocus: {
      Maharashtra: 'Lasalgaon/Nashik Rabi Onion curing & Latur Gram vegetative growth.',
      'Madhya Pradesh': 'Malwa Wheat crown-root irrigation & Sagar Gram flowering.',
      'Punjab & Haryana': 'Ludhiana Wheat tillering & Karnal Mustard protection from frost.',
      'Southern India': 'Kaveri/Krishna Rabi Paddy maturity & Guntur Chilly early picking.',
    },
  },
  {
    month: 'Feb',
    season: 'Rabi',
    crop: 'Tur & Wheat',
    color: '#e0a526',
    dark: false,
    info: 'February (Rabi Maturity): Tur Dal milling & Golden Wheat grain filling.',
    regionalFocus: {
      Maharashtra: 'Latur Unpolished Tur Dal harvest & Pune Pomegranate Bahar care.',
      'Madhya Pradesh': 'Indore Malwi Wheat maturity & Neemuch Coriander/Garlic drying.',
      'Punjab & Haryana': 'Punjab Wheat milky grain stage & Aloo digging preparation.',
      'Southern India': 'Telangana Maize harvest & Tamil Nadu Groundnut pod development.',
    },
  },
  {
    month: 'Mar',
    season: 'Rabi',
    crop: 'Chana & Onion',
    color: '#e0a526',
    dark: false,
    info: 'March (Rabi Harvest): Summer Onion peak harvest & Chana bulk FPO pools.',
    regionalFocus: {
      Maharashtra: 'Nashik Red & Rangda Onion grading + Marathwada Gram procurement.',
      'Madhya Pradesh': 'Ujjain Sharbati Wheat & Vidisha/Sehore Chana mandi arrivals peak.',
      'Punjab & Haryana': 'Haryana Mustard harvesting & early Kinnow pruning.',
      'Southern India': 'Kolar Tomato Zaid nursery & Andhra Mango fruit-set care.',
    },
  },
  {
    month: 'Apr',
    season: 'Zaid',
    crop: 'Soil Rest & Zaid',
    color: '#4a3426',
    dark: true,
    info: 'April (Zaid): Deep summer ploughing, Moong sowing & storage onion curing.',
    regionalFocus: {
      Maharashtra: 'Konkan Alphonso/Banana irrigation & Nashik Chawl onion storage.',
      'Madhya Pradesh': 'Summer Moong sowing & deep summer ploughing in Indore/Ujjain.',
      'Punjab & Haryana': 'Baisakhi Wheat combine harvest & paddy stubble soil Incorporation.',
      'Southern India': 'Irrigated Summer Groundnut & Watermelon/Muskmelon dispatches.',
    },
  },
  {
    month: 'May',
    season: 'Zaid',
    crop: 'Seed Prep & Zaid',
    color: '#4a3426',
    dark: true,
    info: 'May (Zaid Peak): Compost spreading, Zaid Moong picking & heirloom seed prep.',
    regionalFocus: {
      Maharashtra: 'Pre-monsoon Cotton/Soybean ridge prep & Zaid Green Gram picking.',
      'Madhya Pradesh': 'Summer Moong harvest & certified JS-9560 Soybean seed testing.',
      'Punjab & Haryana': 'Sathi Moong harvest & DSR/Paddy nursery bed preparation.',
      'Southern India': 'Pre-monsoon Ragi land prep & Idukki Spices shade regulation.',
    },
  },
  {
    month: 'Jun',
    season: 'Kharif',
    crop: 'Kharif Sowing',
    color: '#2c6e8f',
    dark: true,
    info: 'June (Kharif Sowing): Monsoon arrives — Kharif Soybean, Millet & Tur sowing.',
    regionalFocus: {
      Maharashtra: 'Vidarbha & Marathwada Soybean, Tur & Cotton sowing after 75mm rain.',
      'Madhya Pradesh': 'Malwa/Dewas Soybean sowing with Rhizobium seed treatment.',
      'Punjab & Haryana': 'Basmati & Paddy transplanting and Kharif Maize sowing.',
      'Southern India': 'Karnataka Ragi/Maize sowing & Kerala Pepper vine planting.',
    },
  },
  {
    month: 'Jul',
    season: 'Kharif',
    crop: 'Monsoon Growth',
    color: '#2c6e8f',
    dark: true,
    info: 'July (Monsoon Growth): Active monsoon — drainage checks, hoeing & top-dressing.',
    regionalFocus: {
      Maharashtra: 'Kharif Onion transplanting & Marathwada Soybean/Tur intercultivation.',
      'Madhya Pradesh': 'Soybean weeding at 20–25 DAS & foliar pest scouting.',
      'Punjab & Haryana': 'AWD alternate wetting-drying in Paddy to cut 25% water usage.',
      'Southern India': 'Telangana Cotton vegetative care & Tamil Nadu Sugarcane earthing up.',
    },
  },
  {
    month: 'Aug',
    season: 'Kharif',
    crop: 'Canopy Peak',
    color: '#6fae3d',
    dark: false,
    info: 'August (Kharif Growth): Lush vegetative canopy, flowering & pest monitoring.',
    regionalFocus: {
      Maharashtra: 'Satara Bajra/Jowar grain initiation & Nashik Kharif Tomato picking.',
      'Madhya Pradesh': 'Soybean R3–R5 pod filling & whitefly monitoring.',
      'Punjab & Haryana': 'Paddy panicle initiation & Cotton bollworm pheromone traps.',
      'Southern India': 'Kolar/Chikkaballapur Tomato & Maize silk stage care.',
    },
  },
  {
    month: 'Sep',
    season: 'Kharif',
    crop: 'Tomato & Millet',
    color: '#6fae3d',
    dark: false,
    info: 'September (Late Kharif): Millet ear-head maturity & Kharif Tomato harvest.',
    regionalFocus: {
      Maharashtra: 'Satara Golden Millet harvest & Pune/Nashik Kharif Onion early lots.',
      'Madhya Pradesh': 'Early Soybean pod yellowing & moisture dry-down checks.',
      'Punjab & Haryana': 'Early Basmati grain hardening & potato seedbed prep.',
      'Southern India': 'Nizamabad Turmeric rhizome bulking & Karnataka Groundnut pulling.',
    },
  },
  {
    month: 'Oct',
    season: 'Kharif',
    crop: 'Soybean & Bajra',
    color: '#e0a526',
    dark: false,
    info: 'October (Kharif Harvest): Golden Kharif harvest — Soybean, Paddy & Bajra dispatches.',
    regionalFocus: {
      Maharashtra: 'Latur Soybean arrivals peak & Rabi Jowar/Chana zero-till sowing starts.',
      'Madhya Pradesh': 'Indore/Ujjain Soybean threshing & early Wheat field prep.',
      'Punjab & Haryana': 'Basmati/Paddy mandi arrivals & Happy Seeder Wheat sowing.',
      'Southern India': 'Northeast monsoon Ragi nursery & Tamil Nadu Samba paddy care.',
    },
  },
  {
    month: 'Nov',
    season: 'Rabi',
    crop: 'Red Onion & Wheat',
    color: '#e0a526',
    dark: false,
    info: 'November (Rabi Sowing): Red Nashik Onion arrivals & timely Rabi Wheat/Gram sowing.',
    regionalFocus: {
      Maharashtra: 'Nashik Red Onion & Rabi Onion nursery transplant + Latur Tur pod set.',
      'Madhya Pradesh': 'Sehore/Indore Wheat & Gram optimal sowing window (1–25 Nov).',
      'Punjab & Haryana': 'Punjab HD-3086 Wheat sowing & Kinnow winter orchard harvest.',
      'Southern India': 'Guntur/Khammam Chilly fruiting & Telangana Rabi Maize sowing.',
    },
  },
  {
    month: 'Dec',
    season: 'Rabi',
    crop: 'Winter Harvest & Rabi',
    color: '#6fae3d',
    dark: false,
    info: 'December (Rabi Active): Fresh Tur pods, Rabi Wheat crown-root care & Mustard.',
    regionalFocus: {
      Maharashtra: 'Fresh Latur Tur arrival, Satara/Solapur Rabi Jowar & Nashik Red Onion.',
      'Madhya Pradesh': 'CRI irrigation in Rabi Wheat (21 DAS) & Indore Garlic bulb bulking.',
      'Punjab & Haryana': 'Winter Pea/Cauliflower arrivals & Mustard aphid scouting.',
      'Southern India': 'Tamil Nadu Sugarcane crushing & Kerala/Karnataka Arecanut/Coffee picking.',
    },
  },
];

type CalendarRegion = 'Maharashtra' | 'Madhya Pradesh' | 'Punjab & Haryana' | 'Southern India';
const CALENDAR_REGIONS: CalendarRegion[] = [
  'Maharashtra',
  'Madhya Pradesh',
  'Punjab & Haryana',
  'Southern India',
];

export function OneSeasonLanding() {
  const { t, lowBandwidth } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const monsoonRef = useRef<HTMLElement | null>(null);
  const timelineWrapRef = useRef<HTMLElement | null>(null);
  const timelineTrackRef = useRef<HTMLDivElement | null>(null);

  const currentMonthIdx = new Date().getMonth();
  const [activeMonth, setActiveMonth] = useState(currentMonthIdx);
  const [activeRegion, setActiveRegion] = useState<CalendarRegion>('Maharashtra');
  const [selectedCrop, setSelectedCrop] = useState<CropShowcaseItem | null>(null);
  const [buyerType, setBuyerType] = useState('Home Buyer');
  const [cropChoice, setCropChoice] = useState('Lasalgaon Red Onion (12kg Box - ₹420)');
  const [qty, setQty] = useState(2);
  const [city, setCity] = useState('');

  // GSAP ScrollTrigger: deferred slightly so initial hydration stays snappy
  useEffect(() => {
    if (lowBandwidth || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let ctx: gsap.Context | null = null;
    const timer = window.setTimeout(() => {
      gsap.registerPlugin(ScrollTrigger);

      ctx = gsap.context(() => {
        const roots = gsap.utils.toArray<SVGPathElement>('.season-root-path');
        roots.forEach((p) => {
          const len = p.getTotalLength();
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
        });

        const underline = document.getElementById('season-underline-path') as SVGPathElement | null;
        if (underline) {
          const uLen = underline.getTotalLength();
          gsap.set(underline, { strokeDasharray: uLen, strokeDashoffset: uLen });
        }

        gsap.set('#season-hero-sprout', { scaleY: 0.3, opacity: 0.4 });

        const heroTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#season-hero',
            start: 'top top',
            end: 'bottom 45%',
            scrub: true,
          },
        });

        heroTl
          .to('#season-hero-sprout', { scaleY: 1, opacity: 1, duration: 1 }, 0)
          .to(roots, { strokeDashoffset: 0, stagger: 0.08, duration: 1 }, 0);

        if (underline) {
          heroTl.to(underline, { strokeDashoffset: 0, duration: 1 }, 0.15);
        }

        const track = timelineTrackRef.current;
        const wrap = timelineWrapRef.current;
        if (track && wrap) {
          const getScrollDist = () => Math.max(0, track.scrollWidth - window.innerWidth + 48);
          if (getScrollDist() > 40) {
            gsap.to(track, {
              x: () => -getScrollDist(),
              ease: 'none',
              scrollTrigger: {
                trigger: wrap,
                pin: true,
                scrub: true,
                end: () => '+=' + getScrollDist(),
                invalidateOnRefresh: true,
              },
            });
          }
        }
      }, rootRef);
    }, 120);

    return () => {
      window.clearTimeout(timer);
      ctx?.revert();
    };
  }, [lowBandwidth]);

  // Monsoon Canvas Rain (stops automatically when section leaves viewport)
  useEffect(() => {
    if (lowBandwidth || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const section = monsoonRef.current;
    const canvas = rainCanvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let drops: Array<{ x: number; y: number; len: number; speed: number }> = [];

    const resize = () => {
      canvas.width = section.clientWidth;
      canvas.height = section.clientHeight;
      drops = Array.from({ length: 70 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        len: 12 + Math.random() * 14,
        speed: 5 + Math.random() * 5,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(227, 235, 228, 0.36)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const d of drops) {
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2, d.y + d.len);
        d.y += d.speed;
        d.x -= 0.7;
        if (d.y > canvas.height) {
          d.y = -d.len;
          d.x = Math.random() * canvas.width;
        }
      }
      ctx.stroke();
      rafId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        if (visible && rafId === null) {
          draw();
        } else if (!visible && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [lowBandwidth]);

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = `Namaste MANDISETU Co-op!%0AI am a: ${encodeURIComponent(buyerType)}%0AOrder/Quote: ${encodeURIComponent(String(qty))} x ${encodeURIComponent(cropChoice)}%0ACity/Taluka: ${encodeURIComponent(city)}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank', 'noopener');
  };

  return (
    <div ref={rootRef}>
      {/* =================================================================
          STAGE 1: SOWING HERO (Soil Umber #4a3426 -> Sprout & Root SVG)
         ================================================================= */}
      <section
        id="season-hero"
        className="relative flex min-h-[105vh] items-center bg-[#4a3426] px-4 py-16 text-[#f6f8f5]"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#6fae3d]/60 bg-[#6fae3d]/20 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#d8f2c2]">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              {t.hero.badge}
            </span>

            <div>
              <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
                <span className="text-[#e0a526]">MANDISETU</span> — One living season, directly from
                Maharashtra’s soil.
              </h1>
              <svg
                className="mt-2 block h-9 w-full max-w-lg overflow-visible"
                viewBox="0 0 520 36"
                fill="none"
                aria-hidden="true"
              >
                <path
                  id="season-underline-path"
                  d="M4 22 C110 8, 220 32, 340 18 C420 10, 480 22, 516 14"
                  stroke="#6fae3d"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <circle cx="516" cy="14" r="5" fill="#e0a526" />
              </svg>
            </div>

            <p className="max-w-[65ch] text-base text-[#e3ebe4] sm:text-lg">
              {t.tagline} Discover verified Agmarknet mandi rates, calculate net realization after
              transport &amp; fees, get Gemini AI guidance, join FPO pools, or order farm-fresh
              harvest boxes directly.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/login"
                data-testid="hero-login-cta"
                className="touch-target inline-flex items-center gap-2 rounded-full bg-[#e0a526] px-6 py-3.5 text-base font-extrabold text-[#1d1611] shadow-xl transition hover:-translate-y-0.5 hover:brightness-105"
              >
                {t.hero.ctaPrimary}
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/dashboard/prices"
                className="touch-target inline-flex items-center gap-2 rounded-full border-2 border-[#e3ebe4]/60 px-6 py-3.5 text-base font-bold text-[#f6f8f5] transition hover:bg-white/10"
              >
                {t.hero.ctaSecondary}
              </Link>
            </div>
          </div>

          {/* Custom Soil Cross-Section SVG Illustration */}
          <div className="rounded-3xl border border-[#e3ebe4]/20 bg-[#322117]/80 p-5 shadow-2xl">
            <svg
              className="block h-auto w-full"
              viewBox="0 0 420 400"
              role="img"
              aria-label="Soil cross-section showing a seed sprouting upward and roots drawing downward"
            >
              <rect x="0" y="0" width="420" height="165" rx="20" fill="#2c6e8f" opacity="0.3" />
              <circle cx="330" cy="60" r="28" fill="#e0a526" opacity="0.8" />

              <g id="season-hero-sprout" style={{ transformOrigin: '210px 165px' }}>
                <path
                  d="M210 165 C210 125, 204 98, 212 64"
                  stroke="#6fae3d"
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M210 112 C172 102, 160 72, 186 70 C200 70, 208 90, 210 112Z"
                  fill="#6fae3d"
                />
                <path d="M212 88 C250 74, 266 48, 238 46 C224 46, 216 66, 212 88Z" fill="#8bd154" />
              </g>

              <path d="M0 165 Q105 155 210 165 T420 165 L420 400 L0 400 Z" fill="#322117" />
              <path
                d="M0 235 Q140 222 280 238 T420 230 L420 400 L0 400 Z"
                fill="#261810"
                opacity="0.72"
              />
              <ellipse cx="210" cy="176" rx="14" ry="10" fill="#e0a526" />

              <path
                className="season-root-path"
                d="M210 184 C208 230, 188 270, 154 335"
                stroke="#e0a526"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="season-root-path"
                d="M210 184 C216 240, 232 285, 268 350"
                stroke="#e0a526"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="season-root-path"
                d="M210 200 C206 260, 212 315, 206 378"
                stroke="#6fae3d"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="season-root-path"
                d="M192 250 C162 262, 134 280, 108 310"
                stroke="#e0a526"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                className="season-root-path"
                d="M228 262 C258 276, 286 298, 314 328"
                stroke="#e0a526"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* =================================================================
          STAGE 2: MONSOON & GROWTH STORY (#2c6e8f Monsoon Blue + Canvas Rain)
         ================================================================= */}
      <section
        id="how-we-grow"
        ref={monsoonRef}
        className="relative overflow-hidden bg-[#2c6e8f] px-4 py-20 text-[#f6f8f5]"
      >
        <canvas
          ref={rainCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        <div className="relative z-10 mx-auto max-w-7xl space-y-8">
          <div className="space-y-3">
            <span className="inline-block rounded-full border border-[#e3ebe4]/40 bg-[#193e52]/60 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#e0a526]">
              Stage 02 • Sahyadri Monsoon • June – September
            </span>
            <h2 className="font-display text-3xl font-extrabold sm:text-5xl">
              Rain-fed roots, verified transparency.
            </h2>
            <p className="max-w-[65ch] text-base text-[#e3ebe4]">
              From monsoon sowing to mandi settlement, every stage is backed by real field data and
              zero hidden deductions.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <article className="rounded-3xl border border-[#e3ebe4]/25 bg-[#193e52]/75 p-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#e0a526]">
                01 • Verify Real Mandi Quotes
              </span>
              <h3 className="mt-2 font-display text-xl font-bold">Agmarknet Normalized</h3>
              <p className="mt-2 max-w-[65ch] text-sm text-[#e3ebe4]">
                Check min, modal, and max prices per quintal with automatic stale (&gt;3d) and
                outlier flags.
              </p>
            </article>
            <article className="rounded-3xl border border-[#e3ebe4]/25 bg-[#193e52]/75 p-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#e0a526]">
                02 • True Net Realization
              </span>
              <h3 className="mt-2 font-display text-xl font-bold">Every Fee Deducted</h3>
              <p className="mt-2 max-w-[65ch] text-sm text-[#e3ebe4]">
                Compare 2–4 mandis side-by-side after transport, loading, commission, and mandi
                fees.
              </p>
            </article>
            <article className="rounded-3xl border border-[#e3ebe4]/25 bg-[#193e52]/75 p-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#e0a526]">
                03 • Collective FPO Power
              </span>
              <h3 className="mt-2 font-display text-xl font-bold">Pool Lots &amp; Track Payment</h3>
              <p className="mt-2 max-w-[65ch] text-sm text-[#e3ebe4]">
                Combine harvests for bulk buyer premiums, ask Gemini in Hindi/Marathi/English, and
                track 7-stage delivery.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* =================================================================
          STAGE 3: HORIZONTAL FARM-TO-TABLE TIMELINE (#e3ebe4 Morning Haze)
         ================================================================= */}
      <section ref={timelineWrapRef} className="overflow-hidden bg-[#e3ebe4] py-16 text-[#1d1611]">
        <div className="mx-auto max-w-7xl px-4">
          <span className="inline-block rounded-full bg-[#2c6e8f]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1d4e68]">
            Stage 03 • Growth to Table
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
            From black basalt soil to verified buyers in 36 hours.
          </h2>
        </div>

        <div className="mt-8 overflow-hidden">
          <div ref={timelineTrackRef} className="flex w-max gap-5 px-4">
            {[
              {
                title: '1. Dawn Harvest',
                desc: 'Picked at cool morning temperatures in Nashik & Satara to preserve crispness.',
                img: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=640&q=75',
                alt: 'Green agricultural fields in morning sunlight',
              },
              {
                title: '2. FPO Grading Hub',
                desc: 'Weighed on calibrated digital bridges with instant farmer receipt slips.',
                img: 'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=640&q=75',
                alt: 'Freshly harvested organic vegetables sorted in crates',
              },
              {
                title: '3. Zero-Plastic Crates',
                desc: 'Packed in breathable ventilated boxes by crop lot and moisture grade.',
                img: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=640&q=75',
                alt: 'Fresh organic produce packed in boxes',
              },
              {
                title: '4. Direct Escrow Payout',
                desc: 'Dispatched to audited Pune, Mumbai & Nagpur buyers with 7-stage audit tracking.',
                img: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=640&q=75',
                alt: 'Fresh local market basket ready for buyers',
              },
            ].map((item) => (
              <article
                key={item.title}
                className="w-[82vw] max-w-[320px] shrink-0 rounded-3xl border border-[#4a3426]/15 bg-white/90 p-5 shadow-sm"
              >
                <Image
                  src={item.img}
                  alt={item.alt}
                  width={640}
                  height={320}
                  unoptimized
                  loading="lazy"
                  className="mb-4 h-40 w-full rounded-2xl object-cover"
                />
                <h3 className="font-display text-lg font-extrabold">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#322117]">{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          8 INTEGRATED PLATFORM MODULES (3D Tilt Cards on Morning Haze)
         ================================================================= */}
      <div className="bg-[#e3ebe4] text-[#1d1611]">
        <TiltFeatureCards />
      </div>

      {/* =================================================================
          STAGE 4: OUR CROPS + SEASONAL CROP CALENDAR (#e3ebe4 Morning Haze)
         ================================================================= */}
      <section id="our-crops" className="bg-[#e3ebe4] px-4 py-16 text-[#1d1611]">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-[#6fae3d]/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2b5012]">
                Stage 04 • Harvest Showcase &amp; Scannable QR Guide
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
                Seasonal Maharashtra harvests, graded &amp; ready.
              </h2>
            </div>
            <Link
              href="/crop-guide"
              className="touch-target inline-flex items-center gap-2 rounded-full bg-[#4a3426] px-5 py-2.5 text-xs font-bold text-white shadow hover:brightness-110"
            >
              <QrCode className="h-4 w-4" />
              Open Full Crop Guide &amp; Print QR Sheet
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {CROPS.map((crop) => (
              <article
                key={crop.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#4a3426]/15 bg-white/95 shadow-sm transition hover:-translate-y-1"
              >
                <Image
                  src={crop.img}
                  alt={crop.name}
                  width={700}
                  height={380}
                  unoptimized
                  loading="lazy"
                  className="h-48 w-full object-cover"
                />
                <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                  <div>
                    <h3 className="font-display text-xl font-extrabold">{crop.name}</h3>
                    <p className="mt-1 text-xs font-semibold text-[#4a3426]">{crop.cluster}</p>
                    <p className="mt-2 font-display text-lg font-extrabold text-[#4a3426]">
                      {crop.price}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCrop(crop)}
                    className="touch-target rounded-full bg-[#6fae3d] px-5 py-2.5 text-sm font-extrabold text-[#1d1611] transition hover:brightness-105"
                  >
                    Inspect harvest details
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* 12-Month Seasonal Crop Calendar (Date & Region Aware) */}
          <div className="rounded-3xl border border-[#4a3426]/15 bg-white/95 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-extrabold">Seasonal Crop Calendar</h3>
                  <span
                    data-testid="current-season-pill"
                    className="rounded-full bg-[#4f8f2a]/15 px-3 py-1 text-xs font-extrabold text-[#2b5012]"
                  >
                    Today: {CALENDAR_MONTHS[currentMonthIdx]?.month} •{' '}
                    {CALENDAR_MONTHS[currentMonthIdx]?.season} Season
                  </span>
                </div>
                <p className="mt-1 text-xs opacity-75">
                  Hover or tap any month and switch region to view sowing &amp; harvest activities.
                </p>
              </div>

              <label className="text-xs font-bold">
                Region Focus
                <select
                  aria-label="Seasonal calendar region"
                  data-testid="calendar-region-select"
                  value={activeRegion}
                  onChange={(e) => setActiveRegion(e.target.value as CalendarRegion)}
                  className="ml-2 h-10 rounded-xl border border-[#4a3426]/25 bg-[#e3ebe4]/60 px-3 text-xs font-bold"
                >
                  {CALENDAR_REGIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {CALENDAR_MONTHS.map((m, idx) => {
                const isActive = activeMonth === idx;
                const isToday = currentMonthIdx === idx;
                return (
                  <button
                    key={m.month}
                    type="button"
                    onMouseEnter={() => setActiveMonth(idx)}
                    onClick={() => setActiveMonth(idx)}
                    style={{
                      backgroundColor: isActive ? m.color : 'rgba(227, 235, 228, 0.7)',
                      color: isActive && m.dark ? '#f6f8f5' : '#1d1611',
                    }}
                    className={`touch-target rounded-2xl border p-3 text-left transition ${
                      isToday ? 'ring-2 ring-[#4a3426]' : 'border-[#4a3426]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-extrabold">{m.month}</span>
                      {isToday && (
                        <span className="rounded bg-[#1d1611]/15 px-1.5 py-0.5 text-[9px] font-extrabold uppercase">
                          Now
                        </span>
                      )}
                    </div>
                    <span className="block text-[11px] opacity-85">{m.crop}</span>
                  </button>
                );
              })}
            </div>
            <div
              aria-live="polite"
              data-testid="calendar-region-info"
              className="mt-4 space-y-1 rounded-xl bg-[#4a3426]/10 px-4 py-3 text-sm text-[#1d1611]"
            >
              <p className="font-bold">{CALENDAR_MONTHS[activeMonth]?.info}</p>
              <p className="text-xs font-semibold text-[#2b5012]">
                {activeRegion} Regional Action:{' '}
                {CALENDAR_MONTHS[activeMonth]?.regionalFocus[activeRegion]}
              </p>
            </div>
          </div>

          {/* Embedded Interactive Crop Guide & Scannable QR Code System */}
          <div
            id="qr-crop-guide"
            className="rounded-3xl border border-[#4a3426]/15 bg-[#f6faf7] p-6 text-[#0d2b1a] shadow-sm dark:bg-[#071a0f] dark:text-[#f1f8f3]"
          >
            <CropGuideQrStudio compactHeading />
          </div>
        </div>
      </section>

      {/* =================================================================
          STAGE 5: FARMERS BEHIND IT + MILLET GOLD MARKET (#e0a526)
         ================================================================= */}
      <section className="bg-[#e0a526] px-4 py-16 text-[#1d1611]">
        <div className="mx-auto max-w-7xl space-y-12">
          <div className="space-y-3">
            <p className="text-center text-xs font-extrabold uppercase tracking-wider text-[#1d1611]/85">
              Verified Platform Dataset Scope (Demo Market Feeds Active Unless API Keys Are Set)
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-[#4a3426]/20 bg-white/90 p-6">
                <p className="font-display text-4xl font-extrabold text-[#4a3426]">
                  <CountUpNumber value={24} suffix="+" />
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Indian Crops Covered with Offline QR Guides
                </p>
              </div>
              <div className="rounded-3xl border border-[#4a3426]/20 bg-white/90 p-6">
                <p className="font-display text-4xl font-extrabold text-[#4a3426]">
                  <CountUpNumber value={10} />
                </p>
                <p className="mt-1 text-sm font-semibold">States Benchmarked in Agmarknet Schema</p>
              </div>
              <div className="rounded-3xl border border-[#4a3426]/20 bg-white/90 p-6">
                <p className="font-display text-4xl font-extrabold text-[#4a3426]">
                  <CountUpNumber value={3} />
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Farmer Languages (EN / हिन्दी / मराठी) + Voice
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Trust badges */}
            <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#4a3426]/20 bg-white/95 p-6">
              <h2 className="font-display text-2xl font-extrabold">
                Verified Data &amp; Responsible AI Commitment
              </h2>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2f854d]" />
                <div>
                  <p className="text-sm font-bold">Verified Market Data (Green)</p>
                  <p className="text-xs opacity-80">
                    Official Agmarknet / FPO records stamped with source and arrival date.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#ad5612]" />
                <div>
                  <p className="text-sm font-bold">AI Suggestion / Estimate (Amber)</p>
                  <p className="text-xs opacity-80">
                    Grounded Gemini guidance always includes: &ldquo;Estimate only. Not
                    guaranteed.&rdquo;
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/login"
                  className="touch-target inline-flex items-center gap-2 rounded-full bg-[#4a3426] px-6 py-3 text-sm font-extrabold text-[#f6f8f5]"
                >
                  {t.hero.ctaPrimary}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Direct WhatsApp Box / Quote Order Form */}
            <form
              onSubmit={handleWhatsAppSubmit}
              className="space-y-3 rounded-3xl border border-[#4a3426]/20 bg-white/95 p-6"
            >
              <h3 className="font-display text-2xl font-extrabold">
                Order a Harvest Box or Request a Quote
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold">
                  I am a
                  <select
                    value={buyerType}
                    onChange={(e) => setBuyerType(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#4a3426]/30 bg-white px-3 text-sm"
                  >
                    <option value="Home Buyer">Home Buyer (Family Box)</option>
                    <option value="Distributor / Retailer">
                      Distributor / Retailer (Bulk Lot)
                    </option>
                    <option value="Farmer">Farmer (Join the Co-op)</option>
                  </select>
                </label>
                <label className="text-xs font-bold">
                  Quantity (Boxes or Quintals)
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 h-11 w-full rounded-xl border border-[#4a3426]/30 bg-white px-3 text-sm"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold">
                Select Crop / Box
                <select
                  value={cropChoice}
                  onChange={(e) => setCropChoice(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#4a3426]/30 bg-white px-3 text-sm"
                >
                  <option value="Lasalgaon Red Onion (12kg Box - ₹420)">
                    Lasalgaon Red Onion (12kg Box - ₹420)
                  </option>
                  <option value="Satara Golden Millet (10kg Box - ₹640)">
                    Satara Golden Millet (10kg Box - ₹640)
                  </option>
                  <option value="Latur Unpolished Tur Dal (5kg Box - ₹890)">
                    Latur Unpolished Tur Dal (5kg Box - ₹890)
                  </option>
                </select>
              </label>
              <label className="block text-xs font-bold">
                Delivery City / Taluka
                <input
                  required
                  placeholder="e.g. Pune, Nashik, Mumbai"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#4a3426]/30 bg-white px-3 text-sm"
                />
              </label>
              <button
                type="submit"
                className="touch-target w-full rounded-full bg-[#6fae3d] px-6 py-3 text-sm font-extrabold text-[#1d1611] shadow"
              >
                Order a box on WhatsApp
              </button>
            </form>
          </div>

          {/* Hackathon Judge Overview: Problem -> Solution -> Tech Stack -> Scope */}
          <div className="rounded-3xl border border-[#4a3426]/20 bg-white/95 p-6 text-[#1d1611] shadow-sm space-y-5">
            <div>
              <span className="rounded-full bg-[#4a3426] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#f6f8f5]">
                PS2 Architecture &amp; Social Impact
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold">
                Why MANDISETU: From Price Opacity to Collective Farmer Power
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3 text-xs leading-relaxed">
              <div className="rounded-2xl bg-[#e3ebe4]/75 p-4 space-y-1.5">
                <h3 className="font-display text-base font-extrabold text-[#4a3426]">
                  1. The Problem
                </h3>
                <p>
                  Smallholder farmers lose margin to mandi price opacity, unfactored transport &amp;
                  commission costs, distress post-harvest selling, and fragmented small lots with
                  zero bargaining leverage.
                </p>
              </div>
              <div className="rounded-2xl bg-[#e3ebe4]/75 p-4 space-y-1.5">
                <h3 className="font-display text-base font-extrabold text-[#2f6b18]">
                  2. Our Solution
                </h3>
                <p>
                  Agmarknet-normalized comparison across 24 crops &amp; 10 states, exact Net
                  Realization Calculator, grounded EN/HI/MR Gemini AI, FPO Collective Pools, Crop
                  Marketplace, Year Finance + Dairy Mode, and Offline QR crop cards.
                </p>
              </div>
              <div className="rounded-2xl bg-[#e3ebe4]/75 p-4 space-y-1.5">
                <h3 className="font-display text-base font-extrabold text-[#2c6e8f]">
                  3. Tech Stack &amp; Future Scope
                </h3>
                <p>
                  Next.js 15 App Router, TypeScript strict mode, Zodiac-validated APIs, HMAC
                  httpOnly cookies + OAuth 2.0, Gemini 2.5 Flash, Open-Meteo Weather, and Recharts.
                  Roadmap: live e-NAM auction sync &amp; UPI escrow.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crop Detail Modal */}
      {selectedCrop && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-[#e3ebe4] text-[#1d1611] shadow-2xl">
            <Image
              src={selectedCrop.img}
              alt={selectedCrop.name}
              width={700}
              height={400}
              unoptimized
              className="h-52 w-full object-cover"
            />
            <div className="space-y-3 p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2c6e8f]">
                    {selectedCrop.origin}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold">{selectedCrop.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCrop(null)}
                  aria-label="Close harvest details"
                  className="touch-target rounded-full p-2 hover:bg-black/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="font-display text-lg font-extrabold text-[#4a3426]">
                {selectedCrop.price}
              </p>
              <p className="text-sm">{selectedCrop.desc}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Namaste MANDISETU, I want to order: ' + selectedCrop.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-target inline-flex items-center rounded-full bg-[#e0a526] px-5 py-2.5 text-sm font-extrabold text-[#1d1611]"
                >
                  Order this harvest on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedCrop(null)}
                  className="touch-target rounded-full border-2 border-[#4a3426] px-5 py-2.5 text-sm font-bold"
                >
                  Close harvest details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
