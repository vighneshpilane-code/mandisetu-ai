export const FINANCIAL_YEAR_MONTHS = [
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
  'Jan',
  'Feb',
  'Mar',
] as const;

export type FinancialMonth = (typeof FINANCIAL_YEAR_MONTHS)[number];

export type FinanceEntryType = 'income' | 'expense';

export type FinanceStream = 'Crop' | 'Dairy' | 'Subsidy' | 'Finance';

export type FinanceCategory =
  | 'Crop Sales'
  | 'Dairy & Milk'
  | 'Govt Scheme / Subsidy'
  | 'FPO Bonus / Patronage'
  | 'Seeds & Saplings'
  | 'Fertilizer & Crop Care'
  | 'Labour & Harvest'
  | 'Irrigation & Power'
  | 'Transport & Mandi'
  | 'Cattle Feed & Vet'
  | 'KCC / Loan Interest';

export interface AnnualFinanceEntry {
  id: string;
  month: FinancialMonth;
  type: FinanceEntryType;
  stream: FinanceStream;
  category: FinanceCategory;
  description: string;
  amount: number;
}

export interface AnnualFinanceSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  profitMarginPct: number;
  cropIncome: number;
  dairyIncome: number;
  dairyExpense: number;
  dairyNetProfit: number;
  subsidyIncome: number;
  dairySharePct: number;
  bestMonth: { month: FinancialMonth; net: number };
  toughestMonth: { month: FinancialMonth; net: number };
}

export interface MonthlyCashflowPoint {
  month: FinancialMonth;
  income: number;
  expense: number;
  net: number;
  dairyIncome: number;
  cropIncome: number;
}

export interface CategoryBreakdownItem {
  category: FinanceCategory;
  type: FinanceEntryType;
  amount: number;
  sharePct: number;
}

export interface KccComparisonResult {
  principal: number;
  months: number;
  kccInterest: number;
  moneylenderInterest: number;
  interestSaved: number;
}

export const INCOME_CATEGORIES: FinanceCategory[] = [
  'Crop Sales',
  'Dairy & Milk',
  'Govt Scheme / Subsidy',
  'FPO Bonus / Patronage',
];

export const EXPENSE_CATEGORIES: FinanceCategory[] = [
  'Seeds & Saplings',
  'Fertilizer & Crop Care',
  'Labour & Harvest',
  'Irrigation & Power',
  'Transport & Mandi',
  'Cattle Feed & Vet',
  'KCC / Loan Interest',
];

export const FINANCE_STORAGE_KEY = 'mandisetu_annual_finance_v1';

