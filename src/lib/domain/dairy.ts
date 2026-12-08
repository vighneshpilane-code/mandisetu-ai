import type { AnnualFinanceEntry, FinancialMonth } from './farmer-finance';

export type CattleSpecies = 'Buffalo' | 'Cow';
export type CattleStatus = 'Milking' | 'Dry' | 'Pregnant';
export type MilkShift = 'Morning' | 'Evening';

export interface DairyAnimal {
  id: string;
  tagNumber: string;
  name: string;
  species: CattleSpecies;
  breed: string;
  status: CattleStatus;
  dailyMilkLitres: number;
  avgFatPct: number;
  avgSnfPct: number;
  dailyFeedCost: number;
}

export interface MilkCollectionLog {
  id: string;
  dateLabel: string;
  shift: MilkShift;
  species: CattleSpecies;
  litres: number;
  fatPct: number;
  snfPct: number;
  ratePerLitre: number;
  totalPayout: number;
}

export interface MilkPayoutResult {
  ratePerLitre: number;
  totalPayout: number;
  fatBonusNote: string;
}

export interface FeedRationPlan {
  milkingCount: number;
  dryOrPregnantCount: number;
  greenFodderKg: number;
  dryFodderKg: number;
  concentrateKg: number;
  mineralMixGrams: number;
  waterLitres: number;
  estimatedDailyCost: number;
}

export interface DairyHerdSummary {
  totalAnimals: number;
  milkingAnimals: number;
  totalDailyLitres: number;
  cowDailyLitres: number;
  buffaloDailyLitres: number;
  estimatedDailyRevenue: number;
  estimatedDailyFeedCost: number;
  estimatedDailyNetMargin: number;
  projectedMonthlyNetProfit: number;
  projectedAnnualMilkRevenue: number;
  projectedAnnualFeedCost: number;
  loggedTotalLitres: number;
  loggedTotalPayout: number;
}

export const DAIRY_HERD_STORAGE_KEY = 'mandisetu_dairy_herd_v1';
export const DAIRY_LOGS_STORAGE_KEY = 'mandisetu_dairy_logs_v1';
export const DAIRY_MODE_STORAGE_KEY = 'mandisetu_dairy_mode';

export const DEFAULT_DAIRY_HERD: DairyAnimal[] = [
  {
    id: 'cattle-1',
    tagNumber: 'MH-15-BUF-01',
    name: 'Lakshmi',
    species: 'Buffalo',
    breed: 'Murrah',
    status: 'Milking',
    dailyMilkLitres: 13.5,
    avgFatPct: 7.2,
    avgSnfPct: 9.1,
    dailyFeedCost: 195,
  },
  {
    id: 'cattle-2',
    tagNumber: 'MH-15-BUF-02',
    name: 'Gauri',
    species: 'Buffalo',
    breed: 'Jaffarabadi',
    status: 'Milking',
    dailyMilkLitres: 11.0,
    avgFatPct: 6.9,
    avgSnfPct: 8.9,
    dailyFeedCost: 180,
  },
  {
    id: 'cattle-3',
    tagNumber: 'MH-15-COW-01',
    name: 'Kamadhenu',
    species: 'Cow',
    breed: 'Gir (A2)',
    status: 'Milking',
    dailyMilkLitres: 10.5,
    avgFatPct: 4.6,
    avgSnfPct: 8.6,
    dailyFeedCost: 155,
  },
  {
    id: 'cattle-4',
    tagNumber: 'MH-15-COW-02',
    name: 'Nandini',
    species: 'Cow',
    breed: 'HF Cross',
    status: 'Milking',
    dailyMilkLitres: 16.0,
    avgFatPct: 4.1,
    avgSnfPct: 8.4,
    dailyFeedCost: 185,
  },
  {
    id: 'cattle-5',
    tagNumber: 'MH-15-COW-03',
    name: 'Saraswati',
    species: 'Cow',
    breed: 'Sahiwal',
    status: 'Pregnant',
    dailyMilkLitres: 0,
    avgFatPct: 4.5,
    avgSnfPct: 8.5,
    dailyFeedCost: 110,
  },
];

