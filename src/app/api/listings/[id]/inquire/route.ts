import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AppError, handleApiError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { sanitizeText } from '@/lib/security/sanitize';
import { createListingPurchaseInquiry } from '@/lib/domain/marketplace';

const PurchaseInquirySchema = z.object({
  quantityQuintals: z.number().positive().max(25000),
  offeredPricePerQuintal: z.number().positive().max(200000),
  message: z.string().max(300).default('Interested in inspecting lot and direct pickup.'),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to submit a buyer inquiry.', 401, 'UNAUTHORIZED');
    }

    const { id } = await context.params;
    const body = PurchaseInquirySchema.parse(await request.json());

    const inquiry = createListingPurchaseInquiry({
      listingId: id,
      buyerUid: session.user.uid,
      buyerName: session.user.name,
      quantityQuintals: body.quantityQuintals,
      offeredPricePerQuintal: body.offeredPricePerQuintal,
      message: sanitizeText(body.message, 300),
    });

    if (!inquiry) {
      throw new AppError('Crop listing not found.', 404, 'NOT_FOUND');
    }

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
