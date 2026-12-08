import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { sanitizeText } from '@/lib/security/sanitize';
import { createBuyerInquiry } from '@/lib/domain/orders';

const InquirySchema = z.object({
  buyerId: z.string().min(1),
  commodity: z.string().min(1).max(60),
  quantityQuintals: z.number().positive().max(10000),
  expectedPricePerQuintal: z.number().positive().max(100000),
  notes: z.string().max(300).default(''),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to send buyer inquiry', 401, 'UNAUTHORIZED');
    }

    const body = InquirySchema.parse(await request.json());
    const result = createBuyerInquiry({
      buyerId: sanitizeText(body.buyerId, 80),
      senderUid: session.user.uid,
      senderName: session.user.name,
      commodity: sanitizeText(body.commodity, 60),
      quantityQuintals: body.quantityQuintals,
      expectedPricePerQuintal: body.expectedPricePerQuintal,
      notes: sanitizeText(body.notes, 300),
    });

    if (!result) {
      throw new AppError('Verified buyer not found', 404, 'NOT_FOUND');
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
