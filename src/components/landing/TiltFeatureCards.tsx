'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Bot,
  Calculator,
  Filter,
  Globe,
  Handshake,
  PackageCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

const MODULES = [
  {
    title: '1. Market Price Intelligence',
    desc: 'Agmarknet mandi rates per quintal with min/max/modal prices, arrival date, source, and staleness checks.',
    href: '/dashboard/prices',
    icon: BarChart3,
  },
  {
    title: '2. Price Comparison',
    desc: 'Filter by state, district, commodity, grade, and quantity with sortable tables and interactive charts.',
    href: '/dashboard/prices',
    icon: Filter,
  },
  {
    title: '3. Gemini Selling Advisor',
    desc: 'Grounded AI guidance on where to sell, why, and what to watch — with data citations & confidence.',
    href: '/dashboard/advisor',
    icon: Bot,
  },
  {
    title: '4. Net Realization Estimator',
    desc: 'Side-by-side 2–4 mandi comparison deducting transport, loading, commission, mandi fee & other costs.',
    href: '/dashboard/calculator',
    icon: Calculator,
  },
  {
    title: '5. Collective Selling Pools',
    desc: 'Combine harvest lots with neighboring farmers & FPOs to unlock bulk buyer premiums and fair splits.',
    href: '/dashboard/pools',
    icon: Users,
  },
  {
    title: '6. Verified Buyer Connectivity',
    desc: 'Audited buyer directory with verification criteria, direct inquiry requests, and instant buyer offers.',
    href: '/dashboard/buyers',
    icon: Handshake,
  },
  {
    title: '7. Order & Payment Tracking',
    desc: '7-stage transparent timeline from Listed to Inquiry, Offer, Accepted, Pickup, Delivered & Payment.',
    href: '/dashboard/orders',
    icon: PackageCheck,
  },
  {
    title: '8. Multilingual & Voice First',
    desc: 'English, Hindi & Marathi with Voice Q&A, Read-Aloud, Simple 4-button Farmer Mode, and offline PWA.',
    href: '/dashboard',
    icon: Globe,
  },
];

function TiltCard({ item }: { item: (typeof MODULES)[number] }) {
  const { lowBandwidth } = useApp();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const Icon = item.icon;

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (lowBandwidth) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 8, ry: x * 8 });
  };

  return (
    <Link
      href={item.href}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className="group flex flex-col justify-between rounded-3xl border border-[#4a3426]/15 bg-white/90 p-6 text-[#1d1611] shadow-sm transition-transform duration-200 hover:border-[#6fae3d] hover:shadow-lg"
    >
      <div>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6fae3d]/20 text-[#2b5012]">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 font-display text-lg font-extrabold">{item.title}</h3>
        <p className="mt-2 text-sm text-[#322117] opacity-90">{item.desc}</p>
      </div>
      <span className="mt-4 text-xs font-bold text-[#4a3426] group-hover:underline">
        Open Module →
      </span>
    </Link>
  );
}

export function TiltFeatureCards() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <div className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#2c6e8f]">
          8 Integrated Modules
        </p>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-[#1d1611] sm:text-4xl">
          Everything a Farmer Needs Beyond Raw Prices
        </h2>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((m) => (
          <TiltCard key={m.title} item={m} />
        ))}
      </div>
    </section>
  );
}
