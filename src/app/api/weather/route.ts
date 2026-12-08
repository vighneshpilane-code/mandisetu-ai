import { NextResponse } from 'next/server';
import { fetchDistrictWeather } from '@/lib/data/weather';
import { handleApiError, AppError } from '@/lib/errors';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { sanitizeText } from '@/lib/security/sanitize';

export async function GET(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const rate = checkRateLimit(`weather:${clientIp}`, 60, 60_000);
    if (!rate.allowed) {
      throw new AppError('Weather request rate limit exceeded.', 429, 'RATE_LIMITED');
    }

    const { searchParams } = new URL(request.url);
    const district = sanitizeText(searchParams.get('district') || 'Nashik', 60);
    const forecast = await fetchDistrictWeather(district);
    return NextResponse.json(forecast);
  } catch (error) {
    return handleApiError(error);
  }
}
