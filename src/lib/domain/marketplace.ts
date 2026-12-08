import type { CropListing, CropListingStatus, MarketplaceInquiry } from '@/types';

export const SEED_CROP_LISTINGS: CropListing[] = [
  {
    id: 'LST-101',
    sellerUid: 'seed-farmer-1',
    sellerName: 'Rameshwar Deshmukh',
    commodity: 'Onion',
    variety: 'Red Nashik 55mm+',
    grade: 'Grade A',
    quantityQuintals: 45,
    expectedPricePerQuintal: 2580,
    state: 'Maharashtra',
    district: 'Nashik',
    harvestReadyDate: '2026-12-10',
    photoUrl:
      'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=640&q=75',
    notes: 'Sun-cured 21 days in ventilated chawl, zero sprouting, 50kg mesh bags ready.',
    status: 'active',
    inquiryCount: 1,
    createdAt: '2026-12-06T09:30:00Z',
  },
  {
    id: 'LST-102',
    sellerUid: 'seed-farmer-2',
    sellerName: 'Savitri Bai Patidar',
    commodity: 'Soybean',
    variety: 'JS-9560 Yellow',
    grade: 'FAQ',
    quantityQuintals: 60,
    expectedPricePerQuintal: 4920,
    state: 'Madhya Pradesh',
    district: 'Indore',
    harvestReadyDate: '2026-12-09',
    photoUrl:
      'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=640&q=75',
    notes: 'Machine cleaned lot, <10.5% moisture tested at FPO center.',
    status: 'active',
    inquiryCount: 2,
    createdAt: '2026-12-07T11:15:00Z',
  },
  {
    id: 'LST-103',
    sellerUid: 'seed-farmer-3',
    sellerName: 'Kallappa Biradar',
    commodity: 'Tur (Arhar / Pigeon Pea)',
    variety: 'BSMR-736 Red',
    grade: 'FAQ',
    quantityQuintals: 32,
    expectedPricePerQuintal: 9650,
    state: 'Maharashtra',
    district: 'Latur',
    harvestReadyDate: '2026-12-12',
    photoUrl:
      'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=640&q=75',
    notes: 'Bold grain, pesticide-residue tested, ideal for dal mills.',
    status: 'active',
    inquiryCount: 0,
    createdAt: '2026-12-08T07:45:00Z',
  },
  {
    id: 'LST-104',
    sellerUid: 'seed-farmer-4',
    sellerName: 'Harjinder Singh Gill',
    commodity: 'Wheat',
    variety: 'HD-3086 Sharbati',
    grade: 'Grade A',
    quantityQuintals: 110,
    expectedPricePerQuintal: 2690,
    state: 'Punjab',
    district: 'Ludhiana',
    harvestReadyDate: '2026-12-11',
    notes: 'Dry grain in warehouse pallets, e-NWR receipt transferable.',
    status: 'active',
    inquiryCount: 1,
    createdAt: '2026-12-08T08:20:00Z',
  },
];

let listingsStore: CropListing[] = [...SEED_CROP_LISTINGS];
let marketplaceInquiriesStore: MarketplaceInquiry[] = [
  {
    id: 'MINQ-301',
    listingId: 'LST-101',
    commodity: 'Onion',
    sellerName: 'Rameshwar Deshmukh',
    buyerUid: 'buyer-seed-1',
    buyerName: 'Sahyadri Fresh Exports',
    quantityQuintals: 40,
    offeredPricePerQuintal: 2540,
    message: 'Can pick up Friday morning with digital weighment & RTGS.',
    status: 'Pending',
    createdAt: '2026-12-08T09:00:00Z',
  },
];

export interface ListingFilterOptions {
  commodity?: string;
  state?: string;
  search?: string;
  maxPrice?: number;
  includeFlagged?: boolean;
}

