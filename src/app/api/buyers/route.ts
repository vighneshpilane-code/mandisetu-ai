import { NextResponse } from 'next/server';
import { listInquiries, listVerifiedBuyers } from '@/lib/domain/orders';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const commodity = searchParams.get('commodity');
  const buyers = listVerifiedBuyers().filter((b) =>
    commodity && commodity !== 'All'
      ? b.commodities.some((c) => c.toLowerCase() === commodity.toLowerCase())
      : true,
  );
  return NextResponse.json({ buyers, inquiries: listInquiries() });
}
