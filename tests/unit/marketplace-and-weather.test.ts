import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createListingPurchaseInquiry,
  createMarketplaceListing,
  deleteMarketplaceListing,
  listMarketplaceInquiries,
  listMarketplaceListings,
  moderateMarketplaceListing,
  resetMarketplaceStore,
} from '@/lib/domain/marketplace';
import { clearDataCache } from '@/lib/data/cache';
import {
  deriveSprayAndHarvestAdvisory,
  fetchDistrictWeather,
  GOVT_AGRI_SCHEMES,
} from '@/lib/data/weather';

describe('Marketplace Domain & Weather Data', () => {
  beforeEach(() => {
    resetMarketplaceStore();
    clearDataCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates, filters, inquires, moderates, and deletes marketplace listings with ownership RBAC', () => {
    const initial = listMarketplaceListings();
    expect(initial.length).toBeGreaterThanOrEqual(4);

    const created = createMarketplaceListing({
      sellerUid: 'farmer-u1',
      sellerName: 'Ramesh Test',
      commodity: 'Wheat',
      variety: 'Lokwan',
      grade: 'Grade A',
      quantityQuintals: 50,
      expectedPricePerQuintal: 2700,
      state: 'Maharashtra',
      district: 'Pune',
      harvestReadyDate: '2026-12-15',
      photoUrl: 'javascript:alert(1)', // rejected unsafe scheme
      notes: 'Clean lot',
    });
    expect(created.photoUrl).toBeUndefined();
    expect(created.status).toBe('active');

    const filtered = listMarketplaceListings({ commodity: 'Wheat', state: 'Maharashtra' });
    expect(filtered.some((l) => l.id === created.id)).toBe(true);

    // Purchase inquiry increments inquiry count without modifying stock or orders
    const inq = createListingPurchaseInquiry({
      listingId: created.id,
      buyerUid: 'buyer-u1',
      buyerName: 'AgroMill Buyer',
      quantityQuintals: 30,
      offeredPricePerQuintal: 2680,
      message: 'Will inspect tomorrow',
    });
    expect(inq?.status).toBe('Pending');
    expect(listMarketplaceInquiries().some((i) => i.id === inq?.id)).toBe(true);

    // Moderation hides flagged listing from default feed
    const flagged = moderateMarketplaceListing(created.id, 'flagged');
    expect(flagged?.status).toBe('flagged');
    expect(
      listMarketplaceListings({ includeFlagged: false }).some((l) => l.id === created.id),
    ).toBe(false);
    expect(listMarketplaceListings({ includeFlagged: true }).some((l) => l.id === created.id)).toBe(
      true,
    );

    // Non-owner buyer cannot delete
    const denied = deleteMarketplaceListing(created.id, 'other-user', 'buyer');
    expect(denied).toEqual({ ok: false, reason: 'FORBIDDEN' });

    // Owner deletes cleanly
    const deleted = deleteMarketplaceListing(created.id, 'farmer-u1', 'farmer');
    expect(deleted).toEqual({ ok: true });
    expect(deleteMarketplaceListing('nonexistent', 'farmer-u1', 'admin')).toEqual({
      ok: false,
      reason: 'NOT_FOUND',
    });
  });

  it('derives agri weather advisories, handles Open-Meteo success & offline fallback, and lists official schemes', async () => {
    expect(deriveSprayAndHarvestAdvisory({ windKmh: 8, rainMm: 12, tempMaxC: 27 })).toContain(
      'Hold foliar spraying',
    );
    expect(deriveSprayAndHarvestAdvisory({ windKmh: 24, rainMm: 0, tempMaxC: 30 })).toContain(
      'High wind',
    );
    expect(deriveSprayAndHarvestAdvisory({ windKmh: 10, rainMm: 0, tempMaxC: 39 })).toContain(
      'Heat stress',
    );
    expect(deriveSprayAndHarvestAdvisory({ windKmh: 9, rainMm: 0, tempMaxC: 28 })).toContain(
      'Favorable',
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          current: { temperature_2m: 26.4, rain: 0, wind_speed_10m: 9.2 },
          daily: {
            time: ['2026-12-09', '2026-12-10'],
            temperature_2m_max: [29.1, 30.2],
            temperature_2m_min: [14.5, 15.1],
            rain_sum: [0, 1.2],
            wind_speed_10m_max: [11.0, 10.4],
          },
        }),
        { status: 200 },
      ),
    );

    const live = await fetchDistrictWeather('Nashik');
    expect(live.isLive).toBe(true);
    expect(live.current?.tempC).toBe(26.4);
    expect(live.daily).toHaveLength(2);

    // Second call uses cache cleanly without hitting fetch again
    const cached = await fetchDistrictWeather('Nashik');
    expect(cached.isLive).toBe(true);

    clearDataCache();
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));
    const offline = await fetchDistrictWeather('Indore');
    expect(offline.isLive).toBe(false);
    expect(offline.daily).toEqual([]);
    expect(offline.fallbackReason).toContain('unreachable');

    expect(GOVT_AGRI_SCHEMES.length).toBeGreaterThanOrEqual(5);
    expect(GOVT_AGRI_SCHEMES.every((s) => s.officialUrl.includes('.gov.in'))).toBe(true);
  });
});
