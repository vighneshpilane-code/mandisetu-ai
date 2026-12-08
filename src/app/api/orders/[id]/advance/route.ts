import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { sanitizeText } from '@/lib/security/sanitize';
import { advanceOrderStage } from '@/lib/domain/orders';

const AdvanceSchema = z.object({
  note: z.string().max(250).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to update order status', 401, 'UNAUTHORIZED');
    }

    const { id } = await context.params;
    const body = AdvanceSchema.parse(await request.json().catch(() => ({})));

    const updated = advanceOrderStage(
      id,
      session.user.name,
      body.note ? sanitizeText(body.note, 250) : undefined,
    );

    if (!updated) {
      throw new AppError('Order not found', 404, 'NOT_FOUND');
    }

    return NextResponse.json({ order: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
