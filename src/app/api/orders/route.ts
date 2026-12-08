import { NextResponse } from 'next/server';
import { listOrders } from '@/lib/domain/orders';

export async function GET() {
  return NextResponse.json({ orders: listOrders() });
}
