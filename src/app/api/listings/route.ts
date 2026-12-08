import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AppError, handleApiError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { sanitizeRecord, sanitizeText } from '@/lib/security/sanitize';
import {
  createMarketplaceListing,
  listMarketplaceInquiries,
  listMarketplaceListings,
} from '@/lib/domain/marketplace';

const CreateListingSchema = z.object({
  commodity: z.string().min(1).max(60),
  variety: z.string().min(1).max(60),
  grade: z.string().min(1).max(30).default('FAQ'),
  quantityQuintals: z.number().positive().max(25000),
  expectedPricePerQuintal: z.number().positive().max(200000),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(60),
  harvestReadyDate: z.string().min(8).max(20),
  photoUrl: z.string().max(400000).optional(),
  notes: z.string().max(400).default(''),
});

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError(
        'Authentication required to view marketplace listings.',
        401,
        'UNAUTHORIZED',
      );
    }

    const { searchParams } = new URL(request.url);
    const commodity = sanitizeText(searchParams.get('commodity') || '', 60) || undefined;
    const state = sanitizeText(searchParams.get('state') || '', 60) || undefined;
    const search = sanitizeText(searchParams.get('search') || '', 60) || undefined;
    const maxPriceRaw = searchParams.get('maxPrice');
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;
    const includeFlagged = session.user.role === 'admin' || session.user.role === 'fpo';

    return NextResponse.json({
      listings: listMarketplaceListings({ commodity, state, search, maxPrice, includeFlagged }),
      inquiries: listMarketplaceInquiries(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to create a crop listing.', 401, 'UNAUTHORIZED');
    }

    const raw = CreateListingSchema.parse(await request.json());
    const clean = sanitizeRecord(raw);

    const listing = createMarketplaceListing({
      sellerUid: session.user.uid,
      sellerName: session.user.name,
      commodity: clean.commodity,
      variety: clean.variety,
      grade: clean.grade,
      quantityQuintals: clean.quantityQuintals,
      expectedPricePerQuintal: clean.expectedPricePerQuintal,
      state: clean.state,
      district: clean.district,
      harvestReadyDate: clean.harvestReadyDate,
      photoUrl: raw.photoUrl,
      notes: clean.notes,
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
