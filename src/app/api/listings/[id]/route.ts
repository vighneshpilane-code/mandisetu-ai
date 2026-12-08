import { NextResponse } from 'next/server';
import { AppError, handleApiError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { deleteMarketplaceListing } from '@/lib/domain/marketplace';

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to remove listing.', 401, 'UNAUTHORIZED');
    }

    const { id } = await context.params;
    const res = deleteMarketplaceListing(id, session.user.uid, session.user.role);
    if (!res.ok) {
      if (res.reason === 'FORBIDDEN') {
        throw new AppError('You do not have permission to delete this listing.', 403, 'FORBIDDEN');
      }
      throw new AppError('Crop listing not found.', 404, 'NOT_FOUND');
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
