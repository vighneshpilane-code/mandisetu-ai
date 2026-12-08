'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarRange,
  CheckCircle2,
  Droplets,
  IndianRupee,
  Milk,
  Plus,
  RefreshCw,
  Trash2,
  Wheat,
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
import { useApp } from '@/components/providers/AppProvider';
import {
  buildDairyFinanceSyncEntries,
  calculateDailyFeedRation,
  calculateMilkShiftPayout,
  DAIRY_HERD_STORAGE_KEY,
  DAIRY_LOGS_STORAGE_KEY,
  DEFAULT_DAIRY_HERD,
  DEFAULT_MILK_LOGS,
  summarizeDairyHerd,
  type CattleSpecies,
  type CattleStatus,
  type DairyAnimal,
  type MilkCollectionLog,
  type MilkShift,
} from '@/lib/domain/dairy';
import {
  DEFAULT_ANNUAL_FINANCE_ENTRIES,
  FINANCE_STORAGE_KEY,
  type AnnualFinanceEntry,
} from '@/lib/domain/farmer-finance';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function DairyModeStudio() {
  const { dairyMode, setDairyMode } = useApp();
  const [herd, setHerd] = useState<DairyAnimal[]>(DEFAULT_DAIRY_HERD);
  const [logs, setLogs] = useState<MilkCollectionLog[]>(DEFAULT_MILK_LOGS);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Fat/SNF Milk Shift Calculator State
  const [shiftSpecies, setShiftSpecies] = useState<CattleSpecies>('Buffalo');
  const [shiftTime, setShiftTime] = useState<MilkShift>('Morning');
  const [litres, setLitres] = useState('14');
  const [fatPct, setFatPct] = useState('7.2');
  const [snfPct, setSnfPct] = useState('9.1');

  // Add Animal Form State
  const [animalName, setAnimalName] = useState('');
  const [animalSpecies, setAnimalSpecies] = useState<CattleSpecies>('Buffalo');
  const [animalBreed, setAnimalBreed] = useState('Murrah');
  const [animalYield, setAnimalYield] = useState('12');

  useEffect(() => {
    try {
      const savedHerd = window.localStorage.getItem(DAIRY_HERD_STORAGE_KEY);
      if (savedHerd) {
        const parsed = JSON.parse(savedHerd) as DairyAnimal[];
        if (Array.isArray(parsed) && parsed.length > 0) setHerd(parsed);
      }
      const savedLogs = window.localStorage.getItem(DAIRY_LOGS_STORAGE_KEY);
      if (savedLogs) {
        const parsedLogs = JSON.parse(savedLogs) as MilkCollectionLog[];
        if (Array.isArray(parsedLogs) && parsedLogs.length > 0) setLogs(parsedLogs);
      }
    } catch {
      // ignore invalid storage payload
    }
  }, []);

  const persistHerd = (next: DairyAnimal[]) => {
    setHerd(next);
    try {
      window.localStorage.setItem(DAIRY_HERD_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota failure
    }
  };

  const persistLogs = (next: MilkCollectionLog[]) => {
    setLogs(next);
    try {
      window.localStorage.setItem(DAIRY_LOGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota failure
    }
  };

  const summary = useMemo(() => summarizeDairyHerd(herd, logs), [herd, logs]);
  const feedRation = useMemo(() => calculateDailyFeedRation(herd), [herd]);

  const liveShiftQuote = useMemo(
    () =>
      calculateMilkShiftPayout(
        shiftSpecies,
        Number(litres) || 0,
        Number(fatPct) || 4.0,
        Number(snfPct) || 8.5,
      ),
    [shiftSpecies, litres, fatPct, snfPct],
  );

  const seasonalDairyProjection = useMemo(() => {
    const monthlyBaseRev = summary.estimatedDailyRevenue * 26;
    const monthlyBaseFeed = summary.estimatedDailyFeedCost * 30;
    const factors: Array<{ month: string; factor: number }> = [
      { month: 'Apr', factor: 0.9 },
      { month: 'May', factor: 0.85 },
      { month: 'Jun', factor: 0.92 },
      { month: 'Jul', factor: 1.0 },
      { month: 'Aug', factor: 1.04 },
      { month: 'Sep', factor: 1.02 },
      { month: 'Oct', factor: 1.08 },
      { month: 'Nov', factor: 1.1 },
      { month: 'Dec', factor: 1.15 },
      { month: 'Jan', factor: 1.12 },
      { month: 'Feb', factor: 1.05 },
      { month: 'Mar', factor: 0.98 },
    ];

    return factors.map((item) => {
      const revenue = Math.round(monthlyBaseRev * item.factor);
      const feedCost = Math.round(monthlyBaseFeed * (item.factor < 0.92 ? 1.05 : 1.0));
      return {
        month: item.month,
        milkRevenue: revenue,
        feedCost,
        netDairyProfit: revenue - feedCost,
      };
    });
  }, [summary]);

  const handleLogMilkShift = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(litres);
    if (!Number.isFinite(qty) || qty <= 0) return;

    const newLog: MilkCollectionLog = {
      id: `log-${Date.now()}`,
      dateLabel: 'Just Now',
      shift: shiftTime,
      species: shiftSpecies,
      litres: Math.round(qty * 10) / 10,
      fatPct: Number(fatPct) || 4.0,
      snfPct: Number(snfPct) || 8.5,
      ratePerLitre: liveShiftQuote.ratePerLitre,
      totalPayout: liveShiftQuote.totalPayout,
    };

    persistLogs([newLog, ...logs]);
    setSyncMessage(
      `Logged ${newLog.shift} ${newLog.species} collection: ${newLog.litres}L @ ₹${newLog.ratePerLitre}/L = ${formatInr(newLog.totalPayout)}.`,
    );
  };

  const handleAddAnimal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = animalName.trim();
    if (!cleanName) return;

    const newAnimal: DairyAnimal = {
      id: `cattle-${Date.now()}`,
      tagNumber: `MH-15-${animalSpecies === 'Buffalo' ? 'BUF' : 'COW'}-${herd.length + 1}`,
      name: cleanName,
      species: animalSpecies,
      breed: animalBreed.trim() || (animalSpecies === 'Buffalo' ? 'Murrah' : 'Gir'),
      status: 'Milking',
      dailyMilkLitres: Math.max(0, Number(animalYield) || 10),
      avgFatPct: animalSpecies === 'Buffalo' ? 7.0 : 4.4,
      avgSnfPct: animalSpecies === 'Buffalo' ? 9.0 : 8.5,
      dailyFeedCost: animalSpecies === 'Buffalo' ? 190 : 160,
    };

    persistHerd([newAnimal, ...herd]);
    setAnimalName('');
    setSyncMessage(`Added ${newAnimal.name} (${newAnimal.breed} ${newAnimal.species}) to herd.`);
  };

  const handleCycleStatus = (id: string) => {
    const order: CattleStatus[] = ['Milking', 'Dry', 'Pregnant'];
    const updated = herd.map((animal) => {
      if (animal.id !== id) return animal;
      const nextStatus: CattleStatus =
        order[(order.indexOf(animal.status) + 1) % order.length] ?? 'Milking';
      return {
        ...animal,
        status: nextStatus,
        dailyMilkLitres: nextStatus === 'Milking' ? Math.max(8, animal.dailyMilkLitres || 10) : 0,
      };
    });
    persistHerd(updated);
  };

  const handleRemoveAnimal = (id: string) => {
    persistHerd(herd.filter((a) => a.id !== id));
  };

  const handleSyncToYearFinance = () => {
    let currentFinance: AnnualFinanceEntry[] = DEFAULT_ANNUAL_FINANCE_ENTRIES;
    try {
      const saved = window.localStorage.getItem(FINANCE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AnnualFinanceEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) currentFinance = parsed;
      }
    } catch {
      // fallback to defaults
    }

    const nonDairy = currentFinance.filter((e) => e.stream !== 'Dairy');
    const dairyRows = buildDairyFinanceSyncEntries(herd, logs);
    try {
      window.localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify([...nonDairy, ...dairyRows]));
    } catch {
      // ignore quota
    }
    setDairyMode(true);
    setSyncMessage(
      `Synced annual Dairy Mode income (~${formatInr(summary.projectedAnnualMilkRevenue)}/yr est.) to Farmer Finance of the Year!`,
    );
  };

  const handleResetDairyDemo = () => {
    persistHerd(DEFAULT_DAIRY_HERD);
    persistLogs(DEFAULT_MILK_LOGS);
    setSyncMessage('Reset herd & milk collection logs to sample data.');
  };

  return (
    <div className="space-y-6" data-testid="dairy-mode-studio">
      {/* Header */}
      <div className="glass-card rounded-3xl border border-sky-500/30 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                <Milk className="h-3.5 w-3.5" aria-hidden="true" />
                Integrated Livestock &amp; Milk Co-op Mode
              </span>
              {dairyMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Active Workspace Mode
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
              Dairy Mode — Milk Fat/SNF, Herd &amp; Fodder Profit
            </h1>
            <p className="mt-1 max-w-2xl text-sm opacity-80">
              Calculate morning/evening milk cooperative Fat &amp; SNF rates, manage your cows and
              buffaloes, plan balanced green/dry fodder rations, and sync cashflow into Annual Farm
              Finance.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDairyMode(!dairyMode)}
              data-testid="dairy-studio-mode-switch"
              className={`touch-target inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition ${
                dairyMode
                  ? 'bg-sky-600 text-white shadow-lg'
                  : 'border border-sky-500/40 bg-sky-500/15 text-sky-700 dark:text-sky-300'
              }`}
            >
              <Milk className="h-4 w-4" aria-hidden="true" />
              {dairyMode ? 'Dairy Mode: ON' : 'Enable Dairy Mode'}
            </button>

            <button
              type="button"
              onClick={handleSyncToYearFinance}
              data-testid="dairy-sync-finance-btn"
              className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-harvest-500 px-4 py-2.5 text-xs font-extrabold text-white shadow"
            >
              <CalendarRange className="h-4 w-4" aria-hidden="true" />
              Sync to Year Finance
            </button>

            <Link
              href="/dashboard/finance"
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/35 px-4 py-2.5 text-xs font-bold"
            >
              Open Year Finance
            </Link>
          </div>
        </div>

        {syncMessage && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs font-semibold text-sky-700 dark:text-sky-300"
          >
            {syncMessage}
          </p>
        )}
      </div>

      {/* Daily Dairy KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs font-semibold opacity-75">Daily Herd Milk Yield</p>
          <p
            className="mt-2 font-display text-3xl font-extrabold text-sky-600 dark:text-sky-400"
            data-testid="dairy-daily-litres"
          >
            {summary.totalDailyLitres} L/day
          </p>
          <p className="mt-1 text-xs opacity-75">
            Buffalo {summary.buffaloDailyLitres}L • Cow {summary.cowDailyLitres}L (
            {summary.milkingAnimals}/{summary.totalAnimals} milking)
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs font-semibold opacity-75">Est. Daily Milk Revenue</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatInr(summary.estimatedDailyRevenue)}
          </p>
          <p className="mt-1 text-xs opacity-75">
            ~{formatInr(summary.projectedAnnualMilkRevenue)} projected / 305-day lactation
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <p className="text-xs font-semibold opacity-75">Daily Feed &amp; Care Cost</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            {formatInr(summary.estimatedDailyFeedCost)}
          </p>
          <p className="mt-1 text-xs opacity-75">
            Green {feedRation.greenFodderKg}kg • Dry {feedRation.dryFodderKg}kg / day
          </p>
        </div>

        <div className="glass-card rounded-3xl border-2 border-sky-500/40 p-5">
          <div className="flex items-center justify-between text-xs font-semibold opacity-75">
            <span>Net Dairy Margin</span>
            <IndianRupee className="h-4 w-4 text-harvest-500" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-harvest-600 dark:text-harvest-400">
            {formatInr(summary.estimatedDailyNetMargin)}/day
          </p>
          <p className="mt-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
            ~{formatInr(summary.projectedMonthlyNetProfit)} / month net profit
          </p>
        </div>
      </div>

      {/* Fat/SNF Calculator + Herd Fodder Ration */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleLogMilkShift}
          data-testid="milk-rate-form"
          className="glass-card space-y-4 rounded-3xl p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">
              Milk Fat / SNF Rate &amp; Shift Logger
            </h2>
            <span className="rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
              Co-op Formula
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-xs font-semibold">Milk Species</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Buffalo', 'Cow'] as CattleSpecies[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setShiftSpecies(sp);
                      if (sp === 'Buffalo') {
                        setFatPct('7.2');
                        setSnfPct('9.1');
                      } else {
                        setFatPct('4.3');
                        setSnfPct('8.5');
                      }
                    }}
                    className={`touch-target rounded-xl py-2 text-xs font-bold transition ${
                      shiftSpecies === sp
                        ? 'bg-sky-600 text-white shadow'
                        : 'border border-agri-500/25 bg-agri-500/10'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold">Collection Shift</span>
              <div className="grid grid-cols-2 gap-2">
                {(['Morning', 'Evening'] as MilkShift[]).map((sh) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => setShiftTime(sh)}
                    className={`touch-target rounded-xl py-2 text-xs font-bold transition ${
                      shiftTime === sh
                        ? 'bg-agri-600 text-white shadow'
                        : 'border border-agri-500/25 bg-agri-500/10'
                    }`}
                  >
                    {sh}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="text-xs font-semibold">
              Quantity (L)
              <input
                type="number"
                step="0.5"
                min={0.5}
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                data-testid="milk-litres-input"
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
              />
            </label>
            <label className="text-xs font-semibold">
              Fat (%)
              <input
                type="number"
                step="0.1"
                min={2.5}
                max={10.5}
                value={fatPct}
                onChange={(e) => setFatPct(e.target.value)}
                data-testid="milk-fat-input"
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
              />
            </label>
            <label className="text-xs font-semibold">
              SNF (%)
              <input
                type="number"
                step="0.1"
                min={7.0}
                max={10.5}
                value={snfPct}
                onChange={(e) => setSnfPct(e.target.value)}
                data-testid="milk-snf-input"
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs opacity-75">{liveShiftQuote.fatBonusNote}</p>
                <p className="font-display text-xl font-extrabold text-sky-700 dark:text-sky-300">
                  Rate: ₹{liveShiftQuote.ratePerLitre} / Litre
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs opacity-75">Shift Payout</p>
                <p
                  className="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400"
                  data-testid="milk-shift-payout"
                >
                  {formatInr(liveShiftQuote.totalPayout)}
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            data-testid="log-milk-shift-btn"
            className="touch-target inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 text-sm font-extrabold text-white shadow hover:bg-sky-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Log {shiftTime} {shiftSpecies} Collection
          </button>
        </form>

        {/* Daily Balanced Feed & Fodder Plan */}
        <div className="glass-card flex flex-col justify-between space-y-4 rounded-3xl p-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
                <Wheat className="h-5 w-5 text-harvest-500" aria-hidden="true" />
                Daily Herd Ration &amp; Water Plan
              </h2>
              <span className="text-xs font-semibold opacity-75">
                {feedRation.milkingCount} Milking • {feedRation.dryOrPregnantCount} Dry/Pregnant
              </span>
            </div>
            <p className="mt-1 text-xs opacity-75">
              ICAR/NDDB balanced green fodder + concentrate requirement based on your active herd
              yield.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-agri-500/10 p-4">
                <p className="text-xs opacity-75">Green Fodder (Napier/Berseem)</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-agri-600 dark:text-agri-300">
                  {feedRation.greenFodderKg} kg/day
                </p>
              </div>
              <div className="rounded-2xl bg-harvest-500/15 p-4">
                <p className="text-xs opacity-75">Dry Fodder (Karbi / Bhusa)</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-harvest-600 dark:text-harvest-300">
                  {feedRation.dryFodderKg} kg/day
                </p>
              </div>
              <div className="rounded-2xl bg-sky-500/10 p-4">
                <p className="text-xs opacity-75">Concentrate (Dana / Khal)</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-sky-700 dark:text-sky-300">
                  {feedRation.concentrateKg} kg/day
                </p>
                <p className="text-[11px] opacity-75">
                  + {feedRation.mineralMixGrams}g Mineral Mix
                </p>
              </div>
              <div className="rounded-2xl bg-cyan-500/10 p-4">
                <p className="inline-flex items-center gap-1 text-xs opacity-75">
                  <Droplets className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
                  Clean Drinking Water
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-cyan-600 dark:text-cyan-300">
                  {feedRation.waterLitres} L/day
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-agri-500/20 px-4 py-3 text-xs">
            <span>
              Total logged recent shifts: <strong>{summary.loggedTotalLitres} L</strong> (
              <strong>{formatInr(summary.loggedTotalPayout)}</strong>)
            </span>
            <button
              type="button"
              onClick={handleResetDairyDemo}
              className="inline-flex items-center gap-1 font-bold text-agri-600 hover:underline dark:text-agri-300"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Sample Herd
            </button>
          </div>
        </div>
      </div>

      {/* Annual Dairy Projection Chart + Recent Logs */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-3xl p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-bold">
            12-Month Dairy Milk Revenue vs Feed Cost Projection
          </h2>
          <p className="mb-4 text-xs opacity-75">
            Winter flush months (Oct–Jan) deliver peak Fat% and cooperative bonuses.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={seasonalDairyProjection}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(v: number) => formatInr(v)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(2,132,199,0.4)',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                  }}
                />
                <Legend />
                <Bar
                  dataKey="milkRevenue"
                  name="Milk Payout (₹)"
                  fill="#0284c7"
                  radius={[6, 6, 0, 0]}
                />
                <Bar dataKey="feedCost" name="Feed Cost (₹)" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="netDairyProfit"
                  name="Net Dairy Profit (₹)"
                  fill="#4f8f2a"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Collection Logs */}
        <div className="glass-card rounded-3xl p-6">
          <h2 className="font-display text-lg font-bold">Recent Milk Slips</h2>
          <div className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-2xl bg-agri-500/10 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold">
                    {log.species} • {log.shift} ({log.dateLabel})
                  </p>
                  <p className="opacity-75">
                    {log.litres}L • Fat {log.fatPct}% • SNF {log.snfPct}% (@₹{log.ratePerLitre}/L)
                  </p>
                </div>
                <span className="font-display text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatInr(log.totalPayout)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Herd Management + Add Cattle */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">
            Herd Register ({herd.length} Cattle) — Tap status to cycle Milking / Dry / Pregnant
          </h2>
        </div>

        <form onSubmit={handleAddAnimal} className="mt-4 grid gap-3 sm:grid-cols-6">
          <input
            type="text"
            required
            aria-label="Cattle name"
            placeholder="Name (e.g. Radha)"
            value={animalName}
            onChange={(e) => setAnimalName(e.target.value)}
            data-testid="add-animal-name"
            className="rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2 text-xs sm:col-span-2"
          />
          <select
            aria-label="Cattle species"
            value={animalSpecies}
            onChange={(e) => setAnimalSpecies(e.target.value as CattleSpecies)}
            className="rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2 text-xs"
          >
            <option value="Buffalo">Buffalo</option>
            <option value="Cow">Cow</option>
          </select>
          <input
            type="text"
            aria-label="Cattle breed"
            placeholder="Breed (Murrah/Gir)"
            value={animalBreed}
            onChange={(e) => setAnimalBreed(e.target.value)}
            className="rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            step="0.5"
            aria-label="Daily milk yield in litres"
            placeholder="Milk L/day"
            value={animalYield}
            onChange={(e) => setAnimalYield(e.target.value)}
            className="rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            data-testid="add-animal-btn"
            className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-agri-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-agri-500"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Cattle
          </button>
        </form>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {herd.map((animal) => (
            <div
              key={animal.id}
              className="flex flex-col justify-between rounded-2xl border border-agri-500/20 bg-agri-500/5 p-4 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] opacity-65">{animal.tagNumber}</span>
                  <h3 className="font-display text-base font-bold">
                    {animal.name} • {animal.breed}
                  </h3>
                  <p className="opacity-75">
                    {animal.species} • Fat {animal.avgFatPct}% / SNF {animal.avgSnfPct}%
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCycleStatus(animal.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    animal.status === 'Milking'
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : animal.status === 'Pregnant'
                        ? 'bg-harvest-500/20 text-harvest-700 dark:text-harvest-300'
                        : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {animal.status}
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-agri-500/15 pt-2.5">
                <span>
                  Yield: <strong>{animal.dailyMilkLitres} L/day</strong> • Feed ₹
                  {animal.dailyFeedCost}/day
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveAnimal(animal.id)}
                  aria-label={`Remove ${animal.name}`}
                  className="rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
