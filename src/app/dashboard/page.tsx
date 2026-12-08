'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BarChart3,
  Bot,
  Calculator,
  CalendarRange,
  Handshake,
  Milk,
  PackageCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { SimpleModeView } from '@/components/shared/SimpleModeView';
import { CountUpNumber } from '@/components/shared/CountUpNumber';
import { AiEstimateBadge, DemoDataBanner, VerifiedDataBadge } from '@/components/shared/Badges';
import type { CollectivePool, MarketPrice, OrderTransaction, VerifiedBuyer } from '@/types';

export default function DashboardOverviewPage() {
  const { uiMode, dairyMode, setDairyMode, user } = useApp();
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [isDemoData, setIsDemoData] = useState(false);
  const [pools, setPools] = useState<CollectivePool[]>([]);
  const [buyers, setBuyers] = useState<VerifiedBuyer[]>([]);
  const [orders, setOrders] = useState<OrderTransaction[]>([]);

  useEffect(() => {
    fetch('/api/prices')
      .then((r) => r.json())
      .then((d: { prices: MarketPrice[]; isDemoData: boolean }) => {
        setPrices(d.prices || []);
        setIsDemoData(Boolean(d.isDemoData));
      })
      .catch(() => undefined);

    fetch('/api/pools')
      .then((r) => r.json())
      .then((d: { pools: CollectivePool[] }) => setPools(d.pools || []))
      .catch(() => undefined);

    fetch('/api/buyers')
      .then((r) => r.json())
      .then((d: { buyers: VerifiedBuyer[] }) => setBuyers(d.buyers || []))
      .catch(() => undefined);

    fetch('/api/orders')
      .then((r) => r.json())
      .then((d: { orders: OrderTransaction[] }) => setOrders(d.orders || []))
      .catch(() => undefined);
  }, []);

  if (uiMode === 'simple') {
    return <SimpleModeView />;
  }

  const topPrice = [...prices].sort((a, b) => b.modalPrice - a.modalPrice)[0];
  const role = user?.role ?? 'farmer';

  return (
    <div className="space-y-6" data-testid="bento-dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full bg-harvest-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-harvest-600 dark:text-harvest-300">
            {role === 'fpo'
              ? 'FPO Admin Command Center'
              : role === 'buyer'
                ? 'Verified Buyer Procurement Desk'
                : 'Farmer Market Intelligence Hub'}
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
            Welcome{user?.name ? `, ${user.name}` : ''}
          </h1>
        </div>
        <VerifiedDataBadge source="Agmarknet Feed" />
      </div>

      {isDemoData && <DemoDataBanner />}

      {/* Bento Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/dashboard/prices"
          className="glass-card group rounded-3xl p-5 transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <BarChart3 className="h-6 w-6 text-agri-500" />
            <ArrowUpRight className="h-4 w-4 opacity-50 group-hover:opacity-100" />
          </div>
          <p className="mt-4 text-xs font-semibold opacity-75">Tracked Mandi Quotes</p>
          <p className="font-display text-3xl font-extrabold">
            <CountUpNumber value={prices.length} />
          </p>
          {topPrice && (
            <p className="mt-1 text-xs text-agri-600 dark:text-agri-300">
              Top: {topPrice.commodity} ₹{topPrice.modalPrice}/Q
            </p>
          )}
        </Link>

        <Link
          href="/dashboard/pools"
          className="glass-card group rounded-3xl p-5 transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <Users className="h-6 w-6 text-harvest-500" />
            <ArrowUpRight className="h-4 w-4 opacity-50 group-hover:opacity-100" />
          </div>
          <p className="mt-4 text-xs font-semibold opacity-75">Active FPO Pools</p>
          <p className="font-display text-3xl font-extrabold">
            <CountUpNumber value={pools.length} />
          </p>
          <p className="mt-1 text-xs text-harvest-600 dark:text-harvest-300">
            Up to +7.5% est. bulk uplift
          </p>
        </Link>

        <Link
          href="/dashboard/buyers"
          className="glass-card group rounded-3xl p-5 transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <Handshake className="h-6 w-6 text-saffron-500" />
            <ArrowUpRight className="h-4 w-4 opacity-50 group-hover:opacity-100" />
          </div>
          <p className="mt-4 text-xs font-semibold opacity-75">Verified Buyers</p>
          <p className="font-display text-3xl font-extrabold">
            <CountUpNumber value={buyers.length} />
          </p>
          <p className="mt-1 text-xs opacity-75">GSTIN & escrow-backed</p>
        </Link>

        <Link
          href="/dashboard/orders"
          className="glass-card group rounded-3xl p-5 transition hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <PackageCheck className="h-6 w-6 text-emerald-500" />
            <ArrowUpRight className="h-4 w-4 opacity-50 group-hover:opacity-100" />
          </div>
          <p className="mt-4 text-xs font-semibold opacity-75">Tracked Transactions</p>
          <p className="font-display text-3xl font-extrabold">
            <CountUpNumber value={orders.length} />
          </p>
          <p className="mt-1 text-xs opacity-75">7-stage live audit trail</p>
        </Link>
      </div>

      {/* Role-specific quick actions */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
              <Bot className="h-5 w-5 text-harvest-500" />
              Gemini Decision Engine
            </h2>
            <AiEstimateBadge showDisclaimer={false} />
          </div>
          <p className="text-sm opacity-80">
            Get grounded advice in English, Hindi, or Marathi on where to sell your{' '}
            <strong>{user?.primaryCrops[0] || 'Soybean'}</strong> crop, why, and key risks to watch.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/advisor"
              className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-5 py-2.5 text-sm font-extrabold text-agri-950"
            >
              Open AI Advisor & Voice Q&A
            </Link>
            <Link
              href="/dashboard/calculator"
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/35 px-5 py-2.5 text-sm font-bold"
            >
              <Calculator className="h-4 w-4" />
              Net Realization Estimator
            </Link>
            <Link
              href="/dashboard/finance"
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-harvest-500/40 bg-harvest-500/15 px-5 py-2.5 text-sm font-bold"
            >
              <CalendarRange className="h-4 w-4 text-harvest-500" />
              Year Finance Ledger
            </Link>
            <button
              type="button"
              onClick={() => setDairyMode(!dairyMode)}
              className={`touch-target inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition ${
                dairyMode
                  ? 'bg-sky-600 text-white shadow'
                  : 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300'
              }`}
            >
              <Milk className="h-4 w-4" />
              {dairyMode ? 'Dairy Mode: ON' : 'Switch to Dairy Mode'}
            </button>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">
            {role === 'fpo'
              ? 'FPO Aggregation Snapshot'
              : role === 'buyer'
                ? 'Active Supply Pools Ready for Bidding'
                : 'Top Mandi Highlights'}
          </h2>
          <div className="space-y-2">
            {prices.slice(0, 3).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl bg-agri-500/10 px-4 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold">
                    {p.commodity} • {p.market}
                  </p>
                  <p className="opacity-75">
                    {p.variety} ({p.grade}) • {p.arrivalDate}
                  </p>
                </div>
                <p className="font-display text-base font-extrabold text-harvest-500">
                  ₹{p.modalPrice}/Q
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
