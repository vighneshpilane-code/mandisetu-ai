import { describe, expect, it } from 'vitest';
import {
  calculateNetRealization,
  compareMarketsNetRealization,
  estimateDefaultMandiCosts,
} from '@/lib/domain/net-realization';

describe('Net Realization Calculator', () => {
  it('computes exact formula net = (price * quantity) - transport - loading - commission - mandiFee - other', () => {
    const res = calculateNetRealization({
      marketId: 'indore',
      marketName: 'Indore Krishi Upaj Mandi',
      commodity: 'Soybean',
      pricePerQuintal: 4760,
      quantityQuintals: 30,
      transportCost: 2200,
      loadingUnloadingCost: 750,
      commissionCost: 2856,
      mandiFeeCost: 1428,
      otherCosts: 360,
    });

    expect(res.grossRevenue).toBe(142800);
    expect(res.totalCosts).toBe(7594);
    expect(res.netRealization).toBe(135206);
    expect(res.netPerQuintal).toBeCloseTo(4506.87, 2);
  });

  it('compares 2 to 4 markets and highlights best net even when modal price is lower', () => {
    const comparison = compareMarketsNetRealization([
      {
        marketId: 'far-high-price',
        marketName: 'Far High Price Mandi',
        commodity: 'Onion',
        pricePerQuintal: 2700,
        quantityQuintals: 20,
        transportCost: 8000, // Expensive long haul
        loadingUnloadingCost: 500,
        commissionCost: 1080,
        mandiFeeCost: 540,
        otherCosts: 300,
      },
      {
        marketId: 'near-fair-price',
        marketName: 'Nearby Lasalgaon APMC',
        commodity: 'Onion',
        pricePerQuintal: 2560,
        quantityQuintals: 20,
        transportCost: 1500,
        loadingUnloadingCost: 500,
        commissionCost: 1024,
        mandiFeeCost: 512,
        otherCosts: 200,
      },
    ]);

    expect(comparison.bestMarketId).toBe('near-fair-price');
    expect(comparison.bestNetRealization).toBe(47464);
    expect(comparison.advantageOverSecondBest).toBe(3884);
    expect(comparison.advantageOverWorst).toBe(3884);
  });

  it('handles empty market list safely', () => {
    const empty = compareMarketsNetRealization([]);
    expect(empty.bestMarketId).toBeNull();
    expect(empty.results).toHaveLength(0);
  });

  it('estimates sensible default costs', () => {
    const defaults = estimateDefaultMandiCosts(4000, 10, 50);
    expect(defaults.commissionCost).toBe(800);
    expect(defaults.mandiFeeCost).toBe(400);
    expect(defaults.loadingUnloadingCost).toBe(250);
    expect(defaults.transportCost).toBeGreaterThanOrEqual(400);
  });
});