export const DEFAULT_ANNUAL_FINANCE_ENTRIES: AnnualFinanceEntry[] = [
  {
    id: 'fy-apr-onion',
    month: 'Apr',
    type: 'income',
    stream: 'Crop',
    category: 'Crop Sales',
    description: 'Summer Rabi Onion batch sold via Lasalgaon pool (24 Q)',
    amount: 58400,
  },
  {
    id: 'fy-apr-dairy-inc',
    month: 'Apr',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'Co-op dairy milk payout (Apr AM/PM fat-grade)',
    amount: 22800,
  },
  {
    id: 'fy-apr-dairy-feed',
    month: 'Apr',
    type: 'expense',
    stream: 'Dairy',
    category: 'Cattle Feed & Vet',
    description: 'Green fodder silage, mineral mix & bypass protein',
    amount: 9800,
  },
  {
    id: 'fy-may-prep',
    month: 'May',
    type: 'expense',
    stream: 'Crop',
    category: 'Labour & Harvest',
    description: 'Deep summer ploughing, FYM compost & drip flush',
    amount: 14500,
  },
  {
    id: 'fy-may-dairy-inc',
    month: 'May',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'Summer buffalo & cow milk co-op settlement (May)',
    amount: 21500,
  },
  {
    id: 'fy-may-dairy-feed',
    month: 'May',
    type: 'expense',
    stream: 'Dairy',
    category: 'Cattle Feed & Vet',
    description: 'Dry karbi fodder stock & summer electrolyte ration',
    amount: 10200,
  },
  {
    id: 'fy-jun-seeds',
    month: 'Jun',
    type: 'expense',
    stream: 'Crop',
    category: 'Seeds & Saplings',
    description: 'Kharif Soybean JS-9560 & Tur BSMR-736 certified seed',
    amount: 18600,
  },
  {
    id: 'fy-jun-pmkisan',
    month: 'Jun',
    type: 'income',
    stream: 'Subsidy',
    category: 'Govt Scheme / Subsidy',
    description: 'PM-KISAN installment & drip micro-irrigation DBT',
    amount: 6000,
  },
  {
    id: 'fy-jun-dairy-inc',
    month: 'Jun',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'June dairy milk payout (Amul / district union)',
    amount: 23400,
  },
  {
    id: 'fy-jul-fert',
    month: 'Jul',
    type: 'expense',
    stream: 'Crop',
    category: 'Fertilizer & Crop Care',
    description: 'DAP, Sulphur, Rhizobium & basal bio-nutrition',
    amount: 16200,
  },
  {
    id: 'fy-jul-dairy-inc',
    month: 'Jul',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'Monsoon green-flush milk collection payout (Jul)',
    amount: 25600,
  },
  {
    id: 'fy-jul-dairy-feed',
    month: 'Jul',
    type: 'expense',
    stream: 'Dairy',
    category: 'Cattle Feed & Vet',
    description: 'De-worming vaccination & dairy concentrate bags',
    amount: 9600,
  },
  {
    id: 'fy-aug-care',
    month: 'Aug',
    type: 'expense',
    stream: 'Crop',
    category: 'Fertilizer & Crop Care',
    description: 'Pest trap lures, neem spray & inter-cultivation weeding',
    amount: 11400,
  },
  {
    id: 'fy-aug-dairy-inc',
    month: 'Aug',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'August milk + Shravan ghee direct buyer payout',
    amount: 27400,
  },
  {
    id: 'fy-sep-dairy-inc',
    month: 'Sep',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'September morning & evening collection payout',
    amount: 26800,
  },
  {
    id: 'fy-sep-power',
    month: 'Sep',
    type: 'expense',
    stream: 'Crop',
    category: 'Irrigation & Power',
    description: 'Solar/feeder pump servicing & protective irrigation',
    amount: 6800,
  },
  {
    id: 'fy-oct-harvest',
    month: 'Oct',
    type: 'expense',
    stream: 'Crop',
    category: 'Labour & Harvest',
    description: 'Kharif soybean combine harvester & threshing gang',
    amount: 21000,
  },
  {
    id: 'fy-oct-transport',
    month: 'Oct',
    type: 'expense',
    stream: 'Crop',
    category: 'Transport & Mandi',
    description: 'Pickup tempo freight, hamali & gunny bags',
    amount: 7900,
  },
  {
    id: 'fy-oct-soybean',
    month: 'Oct',
    type: 'income',
    stream: 'Crop',
    category: 'Crop Sales',
    description: 'Kharif Soybean FPO collective pool sale (32 Q @ ₹4,920)',
    amount: 157440,
  },
  {
    id: 'fy-oct-dairy-inc',
    month: 'Oct',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'Navratri/Diwali peak SNF milk & khoa bonus',
    amount: 29500,
  },
  {
    id: 'fy-nov-rabi-seed',
    month: 'Nov',
    type: 'expense',
    stream: 'Crop',
    category: 'Seeds & Saplings',
    description: 'Rabi Wheat HD-2967, Gram & Red Onion nursery seedlings',
    amount: 17500,
  },
  {
    id: 'fy-nov-dairy-inc',
    month: 'Nov',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'Winter flush milk payout (Nov)',
    amount: 28900,
  },
  {
    id: 'fy-nov-dairy-feed',
    month: 'Nov',
    type: 'expense',
    stream: 'Dairy',
    category: 'Cattle Feed & Vet',
    description: 'Berseem green fodder & mustard cake supplement',
    amount: 10500,
  },
  {
    id: 'fy-dec-tur',
    month: 'Dec',
    type: 'income',
    stream: 'Crop',
    category: 'Crop Sales',
    description: 'Tur (Arhar) FPO milled dal lot sale (12 Q)',
    amount: 112800,
  },
  {
    id: 'fy-dec-dairy-inc',
    month: 'Dec',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'Peak winter buffalo fat payout (Dec)',
    amount: 31200,
  },
  {
    id: 'fy-jan-fpo',
    month: 'Jan',
    type: 'income',
    stream: 'Subsidy',
    category: 'FPO Bonus / Patronage',
    description: 'Annual FPO dividend & Makar Sankranti dairy patronage',
    amount: 14500,
  },
  {
    id: 'fy-jan-dairy-inc',
    month: 'Jan',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'January milk collection + A2 cow ghee batch',
    amount: 30400,
  },
  {
    id: 'fy-jan-dairy-feed',
    month: 'Jan',
    type: 'expense',
    stream: 'Dairy',
    category: 'Cattle Feed & Vet',
    description: 'Winter maize silage & dry fodder bale refill',
    amount: 10400,
  },
  {
    id: 'fy-feb-chana',
    month: 'Feb',
    type: 'income',
    stream: 'Crop',
    category: 'Crop Sales',
    description: 'Rabi Chana (Desi Gram) warehouse receipt sale (18 Q)',
    amount: 104400,
  },
  {
    id: 'fy-feb-dairy-inc',
    month: 'Feb',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'February cooperative milk settlement',
    amount: 27800,
  },
  {
    id: 'fy-mar-wheat',
    month: 'Mar',
    type: 'income',
    stream: 'Crop',
    category: 'Crop Sales',
    description: 'Rabi Sharbati Wheat & late-winter produce sale (26 Q)',
    amount: 72800,
  },
  {
    id: 'fy-mar-kcc',
    month: 'Mar',
    type: 'expense',
    stream: 'Finance',
    category: 'KCC / Loan Interest',
    description: 'Kisan Credit Card prompt repayment @ 4% effective annual interest',
    amount: 7200,
  },
  {
    id: 'fy-mar-dairy-inc',
    month: 'Mar',
    type: 'income',
    stream: 'Dairy',
    category: 'Dairy & Milk',
    description: 'March dairy collection & annual fat bonus',
    amount: 26400,
  },
];

