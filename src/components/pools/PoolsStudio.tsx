'use client';

import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Plus, TrendingUp, Users } from 'lucide-react';
import type { CollectivePool } from '@/types';
import { AiEstimateBadge } from '@/components/shared/Badges';
import { LottieState } from '@/components/shared/LottieState';
import { CardSkeleton } from '@/components/shared/Skeletons';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';
import { useApp } from '@/components/providers/AppProvider';

export function PoolsStudio() {
  const { user, lowBandwidth } = useApp();
  const [pools, setPools] = useState<CollectivePool[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [joinQty, setJoinQty] = useState<Record<string, number>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [fpoName, setFpoName] = useState('Sahyadri Agro FPO');
  const [commodity, setCommodity] = useState<string>('Soybean');
  const [stateName, setStateName] = useState<string>(DEMO_STATES[0]);
  const [district, setDistrict] = useState('Nashik');
  const [targetQuintals, setTargetQuintals] = useState(200);
  const [baseModalPrice, setBaseModalPrice] = useState(4760);
  const [initialQuintals, setInitialQuintals] = useState(30);

  const loadPools = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/pools');
      if (!res.ok) throw new Error('Could not load collective pools.');
      const data = (await res.json()) as { pools: CollectivePool[] };
      setPools(data.pools || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error loading pools.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPools();
  }, []);

  const triggerCelebrate = () => {
    if (!lowBandwidth && typeof window !== 'undefined') {
      void confetti({ particleCount: 70, spread: 65, origin: { y: 0.7 } });
    }
  };

  const handleJoin = async (poolId: string) => {
    if (submitting) return;
    const qty = joinQty[poolId] ?? 15;
    setErrorMsg(null);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 5000) {
      setErrorMsg('Enter a valid quantity between 1 and 5,000 Quintals to join the pool.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/pools/${poolId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantityQuintals: qty }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(errBody.error?.message || 'Unable to join collective pool.');
      }
      const data = (await res.json()) as { pool: CollectivePool };
      setPools((prev) => prev.map((p) => (p.id === poolId ? data.pool : p)));
      setSuccessMsg(`Joined "${data.pool.title}" with ${qty} Quintals!`);
      triggerCelebrate();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error joining pool.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (targetQuintals <= 0 || initialQuintals <= 0 || baseModalPrice <= 0) {
      setErrorMsg('Target, initial quantity, and base price must be positive numbers.');
      return;
    }

    const closing = new Date();
    closing.setDate(closing.getDate() + 5);

    setSubmitting(true);
    try {
      const res = await fetch('/api/pools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || `${district} ${commodity} Collective Pool`,
          fpoName: fpoName.trim() || `${user?.name || 'Farmer'} FPO`,
          commodity,
          grade: 'FAQ',
          state: stateName,
          district: district.trim() || 'Nashik',
          targetQuintals,
          baseModalPrice,
          initialQuintals,
          closingDate: closing.toISOString().slice(0, 10),
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(errBody.error?.message || 'Unable to create collective pool.');
      }

      const data = (await res.json()) as { pool: CollectivePool };
      setPools((prev) => [data.pool, ...prev]);
      setShowCreate(false);
      setTitle('');
      setSuccessMsg(`Created new collective pool "${data.pool.title}"!`);
      triggerCelebrate();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error creating pool.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton rows={3} />
        <CardSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="pools-studio">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            Collective Selling & FPO Pools
          </h1>
          <p className="text-sm opacity-75">
            Combine harvest lots with neighboring farmers to unlock bulk buyer premiums and
            transparent splits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          data-testid="toggle-create-pool-btn"
          className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-agri-700 px-5 py-3 text-sm font-bold text-white shadow-lg"
        >
          <Plus className="h-4 w-4" />
          Create New Pool
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <LottieState
          variant="success"
          title={successMsg}
          subtitle="Your contribution share % has been updated transparently in the pool ledger."
        />
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="glass-card space-y-4 rounded-2xl border border-harvest-500/40 p-5"
          data-testid="create-pool-form"
        >
          <h2 className="font-display text-lg font-bold">Launch Collective Selling Pool</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-semibold">
              Pool Title
              <input
                required
                placeholder="e.g. Nashik Rabi Onion Lot #21"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="new-pool-title"
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              />
            </label>
            <label className="text-xs font-semibold">
              FPO / Group Name
              <input
                required
                value={fpoName}
                onChange={(e) => setFpoName(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              />
            </label>
            <label className="text-xs font-semibold">
              Commodity
              <select
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              >
                {DEMO_COMMODITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              State
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              >
                {DEMO_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              District
              <input
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              />
            </label>
            <label className="text-xs font-semibold">
              Target Quantity (Q)
              <input
                type="number"
                min={20}
                value={targetQuintals}
                onChange={(e) => setTargetQuintals(Number(e.target.value) || 100)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              />
            </label>
            <label className="text-xs font-semibold">
              Your Initial Contribution (Q)
              <input
                type="number"
                min={5}
                value={initialQuintals}
                onChange={(e) => setInitialQuintals(Number(e.target.value) || 10)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              />
            </label>
            <label className="text-xs font-semibold">
              Base Mandi Modal (₹/Q)
              <input
                type="number"
                min={500}
                value={baseModalPrice}
                onChange={(e) => setBaseModalPrice(Number(e.target.value) || 2500)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              />
            </label>
          </div>
          <button
            type="submit"
            data-testid="submit-create-pool-btn"
            className="touch-target rounded-xl bg-harvest-500 px-6 py-2.5 text-sm font-extrabold text-agri-950"
          >
            Publish Pool
          </button>
        </form>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {pools.map((pool) => {
          const pct = Math.min(100, Math.round((pool.currentQuintals / pool.targetQuintals) * 100));
          return (
            <div
              key={pool.id}
              data-testid={`pool-card-${pool.id}`}
              className="glass-card flex flex-col justify-between rounded-3xl p-6 space-y-4"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-agri-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-agri-600 dark:text-agri-300">
                      {pool.fpoName}
                    </span>
                    <h3 className="mt-1 font-display text-xl font-extrabold">{pool.title}</h3>
                    <p className="text-xs opacity-75">
                      {pool.commodity} ({pool.grade}) • {pool.district}, {pool.state} • Closes{' '}
                      {pool.closingDate}
                    </p>
                  </div>
                  <span className="rounded-xl border border-agri-500/30 px-2.5 py-1 text-xs font-bold uppercase">
                    {pool.status}
                  </span>
                </div>

                {/* Progress */}
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs font-bold">
                    <span>
                      Pooled: {pool.currentQuintals} / {pool.targetQuintals} Quintals ({pct}%)
                    </span>
                    <span className="inline-flex items-center gap-1 text-harvest-500">
                      <TrendingUp className="h-3.5 w-3.5" />+{pool.estimatedBulkBonusPct}% Bulk
                      Uplift
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-agri-500/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-agri-500 to-harvest-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Price benefit */}
                <div className="mt-4 rounded-2xl border border-harvest-500/30 bg-harvest-500/10 p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] opacity-80">Single-lot Mandi Modal</p>
                      <p className="font-bold">₹{pool.baseModalPrice.toLocaleString('en-IN')}/Q</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-bold text-harvest-600 dark:text-harvest-300">
                        Estimated Pool Realization
                      </p>
                      <p className="font-display text-lg font-extrabold text-harvest-500">
                        ₹{pool.estimatedPoolPrice.toLocaleString('en-IN')}/Q
                      </p>
                    </div>
                  </div>
                  <AiEstimateBadge />
                </div>

                {/* Contribution Split */}
                <div className="mt-4">
                  <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                    <Users className="h-3.5 w-3.5 text-agri-500" />
                    Transparent Contribution Split ({pool.members.length} Farmers)
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-agri-500/15">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-agri-500/10">
                        <tr>
                          <th className="p-2">Farmer</th>
                          <th className="p-2">District</th>
                          <th className="p-2">Qty (Q)</th>
                          <th className="p-2">Share %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-agri-500/10">
                        {pool.members.map((m) => (
                          <tr key={m.uid}>
                            <td className="p-2 font-semibold">{m.farmerName}</td>
                            <td className="p-2 opacity-75">{m.district}</td>
                            <td className="p-2 font-bold">{m.quantityQuintals} Q</td>
                            <td className="p-2 font-bold text-agri-600 dark:text-agri-300">
                              {m.sharePercent}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Join Pool action */}
              <div className="flex items-center gap-2 border-t border-agri-500/15 pt-4">
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={joinQty[pool.id] ?? 15}
                  onChange={(e) =>
                    setJoinQty((prev) => ({
                      ...prev,
                      [pool.id]: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  aria-label={`Quantity to contribute to ${pool.title}`}
                  className="h-12 w-24 rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm font-bold dark:bg-agri-950/70"
                />
                <span className="text-xs font-semibold">Quintals</span>
                <button
                  type="button"
                  onClick={() => void handleJoin(pool.id)}
                  data-testid={`join-pool-btn-${pool.id}`}
                  className="touch-target ml-auto rounded-xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-5 py-2.5 text-sm font-extrabold text-agri-950 shadow"
                >
                  Join Pool
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
