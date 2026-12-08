import { NextResponse } from 'next/server';
import { listOrders } from '@/lib/domain/orders';
import { getServerSession } from '@/lib/security/session';
import { AppError, handleApiError } from '@/lib/errors';

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required to view orders.', 401, 'UNAUTHORIZED');
    }
    return NextResponse.json({ orders: listOrders() });
  } catch (error) {
    return handleApiError(error);
  }
}