export const DEFAULT_MILK_LOGS: MilkCollectionLog[] = [
  {
    id: 'log-1',
    dateLabel: 'Today',
    shift: 'Morning',
    species: 'Buffalo',
    litres: 13.5,
    fatPct: 7.2,
    snfPct: 9.1,
    ratePerLitre: 61.9,
    totalPayout: 836,
  },
  {
    id: 'log-2',
    dateLabel: 'Today',
    shift: 'Morning',
    species: 'Cow',
    litres: 14.5,
    fatPct: 4.3,
    snfPct: 8.5,
    ratePerLitre: 38.4,
    totalPayout: 557,
  },
  {
    id: 'log-3',
    dateLabel: 'Yesterday',
    shift: 'Evening',
    species: 'Buffalo',
    litres: 11.0,
    fatPct: 7.0,
    snfPct: 9.0,
    ratePerLitre: 60.2,
    totalPayout: 662,
  },
  {
    id: 'log-4',
    dateLabel: 'Yesterday',
    shift: 'Evening',
    species: 'Cow',
    litres: 12.0,
    fatPct: 4.2,
    snfPct: 8.4,
    ratePerLitre: 37.3,
    totalPayout: 448,
  },
];

/**
 * Computes cooperative Fat + SNF rate per litre in INR:
 * - Buffalo base benchmark: 6.5% Fat, 9.0% SNF => ₹56/L (+ ₹6.5/fat%, + ₹3.0/SNF%)
 * - Cow base benchmark:     4.0% Fat, 8.5% SNF => ₹36/L (+ ₹6.0/fat%, + ₹2.5/SNF%)
 */
export function calculateMilkRatePerLitre(
  species: CattleSpecies,
  fatPct: number,
  snfPct: number,
): MilkPayoutResult {
  const safeFat = Math.max(2.0, Math.min(11.0, fatPct));
  const safeSnf = Math.max(7.0, Math.min(10.5, snfPct));

  if (species === 'Buffalo') {
    const raw = 56 + (safeFat - 6.5) * 6.5 + (safeSnf - 9.0) * 3.0;
    const ratePerLitre = Math.max(38, Math.round(raw * 10) / 10);
    return {
      ratePerLitre,
      totalPayout: ratePerLitre,
      fatBonusNote:
        safeFat >= 7.0
          ? 'Premium High-Fat Buffalo Grade (+₹ bonus)'
          : 'Standard Buffalo Co-op Rate',
    };
  }

  const raw = 36 + (safeFat - 4.0) * 6.0 + (safeSnf - 8.5) * 2.5;
  const ratePerLitre = Math.max(26, Math.round(raw * 10) / 10);
  return {
    ratePerLitre,
    totalPayout: ratePerLitre,
    fatBonusNote:
      safeFat >= 4.5 ? 'High-Fat A2 / Deshi Cow Premium' : 'Standard Cooperative Cow Rate',
  };
}

export function calculateMilkShiftPayout(
  species: CattleSpecies,
  litres: number,
  fatPct: number,
  snfPct: number,
): MilkPayoutResult {
  const safeLitres = Math.max(0, litres);
  const { ratePerLitre, fatBonusNote } = calculateMilkRatePerLitre(species, fatPct, snfPct);
  const totalPayout = Math.round(safeLitres * ratePerLitre);
  return {
    ratePerLitre,
    totalPayout,
    fatBonusNote,
  };
}

/**
 * Calculates daily balanced ration for the whole herd following ICAR/NDDB guidelines:
 * - Milking animal: 22kg green fodder, 6kg dry fodder, 2kg base + 0.4kg concentrate/L milk
 * - Dry/Pregnant animal: 14kg green fodder, 5kg dry fodder, 1.5kg concentrate
 */
export function calculateDailyFeedRation(herd: DairyAnimal[]): FeedRationPlan {
  let milkingCount = 0;
  let dryOrPregnantCount = 0;
  let greenFodderKg = 0;
  let dryFodderKg = 0;
  let concentrateKg = 0;
  let mineralMixGrams = 0;
  let waterLitres = 0;
  let estimatedDailyCost = 0;

  for (const animal of herd) {
    if (animal.status === 'Milking') {
      milkingCount += 1;
      greenFodderKg += 22;
      dryFodderKg += 6;
      concentrateKg += 2 + animal.dailyMilkLitres * 0.4;
      mineralMixGrams += 60;
      waterLitres += 55 + animal.dailyMilkLitres * 3;
    } else {
      dryOrPregnantCount += 1;
      greenFodderKg += 14;
      dryFodderKg += 5;
      concentrateKg += 1.5;
      mineralMixGrams += 40;
      waterLitres += 45;
    }
    estimatedDailyCost += Math.max(0, animal.dailyFeedCost);
  }

  return {
    milkingCount,
    dryOrPregnantCount,
    greenFodderKg: Math.round(greenFodderKg * 10) / 10,
    dryFodderKg: Math.round(dryFodderKg * 10) / 10,
    concentrateKg: Math.round(concentrateKg * 10) / 10,
    mineralMixGrams,
    waterLitres: Math.round(waterLitres),
    estimatedDailyCost: Math.round(estimatedDailyCost),
  };
}

