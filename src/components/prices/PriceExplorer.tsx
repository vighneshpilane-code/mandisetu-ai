'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown,
  BarChart2,
  Bell,
  Calculator,
  Download,
  Filter,
  LayoutGrid,
  RefreshCw,
  Table as TableIcon,
} from 'lucide-react';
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
import type { MarketPrice } from '@/types';
import { DemoDataBanner, QualityFlagPills, VerifiedDataBadge } from '@/components/shared/Badges';
import { CardSkeleton, TableSkeleton } from '@/components/shared/Skeletons';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';

interface PricesPayload {
  prices: MarketPrice[];
  isDemoData: boolean;
  sourceLabel: string;
  lastUpdated: string;
  fallbackReason?: string;
}

type SortKey = 'modalPrice' | 'minPrice' | 'maxPrice' | 'arrivalDate' | 'market';

export function PriceExplorer() {
  const [data, setData] = useState<PricesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineUsed, setOfflineUsed] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [stateFilter, setStateFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [commodityFilter, setCommodityFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [quantity, setQuantity] = useState(25);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [sortKey, setSortKey] = useState<SortKey>('modalPrice');
  const [sortAsc, setSortAsc] = useState(false);
  const [alertTargetPrice, setAlertTargetPrice] = useState<number>(4800);

  const loadPrices = () => {
    setLoading(true);
    setFetchError(null);
    fetch('/api/prices')
      .then(async (res) => {
        if (!res.ok) throw new Error(`Price feed HTTP ${res.status}`);
        return (await res.json()) as PricesPayload;
      })
      .then((payload: PricesPayload) => {
        setData(payload);
        setOfflineUsed(false);
        window.localStorage.setItem('mandisetu_last_prices', JSON.stringify(payload));
      })
      .catch((err) => {
        const cached = window.localStorage.getItem('mandisetu_last_prices');
        if (cached) {
          setData(JSON.parse(cached) as PricesPayload);
          setOfflineUsed(true);
        } else {
          setFetchError(
            err instanceof Error ? err.message : 'Unable to fetch mandi prices. Please retry.',
          );
        }
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    const savedAlert = window.localStorage.getItem('mandisetu_price_alert_inr');
    if (savedAlert && Number(savedAlert) > 0) setAlertTargetPrice(Number(savedAlert));
    loadPrices();
  }, []);

  const districts = useMemo(() => {
    const all = data?.prices ?? [];
    const filteredByState =
      stateFilter === 'All' ? all : all.filter((p) => p.state === stateFilter);
    return Array.from(new Set(filteredByState.map((p) => p.district))).sort();
  }, [data, stateFilter]);

  const grades = useMemo(() => {
    const all = data?.prices ?? [];
    return Array.from(new Set(all.map((p) => p.grade))).sort();
  }, [data]);

  const filteredPrices = useMemo(() => {
    const rows = (data?.prices ?? []).filter((p) => {
      if (stateFilter !== 'All' && p.state !== stateFilter) return false;
      if (districtFilter !== 'All' && p.district !== districtFilter) return false;
      if (commodityFilter !== 'All' && p.commodity !== commodityFilter) return false;
      if (gradeFilter !== 'All' && p.grade !== gradeFilter) return false;
      return true;
    });

    return [...rows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  }, [data, stateFilter, districtFilter, commodityFilter, gradeFilter, sortKey, sortAsc]);

  const chartData = useMemo(() => {
    return filteredPrices.slice(0, 8).map((p) => ({
      name: `${p.market.split(' ')[0]} (${p.commodity})`,
      Min: p.minPrice,
      Modal: p.modalPrice,
      Max: p.maxPrice,
    }));
  }, [filteredPrices]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const handleDownloadPricesCsv = () => {
    const header =
      'Market,State,District,Commodity,Variety,Grade,Min_INR,Max_INR,Modal_INR,ArrivalDate,Source';
    const rows = (data?.prices ?? []).map(
      (p) =>
        `"${p.market}","${p.state}","${p.district}","${p.commodity}","${p.variety}","${p.grade}",${p.minPrice},${p.maxPrice},${p.modalPrice},${p.arrivalDate},"${p.source}"`,
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mandisetu-mandi-prices.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton rows={2} />
        <TableSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="price-explorer">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            Market Price Intelligence & Comparison
          </h1>
          <p className="text-sm opacity-75">
            Compare verified mandi prices per Quintal across states, districts, varieties, and
            grades.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadPrices}
            className="touch-target inline-flex items-center gap-1.5 rounded-2xl border border-agri-500/35 bg-agri-500/10 px-3.5 py-2.5 text-xs font-bold"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh Feed
          </button>
          <button
            type="button"
            onClick={handleDownloadPricesCsv}
            className="touch-target inline-flex items-center gap-1.5 rounded-2xl border border-agri-500/35 bg-agri-500/10 px-3.5 py-2.5 text-xs font-bold"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
          <Link
            href={`/dashboard/calculator?commodity=${encodeURIComponent(
              commodityFilter === 'All' ? 'Soybean' : commodityFilter,
            )}`}
            className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-4 py-2.5 text-sm font-bold text-agri-950 shadow"
          >
            <Calculator className="h-4 w-4" />
            Compare Net Profit
          </Link>
        </div>
      </div>

      {/* Price Target Alert Bar */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Bell className="h-4 w-4 text-harvest-500" aria-hidden="true" />
          <span className="font-bold">Price Alert Threshold (₹/Q):</span>
          <input
            type="number"
            aria-label="Target price alert in INR per quintal"
            min={100}
            value={alertTargetPrice}
            onChange={(e) => {
              const val = Math.max(100, Number(e.target.value) || 100);
              setAlertTargetPrice(val);
              window.localStorage.setItem('mandisetu_price_alert_inr', String(val));
            }}
            className="h-9 w-28 rounded-lg border border-agri-500/30 bg-[var(--bg-primary)] px-2.5 font-bold"
          />
        </div>
        <span className="font-semibold text-agri-700 dark:text-agri-300">
          {filteredPrices.filter((p) => p.modalPrice >= alertTargetPrice).length} matching mandi
          quotes meet or exceed ₹{alertTargetPrice.toLocaleString('en-IN')}/Q
        </span>
      </div>

      {data && (
        <div
          data-testid="price-source-timestamp"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-agri-500/20 bg-agri-500/5 px-4 py-2 text-xs"
        >
          <span>
            <strong>Source:</strong> {data.sourceLabel}{' '}
            {data.isDemoData ? '(Demo Fallback Active)' : '(Live Upstream Feed)'}
          </span>
          <span className="opacity-80">
            <strong>Last Updated:</strong>{' '}
            {new Date(data.lastUpdated).toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </span>
        </div>
      )}

      {fetchError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          <span>API Error: {fetchError}</span>
          <button
            type="button"
            onClick={loadPrices}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
          >
            Retry Feed
          </button>
        </div>
      )}

      {data?.isDemoData && <DemoDataBanner reason={data.fallbackReason} />}
      {offlineUsed && (
        <div className="rounded-xl border border-saffron-500/40 bg-saffron-500/15 px-4 py-2 text-xs font-semibold">
          Offline Mode: Showing last cached mandi prices from your device.
        </div>
      )}

      {/* Filters */}
      <div className="glass-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-agri-600 dark:text-agri-300">
            <Filter className="h-3.5 w-3.5" />
            Filter & Compare
          </span>
          <div className="flex items-center gap-1 rounded-xl border border-agri-500/25 p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === 'table' ? 'bg-agri-600 text-white' : ''
              }`}
            >
              <TableIcon className="inline h-3.5 w-3.5 mr-1" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === 'cards' ? 'bg-agri-600 text-white' : ''
              }`}
            >
              <LayoutGrid className="inline h-3.5 w-3.5 mr-1" />
              Cards
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold">
            State
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('All');
              }}
              data-testid="filter-state"
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            >
              <option value="All">All States</option>
              {DEMO_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold">
            District
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              data-testid="filter-district"
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            >
              <option value="All">All Districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold">
            Commodity
            <select
              value={commodityFilter}
              onChange={(e) => setCommodityFilter(e.target.value)}
              data-testid="filter-commodity"
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            >
              <option value="All">All Commodities</option>
              {DEMO_COMMODITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold">
            Grade
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            >
              <option value="All">All Grades</option>
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs font-semibold">
            Your Lot Quantity (Quintals)
            <input
              type="number"
              min={1}
              max={5000}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
            />
          </label>
        </div>
      </div>

      {/* Price Chart */}
      {chartData.length > 0 && (
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
              <BarChart2 className="h-5 w-5 text-harvest-500" />
              Min / Modal / Max Price Comparison (₹ / Quintal)
            </h2>
            <VerifiedDataBadge source={data?.sourceLabel} />
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,195,155,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Min" fill="#56a36e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Modal" fill="#efad40" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Max" fill="#f97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Table, Cards, or Empty State */}
      {filteredPrices.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center text-sm space-y-3">
          <p className="font-bold">No mandi quotes match your current filter selection.</p>
          <p className="text-xs opacity-75">
            Try switching State, District, Commodity, or Grade back to All.
          </p>
          <button
            type="button"
            onClick={() => {
              setStateFilter('All');
              setDistrictFilter('All');
              setCommodityFilter('All');
              setGradeFilter('All');
            }}
            className="rounded-xl bg-agri-600 px-4 py-2 text-xs font-bold text-white hover:bg-agri-500"
          >
            Reset All Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="glass-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm" data-testid="price-comparison-table">
              <thead className="border-b border-agri-500/20 bg-agri-500/10 text-xs uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('market')}
                      className="inline-flex items-center gap-1 font-bold"
                    >
                      Market / District <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="p-3.5">Commodity & Variety/Grade</th>
                  <th className="p-3.5">Unit</th>
                  <th className="p-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('minPrice')}
                      className="inline-flex items-center gap-1 font-bold"
                    >
                      Min <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="p-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('modalPrice')}
                      className="inline-flex items-center gap-1 font-bold"
                    >
                      Modal Price <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="p-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('maxPrice')}
                      className="inline-flex items-center gap-1 font-bold"
                    >
                      Max <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="p-3.5">Est. Gross ({quantity}Q)</th>
                  <th className="p-3.5">Date & Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-agri-500/15">
                {filteredPrices.map((row) => (
                  <tr key={row.id} className="hover:bg-agri-500/5">
                    <td className="p-3.5">
                      <p className="font-bold">{row.market}</p>
                      <p className="text-xs opacity-75">
                        {row.district}, {row.state}
                      </p>
                      <QualityFlagPills
                        isStale={row.qualityFlags.isStale}
                        isOutlier={row.qualityFlags.isOutlier}
                        ageDays={row.qualityFlags.ageDays}
                      />
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold">{row.commodity}</p>
                      <p className="text-xs opacity-75">
                        {row.variety} • {row.grade}
                      </p>
                    </td>
                    <td className="p-3.5 text-xs font-semibold">{row.unit}</td>
                    <td className="p-3.5">₹{row.minPrice.toLocaleString('en-IN')}</td>
                    <td className="p-3.5 font-display text-base font-extrabold text-harvest-500">
                      ₹{row.modalPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="p-3.5">₹{row.maxPrice.toLocaleString('en-IN')}</td>
                    <td className="p-3.5 font-semibold text-agri-600 dark:text-agri-300">
                      ₹{(row.modalPrice * quantity).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3.5 text-xs">
                      <VerifiedDataBadge source={row.source} arrivalDate={row.arrivalDate} />
                      <p className="mt-1 opacity-70">
                        Updated: {new Date(row.lastUpdated).toLocaleTimeString()}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPrices.map((row) => (
            <div key={row.id} className="glass-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold">{row.market}</h3>
                    <p className="text-xs opacity-75">
                      {row.district}, {row.state}
                    </p>
                  </div>
                  <span className="rounded-lg bg-agri-500/15 px-2.5 py-1 text-xs font-bold">
                    {row.commodity}
                  </span>
                </div>

                <p className="mt-2 text-xs opacity-80">
                  Variety: <strong>{row.variety}</strong> • Grade: <strong>{row.grade}</strong> •
                  Unit: <strong>{row.unit}</strong>
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-agri-500/10 p-3 text-center">
                  <div>
                    <p className="text-[11px] opacity-70">Min</p>
                    <p className="font-bold">₹{row.minPrice}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-harvest-500 font-bold">Modal</p>
                    <p className="font-display text-lg font-extrabold text-harvest-500">
                      ₹{row.modalPrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] opacity-70">Max</p>
                    <p className="font-bold">₹{row.maxPrice}</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-agri-500/15 pt-3 text-xs">
                <QualityFlagPills
                  isStale={row.qualityFlags.isStale}
                  isOutlier={row.qualityFlags.isOutlier}
                  ageDays={row.qualityFlags.ageDays}
                />
                <VerifiedDataBadge source={row.source} arrivalDate={row.arrivalDate} />
                <p className="opacity-70">
                  Last updated: {new Date(row.lastUpdated).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
