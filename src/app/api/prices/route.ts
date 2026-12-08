import { NextResponse } from 'next/server';
import { fetchMarketPrices } from '@/lib/data/agmarknet';
import { handleApiError, AppError } from '@/lib/errors';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { sanitizeText } from '@/lib/security/sanitize';

export async function GET(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const rate = checkRateLimit(`prices:${clientIp}`, 120, 60_000);
    if (!rate.allowed) {
      throw new AppError('Rate limit exceeded for price queries.', 429, 'RATE_LIMITED');
    }

    const { searchParams } = new URL(request.url);
    const commodity = sanitizeText(searchParams.get('commodity') || '', 60) || undefined;
    const state = sanitizeText(searchParams.get('state') || '', 60) || undefined;
    const district = sanitizeText(searchParams.get('district') || '', 60) || undefined;
    const grade = sanitizeText(searchParams.get('grade') || '', 30) || undefined;
    const includeStale = searchParams.get('includeStale') !== 'false';

    const result = await fetchMarketPrices({
      commodity,
      state,
      district,
      grade,
      includeStale,
    });

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
