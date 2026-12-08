import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { joinPool } from '@/lib/domain/pools';

const JoinPoolSchema = z.object({
  quantityQuintals: z.number().positive().max(5000),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to join a pool', 401, 'UNAUTHORIZED');
    }

    const { id } = await context.params;
    const body = JoinPoolSchema.parse(await request.json());

    const updated = joinPool(id, {
      uid: session.user.uid,
      farmerName: session.user.name,
      district: session.user.district,
      quantityQuintals: body.quantityQuintals,
    });

    if (!updated) {
      throw new AppError('Collective pool not found', 404, 'NOT_FOUND');
    }

    return NextResponse.json({ pool: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