export function listMarketplaceListings(filters: ListingFilterOptions = {}): CropListing[] {
  return listingsStore.filter((item) => {
    if (!filters.includeFlagged && item.status === 'flagged') return false;
    if (
      filters.commodity &&
      filters.commodity !== 'All' &&
      item.commodity.toLowerCase() !== filters.commodity.toLowerCase()
    ) {
      return false;
    }
    if (
      filters.state &&
      filters.state !== 'All' &&
      item.state.toLowerCase() !== filters.state.toLowerCase()
    ) {
      return false;
    }
    if (
      typeof filters.maxPrice === 'number' &&
      Number.isFinite(filters.maxPrice) &&
      filters.maxPrice > 0 &&
      item.expectedPricePerQuintal > filters.maxPrice
    ) {
      return false;
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      if (
        q &&
        !item.commodity.toLowerCase().includes(q) &&
        !item.variety.toLowerCase().includes(q) &&
        !item.district.toLowerCase().includes(q) &&
        !item.sellerName.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });
}

export function createMarketplaceListing(input: {
  sellerUid: string;
  sellerName: string;
  commodity: string;
  variety: string;
  grade: string;
  quantityQuintals: number;
  expectedPricePerQuintal: number;
  state: string;
  district: string;
  harvestReadyDate: string;
  photoUrl?: string;
  notes: string;
}): CropListing {
  const safePhoto =
    input.photoUrl &&
    (input.photoUrl.startsWith('https://') ||
      input.photoUrl.startsWith('data:image/jpeg;base64,') ||
      input.photoUrl.startsWith('data:image/png;base64,') ||
      input.photoUrl.startsWith('data:image/webp;base64,'))
      ? input.photoUrl
      : undefined;

  const created: CropListing = {
    id: `LST-${Date.now().toString().slice(-5)}`,
    sellerUid: input.sellerUid,
    sellerName: input.sellerName,
    commodity: input.commodity,
    variety: input.variety,
    grade: input.grade,
    quantityQuintals: input.quantityQuintals,
    expectedPricePerQuintal: input.expectedPricePerQuintal,
    state: input.state,
    district: input.district,
    harvestReadyDate: input.harvestReadyDate,
    photoUrl: safePhoto,
    notes: input.notes,
    status: 'active',
    inquiryCount: 0,
    createdAt: new Date().toISOString(),
  };

  listingsStore = [created, ...listingsStore];
  return created;
}

export function deleteMarketplaceListing(
  listingId: string,
  requesterUid: string,
  requesterRole: string,
): { ok: boolean; reason?: 'NOT_FOUND' | 'FORBIDDEN' } {
  const target = listingsStore.find((l) => l.id === listingId);
  if (!target) return { ok: false, reason: 'NOT_FOUND' };
  if (target.sellerUid !== requesterUid && requesterRole !== 'admin' && requesterRole !== 'fpo') {
    return { ok: false, reason: 'FORBIDDEN' };
  }
  listingsStore = listingsStore.filter((l) => l.id !== listingId);
  return { ok: true };
}

export function moderateMarketplaceListing(
  listingId: string,
  status: CropListingStatus,
): CropListing | null {
  const idx = listingsStore.findIndex((l) => l.id === listingId);
  if (idx === -1) return null;
  const updated: CropListing = {
    ...listingsStore[idx]!,
    status,
  };
  listingsStore[idx] = updated;
  return updated;
}

export function listMarketplaceInquiries(): MarketplaceInquiry[] {
  return marketplaceInquiriesStore;
}

export function createListingPurchaseInquiry(input: {
  listingId: string;
  buyerUid: string;
  buyerName: string;
  quantityQuintals: number;
  offeredPricePerQuintal: number;
  message: string;
}): MarketplaceInquiry | null {
  const idx = listingsStore.findIndex((l) => l.id === input.listingId);
  if (idx === -1) return null;
  const listing = listingsStore[idx]!;

  listingsStore[idx] = {
    ...listing,
    inquiryCount: listing.inquiryCount + 1,
  };

  const inquiry: MarketplaceInquiry = {
    id: `MINQ-${Date.now().toString().slice(-5)}`,
    listingId: listing.id,
    commodity: listing.commodity,
    sellerName: listing.sellerName,
    buyerUid: input.buyerUid,
    buyerName: input.buyerName,
    quantityQuintals: Math.min(input.quantityQuintals, listing.quantityQuintals),
    offeredPricePerQuintal: input.offeredPricePerQuintal,
    message: input.message,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  marketplaceInquiriesStore = [inquiry, ...marketplaceInquiriesStore];
  return inquiry;
}

export function resetMarketplaceStore(): void {
  listingsStore = [...SEED_CROP_LISTINGS];
  marketplaceInquiriesStore = [
    {
      id: 'MINQ-301',
      listingId: 'LST-101',
      commodity: 'Onion',
      sellerName: 'Rameshwar Deshmukh',
      buyerUid: 'buyer-seed-1',
      buyerName: 'Sahyadri Fresh Exports',
      quantityQuintals: 40,
      offeredPricePerQuintal: 2540,
      message: 'Can pick up Friday morning with digital weighment & RTGS.',
      status: 'Pending',
      createdAt: '2026-12-08T09:00:00Z',
    },
  ];
}
