'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  Download,
  IndianRupee,
  Milk,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck,
  Trash2,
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
  computeAnnualFinanceSummary,
  computeCategoryBreakdown,
  computeKccComparison,
  computeMonthlyCashflow,
  DEFAULT_ANNUAL_FINANCE_ENTRIES,
  EXPENSE_CATEGORIES,
  exportFinanceCsv,
  FINANCE_STORAGE_KEY,
  FINANCIAL_YEAR_MONTHS,
  INCOME_CATEGORIES,
  type AnnualFinanceEntry,
  type FinanceCategory,
  type FinanceEntryType,
  type FinanceStream,
  type FinancialMonth,
} from '@/lib/domain/farmer-finance';
import {
  buildDairyFinanceSyncEntries,
  DAIRY_HERD_STORAGE_KEY,
  DAIRY_LOGS_STORAGE_KEY,
  DEFAULT_DAIRY_HERD,
  DEFAULT_MILK_LOGS,
  type DairyAnimal,
  type MilkCollectionLog,
} from '@/lib/domain/dairy';

type StreamFilter = 'All' | 'Crop' | 'Dairy' | 'Subsidy';

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function AnnualFinanceStudio() {
  const { dairyMode, setDairyMode } = useApp();
  const [entries, setEntries] = useState<AnnualFinanceEntry[]>(DEFAULT_ANNUAL_FINANCE_ENTRIES);
  const [streamFilter, setStreamFilter] = useState<StreamFilter>('All');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Add entry form state
  const [month, setMonth] = useState<FinancialMonth>('Oct');
  const [entryType, setEntryType] = useState<FinanceEntryType>('income');
  const [category, setCategory] = useState<FinanceCategory>('Crop Sales');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('18500');

  // KCC interest comparison state
  const [kccPrincipal, setKccPrincipal] = useState(180000);
  const [kccMonths, setKccMonths] = useState(12);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FINANCE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AnnualFinanceEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setEntries(parsed);
        }
      }
    } catch {
      // ignore invalid storage payload
    }
  }, []);

  const persistEntries = (next: AnnualFinanceEntry[]) => {
    setEntries(next);
    try {
      window.localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota failure
    }
  };

  const filteredEntries = useMemo(() => {
    if (streamFilter === 'All') return entries;
    return entries.filter((e) => e.stream === streamFilter);
  }, [entries, streamFilter]);

  const summary = useMemo(() => computeAnnualFinanceSummary(filteredEntries), [filteredEntries]);
  const monthlyCashflow = useMemo(() => computeMonthlyCashflow(filteredEntries), [filteredEntries]);
  const incomeBreakdown = useMemo(
    () => computeCategoryBreakdown(filteredEntries, 'income'),
    [filteredEntries],
  );
  const expenseBreakdown = useMemo(
    () => computeCategoryBreakdown(filteredEntries, 'expense'),
    [filteredEntries],
  );
  const kccComparison = useMemo(
    () => computeKccComparison(kccPrincipal, kccMonths),
    [kccPrincipal, kccMonths],
  );

  const handleTypeChange = (nextType: FinanceEntryType) => {
    setEntryType(nextType);
    setCategory(nextType === 'income' ? 'Crop Sales' : 'Seeds & Saplings');
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return;

    let stream: FinanceStream = 'Crop';
    if (category === 'Dairy & Milk' || category === 'Cattle Feed & Vet') {
      stream = 'Dairy';
    } else if (category === 'Govt Scheme / Subsidy' || category === 'FPO Bonus / Patronage') {
      stream = 'Subsidy';
    } else if (category === 'KCC / Loan Interest') {
      stream = 'Finance';
    }

    const newEntry: AnnualFinanceEntry = {
      id: `fy-${Date.now()}`,
      month,
      type: entryType,
      stream,
      category,
      description: description.trim() || `${category} (${month})`,
      amount: Math.round(numericAmount),
    };

    persistEntries([newEntry, ...entries]);
    setDescription('');
    setSyncNotice(
      `Added ${entryType} entry: ${newEntry.description} (${formatInr(newEntry.amount)})`,
    );
  };

  const handleDeleteEntry = (id: string) => {
    persistEntries(entries.filter((e) => e.id !== id));
  };

  const handleSyncDairyCashflow = () => {
    let herd: DairyAnimal[] = DEFAULT_DAIRY_HERD;
    let logs: MilkCollectionLog[] = DEFAULT_MILK_LOGS;

    try {
      const savedHerd = window.localStorage.getItem(DAIRY_HERD_STORAGE_KEY);
      if (savedHerd) herd = JSON.parse(savedHerd) as DairyAnimal[];
      const savedLogs = window.localStorage.getItem(DAIRY_LOGS_STORAGE_KEY);
      if (savedLogs) logs = JSON.parse(savedLogs) as MilkCollectionLog[];
    } catch {
      // fallback to default dairy herd
    }

    const syncedDairyRows = buildDairyFinanceSyncEntries(herd, logs);
    const nonDairyRows = entries.filter((e) => e.stream !== 'Dairy');
    persistEntries([...nonDairyRows, ...syncedDairyRows]);
    setDairyMode(true);
    setSyncNotice(
      `Synced 12 months of Dairy Mode income & feed costs (${syncedDairyRows.length} entries) and enabled Dairy Mode.`,
    );
  };

  const handleResetDemoYear = () => {
    persistEntries(DEFAULT_ANNUAL_FINANCE_ENTRIES);
    setSyncNotice('Restored FY 2025-26 baseline Crop + Dairy + Subsidy ledger.');
  };

  const handleDownloadCsv = () => {
    const csv = exportFinanceCsv(filteredEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mandisetu-farmer-finance-fy25-26.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const availableCategories = entryType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6" data-testid="annual-finance-studio">
      {/* Header Banner */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-harvest-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-harvest-600 dark:text-harvest-300">
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
              FY 2025–26 • Apr to Mar Annual Farm Ledger
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
              Farmer Finance of the Year
            </h1>
            <p className="mt-1 max-w-2xl text-sm opacity-80">
              Track full-year crop harvests (Kharif, Rabi, Zaid), monthly cooperative Dairy milk
              income, PM-KISAN &amp; FPO patronage, and KCC interest savings in one annual cashflow.
            </p>
          </div>

          <div className="print:hidden flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSyncDairyCashflow}
              data-testid="sync-dairy-to-finance-btn"
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-300"
            >
              <Milk className="h-4 w-4" aria-hidden="true" />
              Sync Dairy Mode Cashflow
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/35 bg-agri-500/10 px-4 py-2.5 text-xs font-bold"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export FY CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/35 px-4 py-2.5 text-xs font-bold"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print FY Report
            </button>
          </div>
        </div>

        {syncNotice && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-agri-500/30 bg-agri-500/10 px-4 py-2.5 text-xs font-semibold text-agri-700 dark:text-agri-300"
          >
            {syncNotice}
          </p>
        )}

        {/* Filter Pills + Dairy Quick Link */}
        <div className="print:hidden mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter annual cashflow">
            {(['All', 'Crop', 'Dairy', 'Subsidy'] as StreamFilter[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setStreamFilter(mode)}
                data-testid={`finance-filter-${mode.toLowerCase()}`}
                className={`touch-target rounded-full px-4 py-2 text-xs font-bold transition ${
                  streamFilter === mode
                    ? 'bg-agri-600 text-white shadow'
                    : 'border border-agri-500/30 bg-agri-500/10 hover:bg-agri-500/20'
                }`}
              >
                {mode === 'All' ? 'All Year (Crop + Dairy)' : `${mode} Stream`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/dairy"
              className={`touch-target inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                dairyMode
                  ? 'bg-sky-600 text-white shadow'
                  : 'border border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
              }`}
            >
              <Milk className="h-3.5 w-3.5" aria-hidden="true" />
              Open Dairy Mode Studio
            </Link>
            <button
              type="button"
              onClick={handleResetDemoYear}
              className="touch-target inline-flex items-center gap-1.5 rounded-full border border-agri-500/25 px-3 py-2 text-xs font-semibold opacity-80 hover:opacity-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Year
            </button>
          </div>
        </div>
      </div>

      {/* Annual KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold opacity-75">
            <span>Annual Gross Income</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </div>
          <p
            className="mt-2 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400"
            data-testid="fy-total-income"
          >
            {formatInr(summary.totalIncome)}
          </p>
          <p className="mt-1 text-xs opacity-75">
            Crops {formatInr(summary.cropIncome)} • Subsidies {formatInr(summary.subsidyIncome)}
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold opacity-75">
            <span>Annual Farm Expenses</span>
            <ArrowDownRight className="h-4 w-4 text-rose-500" aria-hidden="true" />
          </div>
          <p
            className="mt-2 font-display text-3xl font-extrabold text-rose-600 dark:text-rose-400"
            data-testid="fy-total-expense"
          >
            {formatInr(summary.totalExpense)}
          </p>
          <p className="mt-1 text-xs opacity-75">
            Peak outflow month: {summary.toughestMonth.month} (
            {formatInr(summary.toughestMonth.net)})
          </p>
        </div>

        <div className="glass-card rounded-3xl border-2 border-agri-500/40 p-5">
          <div className="flex items-center justify-between text-xs font-semibold opacity-75">
            <span>Net Annual Profit</span>
            <IndianRupee className="h-4 w-4 text-harvest-500" aria-hidden="true" />
          </div>
          <p
            className="mt-2 font-display text-3xl font-extrabold text-harvest-600 dark:text-harvest-400"
            data-testid="fy-net-profit"
          >
            {formatInr(summary.netProfit)}
          </p>
          <p className="mt-1 text-xs font-semibold text-agri-600 dark:text-agri-300">
            Margin {summary.profitMarginPct}% • Best month: {summary.bestMonth.month} (
            {formatInr(summary.bestMonth.net)})
          </p>
        </div>

        <div className="glass-card rounded-3xl border border-sky-500/35 p-5">
          <div className="flex items-center justify-between text-xs font-semibold opacity-75">
            <span>Annual Dairy Contribution</span>
            <Milk className="h-4 w-4 text-sky-500" aria-hidden="true" />
          </div>
          <p
            className="mt-2 font-display text-3xl font-extrabold text-sky-600 dark:text-sky-400"
            data-testid="fy-dairy-income"
          >
            {formatInr(summary.dairyIncome)}
          </p>
          <p className="mt-1 text-xs opacity-75">
            {summary.dairySharePct}% of total revenue • Net Dairy{' '}
            {formatInr(summary.dairyNetProfit)}
          </p>
        </div>
      </div>

      {/* Monthly Cashflow Bar Chart + Add Entry Form */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-3xl p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">
                12-Month Farm Income vs Expense (Apr – Mar)
              </h2>
              <p className="text-xs opacity-75">
                Steady monthly dairy payouts cushion monsoon &amp; sowing cash outflows.
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCashflow}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(value: number) => formatInr(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(111,174,61,0.35)',
                    backgroundColor: '#1a2e1a',
                    color: '#f6f8f5',
                  }}
                />
                <Legend />
                <Bar
                  dataKey="income"
                  name="Total Income (₹)"
                  fill="#4f8f2a"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="expense"
                  name="Total Expense (₹)"
                  fill="#e11d48"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="dairyIncome"
                  name="Dairy Milk Share (₹)"
                  fill="#0284c7"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Add Income / Expense Form */}
        <form
          onSubmit={handleAddEntry}
          data-testid="finance-add-form"
          className="print:hidden glass-card space-y-4 rounded-3xl p-6"
        >
          <h2 className="font-display text-lg font-bold">Add Financial Entry</h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`touch-target rounded-xl py-2.5 text-xs font-extrabold transition ${
                entryType === 'income'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'border border-agri-500/25 bg-agri-500/10'
              }`}
            >
              + Income
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`touch-target rounded-xl py-2.5 text-xs font-extrabold transition ${
                entryType === 'expense'
                  ? 'bg-rose-600 text-white shadow'
                  : 'border border-agri-500/25 bg-agri-500/10'
              }`}
            >
              − Expense
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold">
              Month
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value as FinancialMonth)}
                data-testid="finance-month-select"
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
              >
                {FINANCIAL_YEAR_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold">
              Amount (₹)
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                data-testid="finance-amount-input"
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold">
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FinanceCategory)}
              data-testid="finance-category-select"
              className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold">
            Notes / Crop or Dairy Batch
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Kharif Onion Grade-A or Milk Payout"
              data-testid="finance-desc-input"
              className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2.5 text-sm"
            />
          </label>

          <button
            type="submit"
            data-testid="finance-submit-btn"
            className="touch-target inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-harvest-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg transition hover:brightness-105"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Save to FY 2025–26 Ledger
          </button>
        </form>
      </div>

      {/* Category Breakdown + KCC Interest Relief */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-3xl p-6">
          <h3 className="font-display text-base font-bold">Income Mix by Source</h3>
          <div className="mt-4 space-y-3">
            {incomeBreakdown.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{item.category}</span>
                  <span>
                    {formatInr(item.amount)} ({item.sharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-agri-500/15">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.min(100, item.sharePct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6">
          <h3 className="font-display text-base font-bold">Cost Breakdown by Category</h3>
          <div className="mt-4 space-y-3">
            {expenseBreakdown.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{item.category}</span>
                  <span>
                    {formatInr(item.amount)} ({item.sharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-rose-500/15">
                  <div
                    className="h-full rounded-full bg-rose-500"
                    style={{ width: `${Math.min(100, item.sharePct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* KCC 4% vs Informal Loan 24% */}
        <div className="glass-card rounded-3xl border border-harvest-500/35 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-harvest-500" aria-hidden="true" />
            <h3 className="font-display text-base font-bold">KCC 4% Interest Saver</h3>
          </div>
          <p className="mt-1 text-xs opacity-75">
            Compare Kisan Credit Card (4% effective rate on timely repayment) vs 24% informal loan.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold">
              Loan Amount (₹)
              <input
                type="number"
                min={10000}
                step={10000}
                value={kccPrincipal}
                onChange={(e) => setKccPrincipal(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-semibold">
              Tenure (Months)
              <input
                type="number"
                min={1}
                max={36}
                value={kccMonths}
                onChange={(e) => setKccMonths(Number(e.target.value) || 12)}
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="mt-4 space-y-2 rounded-2xl bg-agri-500/10 p-4 text-xs">
            <div className="flex justify-between">
              <span>KCC Interest @ 4% p.a.:</span>
              <strong className="text-emerald-600 dark:text-emerald-400">
                {formatInr(kccComparison.kccInterest)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Informal Credit @ 24% p.a.:</span>
              <strong className="text-rose-500">
                {formatInr(kccComparison.moneylenderInterest)}
              </strong>
            </div>
            <div className="flex justify-between border-t border-agri-500/20 pt-2 text-sm font-extrabold">
              <span>Annual Interest Saved:</span>
              <span className="text-harvest-600 dark:text-harvest-400">
                {formatInr(kccComparison.interestSaved)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Annual Ledger Table */}
      <div className="glass-card rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">
            Detailed Year Ledger ({filteredEntries.length} records)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-agri-500/20 opacity-75">
                <th className="py-2.5 pr-3">Month</th>
                <th className="py-2.5 pr-3">Stream</th>
                <th className="py-2.5 pr-3">Category</th>
                <th className="py-2.5 pr-3">Description</th>
                <th className="py-2.5 pr-3 text-right">Amount</th>
                <th className="print:hidden py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-agri-500/10">
              {filteredEntries.map((row) => (
                <tr key={row.id} className="hover:bg-agri-500/5">
                  <td className="py-2.5 pr-3 font-bold">{row.month}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        row.stream === 'Dairy'
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : row.stream === 'Subsidy'
                            ? 'bg-harvest-500/20 text-harvest-700 dark:text-harvest-300'
                            : 'bg-agri-500/15 text-agri-700 dark:text-agri-300'
                      }`}
                    >
                      {row.stream}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-medium">{row.category}</td>
                  <td className="py-2.5 pr-3 opacity-85">{row.description}</td>
                  <td
                    className={`py-2.5 pr-3 text-right font-extrabold ${
                      row.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {row.type === 'income' ? '+' : '−'}
                    {formatInr(row.amount)}
                  </td>
                  <td className="print:hidden py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(row.id)}
                      aria-label={`Delete ${row.description}`}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
