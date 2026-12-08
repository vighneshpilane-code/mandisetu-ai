import { describe, expect, it } from 'vitest';
import {
  applyDataQualityFlags,
  computeAgeDays,
  deduplicatePrices,
  normalizeAgmarknetRecord,
  parseArrivalDateToIso,
} from '@/lib/data/quality';

describe('Agmarknet Normalization & Data Quality Layer', () => {
  it('normalizes DD/MM/YYYY and YYYY-MM-DD arrival dates', () => {
    expect(parseArrivalDateToIso('08/12/2026')).toBe('2026-12-08');
    expect(parseArrivalDateToIso('2026-12-07')).toBe('2026-12-07');
  });

  it('normalizes valid Agmarknet record and rejects invalid modal prices', () => {
    const valid = normalizeAgmarknetRecord(
      {
        state: 'Maharashtra',
        district: 'Nashik',
        market: 'Lasalgaon APMC',
        commodity: 'Onion',
        variety: 'Red',
        grade: 'Grade A',
        arrival_date: '08/12/2026',
        min_price: '2100',
        max_price: '2800',
        modal_price: '2550',
      },
      'Agmarknet (data.gov.in)',
      '2026-12-08T10:00:00Z',
    );

    expect(valid).not.toBeNull();
    expect(valid?.unit).toBe('Quintal');
    expect(valid?.modalPrice).toBe(2550);

    const invalid = normalizeAgmarknetRecord(
      { market: 'X', state: 'MH', commodity: 'Onion', modal_price: '0' },
      'Agmarknet',
    );
    expect(invalid).toBeNull();
  });

  it('deduplicates records keeping the newest lastUpdated timestamp', () => {
    const a = normalizeAgmarknetRecord(
      {
        state: 'MP',
        district: 'Indore',
        market: 'Indore Mandi',
        commodity: 'Soybean',
        arrival_date: '2026-12-08',
        modal_price: 4700,
      },
      'Agmarknet',
      '2026-12-08T08:00:00Z',
    )!;
    const b = normalizeAgmarknetRecord(
      {
        state: 'MP',
        district: 'Indore',
        market: 'Indore Mandi',
        commodity: 'Soybean',
        arrival_date: '2026-12-08',
        modal_price: 4760,
      },
      'Agmarknet',
      '2026-12-08T12:00:00Z',
    )!;

    const deduped = deduplicatePrices([a, b]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.modalPrice).toBe(4760);
  });

  it('flags stale (>3 days) and outlier (>35% from median) records', () => {
    const ref = new Date('2026-12-08T00:00:00Z');
    expect(computeAgeDays('2026-12-03', ref)).toBe(5);

    const rows = [
      normalizeAgmarknetRecord(
        {
          state: 'MH',
          district: 'Nashik',
          market: 'M1',
          commodity: 'Onion',
          arrival_date: '2026-12-08',
          modal_price: 2500,
        },
        'Test',
      )!,
      normalizeAgmarknetRecord(
        {
          state: 'MH',
          district: 'Pune',
          market: 'M2',
          commodity: 'Onion',
          arrival_date: '2026-12-08',
          modal_price: 2600,
        },
        'Test',
      )!,
      normalizeAgmarknetRecord(
        {
          state: 'MP',
          district: 'Indore',
          market: 'M3',
          commodity: 'Onion',
          arrival_date: '2026-12-02',
          modal_price: 5500,
        },
        'Test',
      )!,
    ];

    const flagged = applyDataQualityFlags(rows, ref, 3);
    expect(flagged[0]?.qualityFlags.isStale).toBe(false);
    expect(flagged[0]?.qualityFlags.isOutlier).toBe(false);
    expect(flagged[2]?.qualityFlags.isStale).toBe(true);
    expect(flagged[2]?.qualityFlags.isOutlier).toBe(true);
    expect(flagged[2]?.qualityFlags.notes.length).toBe(2);
  });
});
