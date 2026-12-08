'use client';

import { useEffect, useMemo, useState } from 'react';
import { Award, Calculator, Copy, Download, Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  compareMarketsNetRealization,
  estimateDefaultMandiCosts,
} from '@/lib/domain/net-realization';
import type { MarketPrice, NetRealizationInput } from '@/types';
import { AiEstimateBadge } from '@/components/shared/Badges';
import { useApp } from '@/components/providers/AppProvider';
import { DEMO_COMMODITIES } from '@/lib/data/seed';

export function NetRealizationStudio({ initialCommodity }: { initialCommodity?: string }) {
  const { t } = useApp();
  const [commodity, setCommodity] = useState(initialCommodity || 'Soybean');
  const [quantity, setQuantity] = useState(30);
  const [allPrices, setAllPrices] = useState<MarketPrice[]>([]);
  const [markets, setMarkets] = useState<NetRealizationInput[]>([]);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/prices')
      .then((res) => res.json())
      .then((data: { prices: MarketPrice[] }) => {
        setAllPrices(data.prices || []);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const matching = allPrices.filter((p) => p.commodity.toLowerCase() === commodity.toLowerCase());
    const seedList = matching.length >= 2 ? matching.slice(0, 3) : allPrices.slice(0, 3);
    if (seedList.length === 0) return;

    setMarkets(
      seedList.map((p) => {
        const defaults = estimateDefaultMandiCosts(p.modalPrice, quantity, p.distanceKm ?? 45);
        return {
          marketId: p.id,
          marketName: p.market,
          commodity: p.commodity,
          ...defaults,
        };
      }),
    );
  }, [allPrices, commodity, quantity]);

  const comparison = useMemo(() => compareMarketsNetRealization(markets), [markets]);

  const updateMarketField = (
    idx: number,
    field: keyof Omit<NetRealizationInput, 'marketId' | 'commodity'>,
    value: string,
  ) => {
    setMarkets((prev) =>
      prev.map((m, i) => {
        if (i !== idx) return m;
        if (field === 'marketName') return { ...m, marketName: value };
        return { ...m, [field]: Math.max(0, Number(value) || 0) };
      }),
    );
  };

  const addMarketColumn = () => {
    if (markets.length >= 4) return;
    const base = markets[0];
    const nextPrice = base ? base.pricePerQuintal + 90 : 4800;
    const defaults = estimateDefaultMandiCosts(nextPrice, quantity, 65);
    setMarkets((prev) => [
      ...prev,
      {
        marketId: `custom-${Date.now()}`,
        marketName: `Alternative Mandi #${prev.length + 1}`,
        commodity,
        ...defaults,
      },
    ]);
  };

  const removeMarketColumn = (idx: number) => {
    if (markets.length <= 2) return;
    setMarkets((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDownloadCsv = () => {
    const header =
      'Market,Commodity,Gross_INR,Total_Costs_INR,Net_Realization_INR,Net_Per_Quintal_INR';
    const rows = comparison.results.map(
      (r) =>
        `"${r.marketName}","${r.commodity}",${r.grossRevenue},${r.totalCosts},${r.netRealization},${r.netPerQuintal}`,
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mandisetu-net-${commodity.toLowerCase().replace(/[^a-z0-9]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    const best = comparison.results.find((r) => r.marketId === comparison.bestMarketId);
    if (!best) return;
    const text = `MANDISETU Net Realization Estimate (${commodity}, ${quantity} Q / ${quantity * 100} kg): Best Mandi ${best.marketName} -> Net ₹${best.netRealization.toLocaleString('en-IN')} (₹${best.netPerQuintal.toLocaleString('en-IN')}/Q). Estimate only. Not guaranteed.`;
    try {
      await navigator.clipboard.writeText(text);
      setShareNote('Copied calculation summary to clipboard!');
    } catch {
      setShareNote(text);
    }
  };

  const waterfallData = comparison.results.map((r) => ({
    name: r.marketName.split(' ').slice(0, 2).join(' '),
    'Net in Hand': r.netRealization,
    Transport: r.breakdown.transportCost,
    'Loading/Unloading': r.breakdown.loadingUnloadingCost,
    'Commission & Mandi Fee': r.breakdown.commissionCost + r.breakdown.mandiFeeCost,
    'Other Costs': r.breakdown.otherCosts,
  }));

  return (
    <div className="space-y-6" data-testid="net-realization-studio">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t.calculator.title}</h1>
          <p className="mt-1 text-sm opacity-80">
            Compare 2 to 4 mandis side-by-side after every real deduction.
          </p>
        </div>
        <AiEstimateBadge />
      </div>

      {/* Formula banner */}
      <div
        className="rounded-2xl border border-agri-500/30 bg-agri-500/10 px-4 py-3 font-mono text-xs font-semibold text-agri-800 dark:text-agri-200"
        data-testid="net-formula"
      >
        {t.calculator.formulaLabel}
      </div>

      {/* Controls */}
      <div className="glass-card flex flex-wrap items-end justify-between gap-4 rounded-2xl p-4">
        <div className="flex flex-wrap gap-4">
          <label className="text-xs font-bold">
            Commodity
            <select
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              className="mt-1 block h-11 rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            >
              {DEMO_COMMODITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold">
            Quantity (Quintals = {quantity * 100} kg)
            <input
              type="number"
              min={1}
              max={5000}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              data-testid="calc-quantity"
              className="mt-1 block h-11 w-36 rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            data-testid="download-calc-csv-btn"
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-agri-500/35 bg-agri-500/10 px-3.5 py-2.5 text-xs font-bold"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-agri-500/35 bg-agri-500/10 px-3.5 py-2.5 text-xs font-bold"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Share Summary
          </button>
          <button
            type="button"
            onClick={addMarketColumn}
            disabled={markets.length >= 4}
            data-testid="add-market-btn"
            className="touch-target inline-flex items-center gap-2 rounded-xl bg-agri-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add Market ({markets.length}/4)
          </button>
        </div>
      </div>

      {shareNote && (
        <p role="status" className="rounded-xl bg-agri-500/15 px-4 py-2 text-xs font-semibold">
          {shareNote}
        </p>
      )}

      {/* Best Net Summary */}
      {comparison.bestMarketId && (
        <div
          className="rounded-2xl border border-harvest-500/50 bg-gradient-to-r from-agri-800/80 to-harvest-900/40 p-5 text-white shadow-lg"
          data-testid="best-net-highlight"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-harvest-500 text-agri-950">
                <Award className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-harvest-300">
                  {t.calculator.bestNet}
                </p>
                <p className="font-display text-xl font-extrabold">
                  {
                    comparison.results.find((r) => r.marketId === comparison.bestMarketId)
                      ?.marketName
                  }
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold text-harvest-300">
                ₹{comparison.bestNetRealization.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-agri-100">
                +₹{comparison.advantageOverSecondBest.toLocaleString('en-IN')} more than 2nd best
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-side Market Inputs */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {markets.map((m, idx) => {
          const res = comparison.results[idx];
          const isBest = res?.marketId === comparison.bestMarketId;

          return (
            <div
              key={m.marketId}
              data-testid={`market-card-${idx}`}
              className={`glass-card flex flex-col justify-between rounded-2xl p-4 ${
                isBest ? 'ring-2 ring-harvest-500' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  {isBest ? (
                    <span className="rounded-full bg-harvest-500 px-2.5 py-0.5 text-[11px] font-extrabold text-agri-950">
                      BEST NET
                    </span>
                  ) : (
                    <span className="text-xs font-semibold opacity-70">Option #{idx + 1}</span>
                  )}
                  {markets.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeMarketColumn(idx)}
                      aria-label="Remove market"
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <label className="block text-xs font-semibold">
                  Market Name
                  <input
                    value={m.marketName}
                    onChange={(e) => updateMarketField(idx, 'marketName', e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm font-bold dark:bg-agri-950/70"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold">
                    Price (₹/Q)
                    <input
                      type="number"
                      value={m.pricePerQuintal}
                      onChange={(e) => updateMarketField(idx, 'pricePerQuintal', e.target.value)}
                      data-testid={`market-price-${idx}`}
                      className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm dark:bg-agri-950/70"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Transport (₹)
                    <input
                      type="number"
                      value={m.transportCost}
                      onChange={(e) => updateMarketField(idx, 'transportCost', e.target.value)}
                      data-testid={`market-transport-${idx}`}
                      className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm dark:bg-agri-950/70"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Loading/Unloading
                    <input
                      type="number"
                      value={m.loadingUnloadingCost}
                      onChange={(e) =>
                        updateMarketField(idx, 'loadingUnloadingCost', e.target.value)
                      }
                      className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm dark:bg-agri-950/70"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Commission (₹)
                    <input
                      type="number"
                      value={m.commissionCost}
                      onChange={(e) => updateMarketField(idx, 'commissionCost', e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm dark:bg-agri-950/70"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Mandi Fee (₹)
                    <input
                      type="number"
                      value={m.mandiFeeCost}
                      onChange={(e) => updateMarketField(idx, 'mandiFeeCost', e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm dark:bg-agri-950/70"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Other Costs (₹)
                    <input
                      type="number"
                      value={m.otherCosts}
                      onChange={(e) => updateMarketField(idx, 'otherCosts', e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-agri-500/30 bg-white/80 px-2.5 text-sm dark:bg-agri-950/70"
                    />
                  </label>
                </div>
              </div>

              {res && (
                <div className="mt-4 space-y-1 border-t border-agri-500/20 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="opacity-75">{t.calculator.grossRevenue}:</span>
                    <span className="font-semibold">
                      ₹{res.grossRevenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-rose-500">
                    <span>{t.calculator.totalCosts}:</span>
                    <span>−₹{res.totalCosts.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between pt-1 font-display text-base font-extrabold text-agri-600 dark:text-agri-300">
                    <span>{t.calculator.netRealization}:</span>
                    <span data-testid={`net-result-${idx}`}>
                      ₹{res.netRealization.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Breakdown Waterfall Chart */}
      {waterfallData.length > 0 && (
        <div className="glass-card rounded-2xl p-5">
          <h2 className="mb-3 inline-flex items-center gap-2 font-display text-lg font-bold">
            <Calculator className="h-5 w-5 text-harvest-500" />
            Gross Revenue Breakdown & Net Realization Waterfall (₹)
          </h2>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,195,155,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Net in Hand" stackId="a" fill="#2f854d" />
                <Bar dataKey="Transport" stackId="a" fill="#efad40" />
                <Bar dataKey="Loading/Unloading" stackId="a" fill="#fb923c" />
                <Bar dataKey="Commission & Mandi Fee" stackId="a" fill="#f97316" />
                <Bar dataKey="Other Costs" stackId="a" fill="#e11d48" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
