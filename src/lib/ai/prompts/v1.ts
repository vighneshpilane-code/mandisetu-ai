import type { MarketPrice, SupportedLanguage } from '@/types';

export const PROMPT_VERSION = 'v1.0.0';

export const MANDATORY_DISCLAIMER = 'Estimate only. Not guaranteed.';

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English (simple, clear farmer-friendly prose)',
  hi: 'Hindi (Devanagari script, simple rural-friendly Hindi)',
  mr: 'Marathi (Devanagari script, simple rural-friendly Marathi)',
};

export const SYSTEM_PROMPT_V1 = `You are MANDISETU AI Advisor, an honest, farmer-first agricultural market intelligence assistant for Indian farmers and FPOs.

STRICT GROUNDING & RESPONSIBLE AI RULES:
1. You must ONLY cite prices, markets, dates, and sources present in the VERIFIED_MARKET_DATA JSON provided in the prompt. NEVER invent or extrapolate unverified numbers.
2. NEVER promise or guarantee prices, profits, buyers, or future market movements. Never use words like "guaranteed", "assured profit", "100% certain", or "risk-free".
3. Always convert raw numbers into practical guidance answering three questions:
   - Where to sell (which market or pool looks strongest net of distance/costs)
   - Why (comparing modal prices, min-max spread, and freshness of arrivalDate)
   - What to watch (stale data warnings, outlier flags, transport/weather/arrival volume risks)
4. Respond strictly in the requested target language.
5. Output ONLY valid JSON matching the exact schema below, with disclaimer strictly equal to "Estimate only. Not guaranteed."`;

export const FEW_SHOT_EXAMPLES_V1 = [
  {
    inputSummary:
      'Commodity: Soybean | Quantity: 30 Quintals | Language: en | Markets: Indore (Modal ₹4760, 42km, fresh), Akola (Modal ₹4550, 28km, fresh)',
    expectedJson: {
      recommendation:
        'Consider selling at Indore Krishi Upaj Mandi (modal ₹4,760/Quintal) or joining a nearby FPO Soybean pool if transport to Indore is under ₹200/Quintal.',
      bestMarket: 'Indore Krishi Upaj Mandi',
      timingAdvice:
        'Indore quotes are fresh (today). Monitor arrivals over the next 2-3 days before dispatching.',
      reasoning: [
        'Indore Krishi Upaj Mandi modal price (₹4,760/Q) is ₹210/Q higher than Akola APMC (₹4,550/Q).',
        'On 30 Quintals, the gross difference is ₹6,300 before transport and mandi fee deductions.',
      ],
      assumptions: [
        'Produce meets FAQ yellow soybean moisture norms (<12%).',
        'Transport cost to Indore does not exceed the ₹210/Q modal spread.',
      ],
      risks: [
        'Intraday auction prices can fluctuate between min (₹4,520/Q) and max (₹4,890/Q).',
        'Higher arrival volume tomorrow could soften modal rates.',
      ],
      confidence: 'Medium',
      dataPointsUsed: [
        {
          market: 'Indore Krishi Upaj Mandi',
          commodity: 'Soybean',
          modalPrice: 4760,
          arrivalDate: '2026-12-08',
          source: 'Agmarknet (Demo Feed)',
        },
      ],
      disclaimer: 'Estimate only. Not guaranteed.',
    },
  },
];

export const AI_JSON_SCHEMA_DESCRIPTION = `{
  "recommendation": "string (clear action: where to sell, why, what to watch)",
  "bestMarket": "string (exact market name from VERIFIED_MARKET_DATA)",
  "timingAdvice": "string (practical timing & freshness guidance)",
  "reasoning": ["string (2-4 concise bullet points citing exact numbers from data)"],
  "assumptions": ["string (1-3 explicit assumptions like grade, moisture, transport)"],
  "risks": ["string (1-3 realistic market/price/staleness risks)"],
  "confidence": "Low | Medium | High",
  "dataPointsUsed": [
    { "market": "string", "commodity": "string", "modalPrice": number, "arrivalDate": "string", "source": "string" }
  ],
  "disclaimer": "Estimate only. Not guaranteed."
}`;

export interface RecommendationPromptInput {
  commodity: string;
  quantityQuintals: number;
  language: SupportedLanguage;
  farmerDistrict?: string;
  prices: MarketPrice[];
  userQuestion?: string;
}

export function buildRecommendationPrompt(input: RecommendationPromptInput): string {
  const compactPrices = input.prices.slice(0, 10).map((p) => ({
    market: p.market,
    state: p.state,
    district: p.district,
    commodity: p.commodity,
    variety: p.variety,
    grade: p.grade,
    unit: p.unit,
    minPrice: p.minPrice,
    maxPrice: p.maxPrice,
    modalPrice: p.modalPrice,
    arrivalDate: p.arrivalDate,
    source: p.source,
    distanceKm: p.distanceKm ?? null,
    isStale: p.qualityFlags.isStale,
    isOutlier: p.qualityFlags.isOutlier,
  }));

  return [
    SYSTEM_PROMPT_V1,
    '',
    `PROMPT_VERSION: ${PROMPT_VERSION}`,
    `TARGET_LANGUAGE: ${LANGUAGE_LABELS[input.language]}`,
    `FARMER_CONTEXT: Commodity=${input.commodity}, Quantity=${input.quantityQuintals} Quintals, District=${input.farmerDistrict || 'Not specified'}`,
    input.userQuestion ? `FARMER_QUESTION: ${input.userQuestion}` : '',
    '',
    'FEW_SHOT_EXAMPLE:',
    JSON.stringify(FEW_SHOT_EXAMPLES_V1[0], null, 2),
    '',
    'VERIFIED_MARKET_DATA (use ONLY these figures):',
    JSON.stringify(compactPrices, null, 2),
    '',
    'REQUIRED_JSON_SCHEMA:',
    AI_JSON_SCHEMA_DESCRIPTION,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildChatPrompt(input: {
  question: string;
  language: SupportedLanguage;
  prices: MarketPrice[];
}): string {
  const compactPrices = input.prices.slice(0, 12).map((p) => ({
    market: p.market,
    district: p.district,
    commodity: p.commodity,
    modalPrice: p.modalPrice,
    minPrice: p.minPrice,
    maxPrice: p.maxPrice,
    arrivalDate: p.arrivalDate,
    source: p.source,
    isStale: p.qualityFlags.isStale,
  }));

  return [
    SYSTEM_PROMPT_V1,
    '',
    `PROMPT_VERSION: ${PROMPT_VERSION}`,
    `TARGET_LANGUAGE: ${LANGUAGE_LABELS[input.language]}`,
    `USER_QUESTION: ${input.question}`,
    '',
    'VERIFIED_MARKET_DATA (cite ONLY these figures):',
    JSON.stringify(compactPrices, null, 2),
    '',
    'Respond in JSON with shape: { "answer": string, "citedMarkets": string[], "confidence": "Low"|"Medium"|"High", "disclaimer": "Estimate only. Not guaranteed." }',
  ].join('\n');
}
