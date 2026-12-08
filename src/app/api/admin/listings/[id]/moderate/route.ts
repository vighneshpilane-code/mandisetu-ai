import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AppError, handleApiError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { moderateMarketplaceListing } from '@/lib/domain/marketplace';
import { CropListingStatusSchema } from '@/types';

const ModerateSchema = z.object({
  status: CropListingStatusSchema,
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    if (session.user.role !== 'admin' && session.user.role !== 'fpo') {
      throw new AppError(
        'Only FPO leaders or administrators can moderate marketplace listings.',
        403,
        'FORBIDDEN',
      );
    }

    const { id } = await context.params;
    const body = ModerateSchema.parse(await request.json());
    const updated = moderateMarketplaceListing(id, body.status);
    if (!updated) {
      throw new AppError('Crop listing not found.', 404, 'NOT_FOUND');
    }

    return NextResponse.json({ listing: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
