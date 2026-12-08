import type { NetRealizationInput, NetRealizationResult } from '@/types';

/**
 * Pure Net Realization formula:
 * net = (price * quantity) - transport - loadingUnloading - commission - mandiFee - otherCosts
 */
export function calculateNetRealization(input: NetRealizationInput): NetRealizationResult {
  const grossRevenue = roundRupees(input.pricePerQuintal * input.quantityQuintals);
  const totalCosts = roundRupees(
    input.transportCost +
      input.loadingUnloadingCost +
      input.commissionCost +
      input.mandiFeeCost +
      input.otherCosts,
  );
  const netRealization = roundRupees(grossRevenue - totalCosts);
  const netPerQuintal =
    input.quantityQuintals > 0 ? roundRupees(netRealization / input.quantityQuintals) : 0;

  return {
    marketId: input.marketId,
    marketName: input.marketName,
    commodity: input.commodity,
    grossRevenue,
    totalCosts,
    netRealization,
    netPerQuintal,
    breakdown: {
      grossRevenue,
      transportCost: roundRupees(input.transportCost),
      loadingUnloadingCost: roundRupees(input.loadingUnloadingCost),
      commissionCost: roundRupees(input.commissionCost),
      mandiFeeCost: roundRupees(input.mandiFeeCost),
      otherCosts: roundRupees(input.otherCosts),
    },
  };
}

export interface NetRealizationComparison {
  results: NetRealizationResult[];
  bestMarketId: string | null;
  bestNetRealization: number;
  advantageOverSecondBest: number;
  advantageOverWorst: number;
}

export function compareMarketsNetRealization(
  inputs: NetRealizationInput[],
): NetRealizationComparison {
  if (inputs.length === 0) {
    return {
      results: [],
      bestMarketId: null,
      bestNetRealization: 0,
      advantageOverSecondBest: 0,
      advantageOverWorst: 0,
    };
  }

  const results = inputs.map(calculateNetRealization);
  const sorted = [...results].sort((a, b) => b.netRealization - a.netRealization);

  const best = sorted[0]!;
  const second = sorted[1];
  const worst = sorted[sorted.length - 1]!;

  return {
    results,
    bestMarketId: best.marketId,
    bestNetRealization: best.netRealization,
    advantageOverSecondBest: second ? roundRupees(best.netRealization - second.netRealization) : 0,
    advantageOverWorst: roundRupees(best.netRealization - worst.netRealization),
  };
}

export function estimateDefaultMandiCosts(
  pricePerQuintal: number,
  quantityQuintals: number,
  distanceKm = 40,
): Omit<NetRealizationInput, 'marketId' | 'marketName' | 'commodity'> {
  const gross = pricePerQuintal * quantityQuintals;
  return {
    pricePerQuintal,
    quantityQuintals,
    transportCost: roundRupees(
      Math.max(400, distanceKm * 3.5 * quantityQuintals * 0.25 + quantityQuintals * 35),
    ),
    loadingUnloadingCost: roundRupees(quantityQuintals * 25),
    commissionCost: roundRupees(gross * 0.02),
    mandiFeeCost: roundRupees(gross * 0.01),
    otherCosts: roundRupees(quantityQuintals * 12),
  };
}

function roundRupees(value: number): number {
  return Math.round(value * 100) / 100;
}
