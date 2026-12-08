import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchMarketPrices } from '@/lib/data/agmarknet';
import { clearDataCache, getCachedValue, setCachedValue } from '@/lib/data/cache';
import { resetEnvCache } from '@/lib/env';
import { buildRuleBasedRecommendation } from '@/lib/ai/fallback';

describe('Agmarknet Fetch, Cache & AI Fallback Edge Cases', () => {
  beforeEach(() => {
    clearDataCache();
    resetEnvCache();
    delete process.env.DATA_GOV_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.DATA_GOV_API_KEY;
    resetEnvCache();
  });

  it('expires cached values after TTL', async () => {
    setCachedValue('k1', { ok: true }, 5);
    expect(getCachedValue<{ ok: boolean }>('k1')?.ok).toBe(true);
    await new Promise((r) => setTimeout(r, 15));
    expect(getCachedValue('k1')).toBeNull();
  });

  it('fetches and normalizes live Agmarknet records when DATA_GOV_API_KEY is set', async () => {
    process.env.DATA_GOV_API_KEY = 'test-key';
    resetEnvCache();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          records: [
            {
              state: 'Maharashtra',
              district: 'Nashik',
              market: 'Lasalgaon APMC',
              commodity: 'Onion',
              variety: 'Red',
              grade: 'Grade A',
              arrival_date: '08/12/2026',
              min_price: '2200',
              max_price: '2900',
              modal_price: '2600',
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await fetchMarketPrices({
      state: 'Maharashtra',
      district: 'Nashik',
      commodity: 'Onion',
      grade: 'Grade A',
      includeStale: false,
    });

    expect(res.isDemoData).toBe(false);
    expect(res.prices).toHaveLength(1);
    expect(res.prices[0]?.modalPrice).toBe(2600);
  });

  it('falls back gracefully when Agmarknet returns HTTP 500 or empty records', async () => {
    process.env.DATA_GOV_API_KEY = 'test-key';
    resetEnvCache();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('err', { status: 500 }));
    const errRes = await fetchMarketPrices({ state: 'Maharashtra', includeStale: false });
    expect(errRes.isDemoData).toBe(true);
    expect(errRes.fallbackReason).toContain('HTTP 500');

    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ records: [] }), { status: 200 }),
    );
    const emptyRes = await fetchMarketPrices({ commodity: 'Soybean' });
    expect(emptyRes.isDemoData).toBe(true);
    expect(emptyRes.fallbackReason).toContain('zero matching records');
  });

  it('handles empty prices and stale top prices in rule-based fallback across languages', () => {
    const emptyEn = buildRuleBasedRecommendation({
      commodity: 'Saffron',
      quantityQuintals: 5,
      language: 'en',
      prices: [],
    });
    expect(emptyEn.confidence).toBe('Low');
    expect(emptyEn.bestMarket).toBe('No Verified Mandi Found');

    const emptyHi = buildRuleBasedRecommendation({
      commodity: 'Saffron',
      quantityQuintals: 5,
      language: 'hi',
      prices: [],
    });
    expect(emptyHi.recommendation).toMatch(/[\u0900-\u097F]/);

    const emptyMr = buildRuleBasedRecommendation({
      commodity: 'Saffron',
      quantityQuintals: 5,
      language: 'mr',
      prices: [],
    });
    expect(emptyMr.recommendation).toMatch(/[\u0900-\u097F]/);

    const staleEn = buildRuleBasedRecommendation({
      commodity: 'Onion',
      quantityQuintals: 20,
      language: 'en',
      prices: [
        {
          id: 'stale-1',
          market: 'Old Mandi',
          state: 'MP',
          district: 'Indore',
          commodity: 'Onion',
          variety: 'Red',
          grade: 'FAQ',
          unit: 'Quintal',
          minPrice: 1800,
          maxPrice: 2200,
          modalPrice: 2000,
          arrivalDate: '2026-12-01',
          source: 'Agmarknet',
          lastUpdated: '2026-12-01T00:00:00Z',
          qualityFlags: { isStale: true, isOutlier: false, ageDays: 7, notes: ['stale'] },
        },
      ],
    });
    expect(staleEn.confidence).toBe('Low');
    expect(staleEn.timingAdvice).toContain('7 days old');
  });
});
