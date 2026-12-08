import type { MarketPrice } from '@/types';
import { sanitizeText } from '@/lib/security/sanitize';

export interface RawAgmarknetRecord {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
}

export function parseArrivalDateToIso(rawDate: string | undefined): string {
  if (!rawDate) return new Date().toISOString().slice(0, 10);
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm}-${dd}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export function computeAgeDays(isoDate: string, referenceDate = new Date()): number {
  const target = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) return 0;
  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );
  const diffMs = refUtc - target.getTime();
  return Math.max(0, Math.floor(diffMs / 86_400_000));
}

export function normalizeAgmarknetRecord(
  raw: RawAgmarknetRecord,
  source: string,
  fetchedAt = new Date().toISOString(),
): MarketPrice | null {
  const market = sanitizeText(raw.market || '', 80);
  const state = sanitizeText(raw.state || '', 60);
  const district = sanitizeText(raw.district || '', 60);
  const commodity = sanitizeText(raw.commodity || '', 60);
  if (!market || !state || !commodity) return null;

  const minRaw = Number(raw.min_price);
  const maxRaw = Number(raw.max_price);
  const modalRaw = Number(raw.modal_price);

  if (!Number.isFinite(modalRaw) || modalRaw <= 0) return null;

  const minPrice = Number.isFinite(minRaw) && minRaw > 0 ? minRaw : modalRaw;
  const maxPrice =
    Number.isFinite(maxRaw) && maxRaw >= minPrice ? maxRaw : Math.max(modalRaw, minPrice);
  const clampedModal = Math.min(Math.max(modalRaw, minPrice), maxPrice);

  const arrivalDate = parseArrivalDateToIso(raw.arrival_date);
  const variety = sanitizeText(raw.variety || 'Standard', 50) || 'Standard';
  const grade = sanitizeText(raw.grade || 'FAQ', 30) || 'FAQ';

  const id =
    `${state}-${district || market}-${market}-${commodity}-${variety}-${grade}-${arrivalDate}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

  return {
    id,
    market,
    state,
    district: district || market,
    commodity,
    variety,
    grade,
    unit: 'Quintal',
    minPrice: Math.round(minPrice),
    maxPrice: Math.round(maxPrice),
    modalPrice: Math.round(clampedModal),
    arrivalDate,
    source,
    lastUpdated: fetchedAt,
    qualityFlags: {
      isStale: false,
      isOutlier: false,
      ageDays: 0,
      notes: [],
    },
  };
}

export function deduplicatePrices(rows: MarketPrice[]): MarketPrice[] {
  const seen = new Map<string, MarketPrice>();
  for (const row of rows) {
    const key = [
      row.market.toLowerCase(),
      row.commodity.toLowerCase(),
      row.variety.toLowerCase(),
      row.grade.toLowerCase(),
      row.arrivalDate,
    ].join('|');

    const existing = seen.get(key);
    if (!existing || row.lastUpdated > existing.lastUpdated) {
      seen.set(key, row);
    }
  }
  return Array.from(seen.values());
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  }
  return sorted[mid] ?? 0;
}

export function applyDataQualityFlags(
  rows: MarketPrice[],
  referenceDate = new Date(),
  staleThresholdDays = 3,
): MarketPrice[] {
  const byCommodity = new Map<string, number[]>();
  for (const row of rows) {
    const key = row.commodity.toLowerCase();
    const list = byCommodity.get(key) ?? [];
    list.push(row.modalPrice);
    byCommodity.set(key, list);
  }

  return rows.map((row) => {
    const ageDays = computeAgeDays(row.arrivalDate, referenceDate);
    const isStale = ageDays > staleThresholdDays;

    const prices = byCommodity.get(row.commodity.toLowerCase()) ?? [];
    let isOutlier = false;
    const notes: string[] = [];

    if (isStale) {
      notes.push(`Stale quote (${ageDays} days old > ${staleThresholdDays}d threshold)`);
    }

    if (prices.length >= 3) {
      const med = median(prices);
      if (med > 0) {
        const deviationPct = Math.abs(row.modalPrice - med) / med;
        if (deviationPct > 0.35) {
          isOutlier = true;
          notes.push(
            `Price outlier (${Math.round(deviationPct * 100)}% deviation from commodity median ₹${Math.round(med)})`,
          );
        }
      }
    }

    return {
      ...row,
      qualityFlags: {
        isStale,
        isOutlier,
        ageDays,
        notes,
      },
    };
  });
}