export function computeMonthlyCashflow(entries: AnnualFinanceEntry[]): MonthlyCashflowPoint[] {
  return FINANCIAL_YEAR_MONTHS.map((month) => {
    const monthRows = entries.filter((e) => e.month === month);
    const income = monthRows
      .filter((e) => e.type === 'income')
      .reduce((acc, e) => acc + e.amount, 0);
    const expense = monthRows
      .filter((e) => e.type === 'expense')
      .reduce((acc, e) => acc + e.amount, 0);
    const dairyIncome = monthRows
      .filter((e) => e.type === 'income' && e.stream === 'Dairy')
      .reduce((acc, e) => acc + e.amount, 0);
    const cropIncome = monthRows
      .filter((e) => e.type === 'income' && e.stream === 'Crop')
      .reduce((acc, e) => acc + e.amount, 0);

    return {
      month,
      income,
      expense,
      net: income - expense,
      dairyIncome,
      cropIncome,
    };
  });
}

export function computeAnnualFinanceSummary(entries: AnnualFinanceEntry[]): AnnualFinanceSummary {
  const totalIncome = entries
    .filter((e) => e.type === 'income')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalExpense = entries
    .filter((e) => e.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalExpense;
  const profitMarginPct = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 1000) / 10 : 0;

  const cropIncome = entries
    .filter((e) => e.type === 'income' && e.stream === 'Crop')
    .reduce((sum, e) => sum + e.amount, 0);
  const dairyIncome = entries
    .filter((e) => e.type === 'income' && e.stream === 'Dairy')
    .reduce((sum, e) => sum + e.amount, 0);
  const dairyExpense = entries
    .filter((e) => e.type === 'expense' && e.stream === 'Dairy')
    .reduce((sum, e) => sum + e.amount, 0);
  const subsidyIncome = entries
    .filter((e) => e.type === 'income' && e.stream === 'Subsidy')
    .reduce((sum, e) => sum + e.amount, 0);

  const dairySharePct = totalIncome > 0 ? Math.round((dairyIncome / totalIncome) * 1000) / 10 : 0;

  const monthly = computeMonthlyCashflow(entries);
  const firstMonth = monthly[0] ?? { month: 'Apr' as FinancialMonth, net: 0 };
  const bestMonth = monthly.reduce(
    (best, cur) => (cur.net > best.net ? { month: cur.month, net: cur.net } : best),
    { month: firstMonth.month, net: firstMonth.net },
  );
  const toughestMonth = monthly.reduce(
    (low, cur) => (cur.net < low.net ? { month: cur.month, net: cur.net } : low),
    { month: firstMonth.month, net: firstMonth.net },
  );

  return {
    totalIncome,
    totalExpense,
    netProfit,
    profitMarginPct,
    cropIncome,
    dairyIncome,
    dairyExpense,
    dairyNetProfit: dairyIncome - dairyExpense,
    subsidyIncome,
    dairySharePct,
    bestMonth,
    toughestMonth,
  };
}

export function computeCategoryBreakdown(
  entries: AnnualFinanceEntry[],
  type: FinanceEntryType,
): CategoryBreakdownItem[] {
  const rows = entries.filter((e) => e.type === type);
  const total = rows.reduce((sum, e) => sum + e.amount, 0);
  const grouped = new Map<FinanceCategory, number>();

  for (const row of rows) {
    grouped.set(row.category, (grouped.get(row.category) ?? 0) + row.amount);
  }

  return Array.from(grouped.entries())
    .map(([category, amount]) => ({
      category,
      type,
      amount,
      sharePct: total > 0 ? Math.round((amount / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Compares Kisan Credit Card (4% effective rate with timely 3% subvention)
 * against informal credit at 24% per annum.
 */
export function computeKccComparison(principal: number, months: number): KccComparisonResult {
  const safePrincipal = Math.max(0, principal);
  const safeMonths = Math.max(1, Math.min(36, months));
  const years = safeMonths / 12;
  const kccInterest = Math.round(safePrincipal * 0.04 * years);
  const moneylenderInterest = Math.round(safePrincipal * 0.24 * years);

  return {
    principal: safePrincipal,
    months: safeMonths,
    kccInterest,
    moneylenderInterest,
    interestSaved: Math.max(0, moneylenderInterest - kccInterest),
  };
}

export function exportFinanceCsv(entries: AnnualFinanceEntry[]): string {
  const header = 'Month,Type,Stream,Category,Description,Amount_INR';
  const rows = entries.map((e) => {
    const escapedDesc = `"${e.description.replace(/"/g, '""')}"`;
    return `${e.month},${e.type},${e.stream},${e.category},${escapedDesc},${e.amount}`;
  });
  return [header, ...rows].join('\n');
}
