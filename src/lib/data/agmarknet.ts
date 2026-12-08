import { getServerEnv } from '@/lib/env';
import { logger } from '@/lib/logger';
import { getCachedValue, setCachedValue } from '@/lib/data/cache';
import {
  applyDataQualityFlags,
  deduplicatePrices,
  normalizeAgmarknetRecord,
  type RawAgmarknetRecord,
} from '@/lib/data/quality';
import { SEED_RAW_PRICES } from '@/lib/data/seed';
import type { MarketPrice } from '@/types';

export interface MarketPriceQuery {
  commodity?: string;
  state?: string;
  district?: string;
  grade?: string;
  includeStale?: boolean;
}

export interface MarketPriceResponse {
  prices: MarketPrice[];
  isDemoData: boolean;
  sourceLabel: string;
  lastUpdated: string;
  fallbackReason?: string;
  stats: {
    total: number;
    staleCount: number;
    outlierCount: number;
  };
}

function buildSeedPrices(): MarketPrice[] {
  const fetchedAt = new Date().toISOString();
  const base: MarketPrice[] = SEED_RAW_PRICES.map((item, idx) => ({
    ...item,
    id: `seed-${idx}-${item.commodity.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${item.district.toLowerCase()}`,
    lastUpdated: fetchedAt,
    qualityFlags: {
      isStale: false,
      isOutlier: false,
      ageDays: 0,
      notes: [],
    },
  }));
  return applyDataQualityFlags(deduplicatePrices(base));
}

function filterPrices(rows: MarketPrice[], query: MarketPriceQuery): MarketPrice[] {
  return rows.filter((row) => {
    if (
      query.commodity &&
      query.commodity !== 'All' &&
      row.commodity.toLowerCase() !== query.commodity.toLowerCase()
    ) {
      return false;
    }
    if (
      query.state &&
      query.state !== 'All' &&
      row.state.toLowerCase() !== query.state.toLowerCase()
    ) {
      return false;
    }
    if (
      query.district &&
      query.district !== 'All' &&
      row.district.toLowerCase() !== query.district.toLowerCase()
    ) {
      return false;
    }
    if (
      query.grade &&
      query.grade !== 'All' &&
      row.grade.toLowerCase() !== query.grade.toLowerCase()
    ) {
      return false;
    }
    if (query.includeStale === false && row.qualityFlags.isStale) {
      return false;
    }
    return true;
  });
}

export async function fetchMarketPrices(
  query: MarketPriceQuery = {},
): Promise<MarketPriceResponse> {
  const env = getServerEnv();
  const cacheKey = `agmarknet:${query.state || 'all'}:${query.commodity || 'all'}`;

  let allPrices: MarketPrice[] | null = null;
  let isDemoData = false;
  let fallbackReason: string | undefined;
  let sourceLabel = 'Agmarknet (data.gov.in)';

  const cached = getCachedValue<{
    prices: MarketPrice[];
    isDemoData: boolean;
    sourceLabel: string;
  }>(cacheKey);

  if (cached) {
    allPrices = cached.prices;
    isDemoData = cached.isDemoData;
    sourceLabel = cached.sourceLabel;
  } else if (env.DATA_GOV_API_KEY) {
    try {
      const url = new URL(
        `https://api.data.gov.in/resource/${encodeURIComponent(env.DATA_GOV_RESOURCE_ID)}`,
      );
      url.searchParams.set('api-key', env.DATA_GOV_API_KEY);
      url.searchParams.set('format', 'json');
      url.searchParams.set('limit', '100');
      if (query.state && query.state !== 'All') {
        url.searchParams.set('filters[state]', query.state);
      }
      if (query.commodity && query.commodity !== 'All') {
        url.searchParams.set('filters[commodity]', query.commodity);
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url.toString(), {
        signal: controller.signal,
        next: { revalidate: 900 },
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Agmarknet API HTTP ${res.status}`);
      }

      const json = (await res.json()) as { records?: RawAgmarknetRecord[] };
      const fetchedAt = new Date().toISOString();
      const normalized = (json.records ?? [])
        .map((rec) => normalizeAgmarknetRecord(rec, 'Agmarknet (data.gov.in)', fetchedAt))
        .filter((rec): rec is MarketPrice => rec !== null);

      if (normalized.length > 0) {
        allPrices = applyDataQualityFlags(deduplicatePrices(normalized));
        setCachedValue(cacheKey, { prices: allPrices, isDemoData: false, sourceLabel });
      } else {
        isDemoData = true;
        fallbackReason = 'Agmarknet returned zero matching records; showing verified demo dataset.';
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upstream fetch failed';
      logger.warn('Agmarknet fetch failed, falling back to demo data', { msg });
      isDemoData = true;
      fallbackReason = `Agmarknet live feed unavailable (${msg}); showing Demo Data mode.`;
    }
  } else {
    isDemoData = true;
    fallbackReason = 'DATA_GOV_API_KEY not configured; showing Demo Data mode.';
  }

  if (!allPrices) {
    allPrices = buildSeedPrices();
    sourceLabel = 'Demo Data (Agmarknet Schema)';
    setCachedValue(cacheKey, { prices: allPrices, isDemoData: true, sourceLabel }, 5 * 60 * 1000);
  }

  const filtered = filterPrices(allPrices, query);
  const staleCount = filtered.filter((p) => p.qualityFlags.isStale).length;
  const outlierCount = filtered.filter((p) => p.qualityFlags.isOutlier).length;

  return {
    prices: filtered,
    isDemoData,
    sourceLabel,
    lastUpdated: filtered[0]?.lastUpdated ?? new Date().toISOString(),
    fallbackReason,
    stats: {
      total: filtered.length,
      staleCount,
      outlierCount,
    },
  };
}
