import { describe, expect, it } from 'vitest';
import {
  computeAnnualFinanceSummary,
  computeCategoryBreakdown,
  computeKccComparison,
  computeMonthlyCashflow,
  DEFAULT_ANNUAL_FINANCE_ENTRIES,
  exportFinanceCsv,
  FINANCIAL_YEAR_MONTHS,
} from '@/lib/domain/farmer-finance';
import {
  buildDairyFinanceSyncEntries,
  calculateDailyFeedRation,
  calculateMilkRatePerLitre,
  calculateMilkShiftPayout,
  DEFAULT_DAIRY_HERD,
  DEFAULT_MILK_LOGS,
  summarizeDairyHerd,
} from '@/lib/domain/dairy';
import { getTranslations } from '@/lib/i18n';

describe('Farmer Finance of the Year domain', () => {
  it('computes 12-month cashflow across Apr–Mar financial year', () => {
    const monthly = computeMonthlyCashflow(DEFAULT_ANNUAL_FINANCE_ENTRIES);
    expect(monthly).toHaveLength(12);
    expect(monthly.map((m) => m.month)).toEqual([...FINANCIAL_YEAR_MONTHS]);

    const oct = monthly.find((m) => m.month === 'Oct');
    expect(oct?.income).toBeGreaterThan(150000);
    expect(oct?.net).toBe((oct?.income ?? 0) - (oct?.expense ?? 0));
  });

  it('computes annual finance summary, best/toughest months, and breakdowns', () => {
    const summary = computeAnnualFinanceSummary(DEFAULT_ANNUAL_FINANCE_ENTRIES);
    expect(summary.totalIncome).toBeGreaterThan(summary.totalExpense);
    expect(summary.netProfit).toBe(summary.totalIncome - summary.totalExpense);
    expect(summary.profitMarginPct).toBeGreaterThan(0);
    expect(summary.dairyIncome).toBeGreaterThan(200000);
    expect(summary.subsidyIncome).toBeGreaterThan(0);

    const incomeCats = computeCategoryBreakdown(DEFAULT_ANNUAL_FINANCE_ENTRIES, 'income');
    expect(incomeCats[0]?.amount).toBeGreaterThan(0);
    const expenseCats = computeCategoryBreakdown(DEFAULT_ANNUAL_FINANCE_ENTRIES, 'expense');
    expect(expenseCats.length).toBeGreaterThan(3);

    const emptySummary = computeAnnualFinanceSummary([]);
    expect(emptySummary.totalIncome).toBe(0);
    expect(emptySummary.profitMarginPct).toBe(0);
    expect(emptySummary.dairySharePct).toBe(0);
    expect(computeCategoryBreakdown([], 'income')).toEqual([]);
  });

  it('compares 4% KCC interest vs 24% informal credit and exports CSV', () => {
    const cmp = computeKccComparison(100000, 12);
    expect(cmp.kccInterest).toBe(4000);
    expect(cmp.moneylenderInterest).toBe(24000);
    expect(cmp.interestSaved).toBe(20000);

    const csv = exportFinanceCsv([
      {
        id: 't1',
        month: 'Oct',
        type: 'income',
        stream: 'Crop',
        category: 'Crop Sales',
        description: 'Soybean "Grade A" batch',
        amount: 45000,
      },
    ]);
    expect(csv).toContain('Month,Type,Stream,Category,Description,Amount_INR');
    expect(csv).toContain('"Soybean ""Grade A"" batch"');
  });
});

describe('Dairy Mode domain', () => {
  it('computes Fat/SNF cooperative rates for Buffalo and Cow milk', () => {
    const buffPremium = calculateMilkRatePerLitre('Buffalo', 7.2, 9.1);
    const buffStd = calculateMilkRatePerLitre('Buffalo', 6.0, 8.8);
    expect(buffPremium.ratePerLitre).toBeGreaterThan(buffStd.ratePerLitre);
    expect(buffPremium.fatBonusNote).toContain('Premium');

    const cowPremium = calculateMilkRatePerLitre('Cow', 4.6, 8.6);
    const cowStd = calculateMilkRatePerLitre('Cow', 3.8, 8.3);
    expect(cowPremium.ratePerLitre).toBeGreaterThan(cowStd.ratePerLitre);
    expect(cowPremium.fatBonusNote).toContain('High-Fat');

    const payout = calculateMilkShiftPayout('Buffalo', 10, 7.2, 9.1);
    expect(payout.totalPayout).toBe(Math.round(10 * buffPremium.ratePerLitre));
  });

  it('calculates daily ICAR/NDDB feed ration, herd summary, and finance sync rows', () => {
    const ration = calculateDailyFeedRation(DEFAULT_DAIRY_HERD);
    expect(ration.milkingCount).toBe(4);
    expect(ration.dryOrPregnantCount).toBe(1);
    expect(ration.greenFodderKg).toBe(4 * 22 + 14);
    expect(ration.dryFodderKg).toBe(4 * 6 + 5);
    expect(ration.waterLitres).toBeGreaterThan(300);

    const summary = summarizeDairyHerd(DEFAULT_DAIRY_HERD, DEFAULT_MILK_LOGS);
    expect(summary.totalAnimals).toBe(5);
    expect(summary.totalDailyLitres).toBe(51);
    expect(summary.estimatedDailyNetMargin).toBe(
      summary.estimatedDailyRevenue - summary.estimatedDailyFeedCost,
    );

    const synced = buildDairyFinanceSyncEntries(DEFAULT_DAIRY_HERD, DEFAULT_MILK_LOGS);
    expect(synced).toHaveLength(24);
    expect(synced.filter((e) => e.type === 'income')).toHaveLength(12);
    expect(synced.filter((e) => e.type === 'expense')).toHaveLength(12);
  });

  it('provides EN/HI/MR i18n labels for Year Finance and Dairy Mode', () => {
    expect(getTranslations('en').nav.finance).toBe('Year Finance');
    expect(getTranslations('en').nav.dairy).toBe('Dairy Mode');
    expect(getTranslations('hi').nav.dairy).toBe('डेयरी मोड');
    expect(getTranslations('mr').nav.dairy).toBe('डेअरी मोड');
  });
});