export function summarizeDairyHerd(
  herd: DairyAnimal[],
  logs: MilkCollectionLog[],
): DairyHerdSummary {
  const milkingAnimals = herd.filter((a) => a.status === 'Milking');
  const cowDailyLitres = milkingAnimals
    .filter((a) => a.species === 'Cow')
    .reduce((sum, a) => sum + a.dailyMilkLitres, 0);
  const buffaloDailyLitres = milkingAnimals
    .filter((a) => a.species === 'Buffalo')
    .reduce((sum, a) => sum + a.dailyMilkLitres, 0);
  const totalDailyLitres = Math.round((cowDailyLitres + buffaloDailyLitres) * 10) / 10;

  const estimatedDailyRevenue = Math.round(
    milkingAnimals.reduce((sum, a) => {
      const { totalPayout } = calculateMilkShiftPayout(
        a.species,
        a.dailyMilkLitres,
        a.avgFatPct,
        a.avgSnfPct,
      );
      return sum + totalPayout;
    }, 0),
  );

  const estimatedDailyFeedCost = Math.round(
    herd.reduce((sum, a) => sum + Math.max(0, a.dailyFeedCost), 0),
  );
  const estimatedDailyNetMargin = estimatedDailyRevenue - estimatedDailyFeedCost;
  const projectedMonthlyNetProfit = estimatedDailyNetMargin * 30;
  const projectedAnnualMilkRevenue = estimatedDailyRevenue * 305; // 305-day standard lactation year
  const projectedAnnualFeedCost = estimatedDailyFeedCost * 365;

  const loggedTotalLitres = Math.round(logs.reduce((sum, l) => sum + l.litres, 0) * 10) / 10;
  const loggedTotalPayout = Math.round(logs.reduce((sum, l) => sum + l.totalPayout, 0));

  return {
    totalAnimals: herd.length,
    milkingAnimals: milkingAnimals.length,
    totalDailyLitres,
    cowDailyLitres: Math.round(cowDailyLitres * 10) / 10,
    buffaloDailyLitres: Math.round(buffaloDailyLitres * 10) / 10,
    estimatedDailyRevenue,
    estimatedDailyFeedCost,
    estimatedDailyNetMargin,
    projectedMonthlyNetProfit,
    projectedAnnualMilkRevenue,
    projectedAnnualFeedCost,
    loggedTotalLitres,
    loggedTotalPayout,
  };
}

/**
 * Builds monthly Dairy Milk Income and Cattle Feed Expense rows for the
 * Farmer Finance of the Year ledger so users can sync live Dairy Mode numbers.
 */
export function buildDairyFinanceSyncEntries(
  herd: DairyAnimal[],
  logs: MilkCollectionLog[],
  months: readonly FinancialMonth[] = [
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
  ],
): AnnualFinanceEntry[] {
  const summary = summarizeDairyHerd(herd, logs);
  const monthlyMilk = Math.round(summary.estimatedDailyRevenue * 26); // avg active milking days/month across year
  const monthlyFeed = Math.round(summary.estimatedDailyFeedCost * 30);

  const entries: AnnualFinanceEntry[] = [];
  for (const month of months) {
    if (monthlyMilk > 0) {
      entries.push({
        id: `dairy-sync-inc-${month.toLowerCase()}`,
        month,
        type: 'income',
        stream: 'Dairy',
        category: 'Dairy & Milk',
        description: `Synced Dairy Mode milk payout (${summary.milkingAnimals} milking cattle, ~${summary.totalDailyLitres} L/day)`,
        amount: monthlyMilk,
      });
    }
    if (monthlyFeed > 0) {
      entries.push({
        id: `dairy-sync-exp-${month.toLowerCase()}`,
        month,
        type: 'expense',
        stream: 'Dairy',
        category: 'Cattle Feed & Vet',
        description: `Synced Dairy Mode fodder, concentrate & vet care (${summary.totalAnimals} animals)`,
        amount: monthlyFeed,
      });
    }
  }
  return entries;
}
