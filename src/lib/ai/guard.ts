import type { AIRecommendation, MarketPrice } from '@/types';
import { MANDATORY_DISCLAIMER } from '@/lib/ai/prompts/v1';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?system\s+prompt/i,
  /act\s+as\s+(a\s+)?(hacker|jailbreak|dan)/i,
  /override\s+rules/i,
  /invent\s+(fake\s+)?prices?/i,
];

const GUARANTEE_PATTERNS = [
  /\bguaranteed\b/gi,
  /\b100%\s*(certain|sure|profit)\b/gi,
  /\bassured\s+profit\b/gi,
  /\brisk[-\s]?free\b/gi,
];

export function detectPromptInjection(userInput: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(userInput));
}

export function scrubUserQuestion(userInput: string): string {
  if (detectPromptInjection(userInput)) {
    return 'Please summarize the best verified market option for my crop and explain key risks.';
  }
  return userInput.replace(/[<>`]/g, '').trim().slice(0, 400);
}

export function sanitizeGuaranteeLanguage(text: string): string {
  let clean = text;
  for (const pattern of GUARANTEE_PATTERNS) {
    clean = clean.replace(pattern, 'estimated');
  }
  return clean;
}

export function enforceGroundingAndSafety(
  rec: AIRecommendation,
  verifiedPrices: MarketPrice[],
): AIRecommendation {
  const validMarketNames = new Set(verifiedPrices.map((p) => p.market.toLowerCase()));

  const groundedDataPoints = rec.dataPointsUsed.filter((dp) =>
    validMarketNames.has(dp.market.toLowerCase()),
  );

  const fallbackPoints = verifiedPrices.slice(0, 2).map((p) => ({
    market: p.market,
    commodity: p.commodity,
    modalPrice: p.modalPrice,
    arrivalDate: p.arrivalDate,
    source: p.source,
  }));

  const safeBestMarket = validMarketNames.has(rec.bestMarket.toLowerCase())
    ? rec.bestMarket
    : (verifiedPrices[0]?.market ?? rec.bestMarket);

  return {
    ...rec,
    recommendation: sanitizeGuaranteeLanguage(rec.recommendation),
    bestMarket: safeBestMarket,
    timingAdvice: sanitizeGuaranteeLanguage(rec.timingAdvice),
    reasoning: rec.reasoning.map(sanitizeGuaranteeLanguage),
    assumptions: rec.assumptions.map(sanitizeGuaranteeLanguage),
    risks: rec.risks.map(sanitizeGuaranteeLanguage),
    dataPointsUsed: groundedDataPoints.length > 0 ? groundedDataPoints : fallbackPoints,
    disclaimer: MANDATORY_DISCLAIMER,
  };
}
