import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { sanitizeText } from '@/lib/security/sanitize';
import { getServerSession } from '@/lib/security/session';
import { fetchMarketPrices } from '@/lib/data/agmarknet';
import { generateMarketRecommendation } from '@/lib/ai/client';
import { SupportedLanguageSchema } from '@/types';

const RecommendRequestSchema = z.object({
  commodity: z.string().min(1).max(60),
  quantityQuintals: z.number().positive().max(10000).default(25),
  language: SupportedLanguageSchema.default('en'),
  state: z.string().max(60).optional(),
  district: z.string().max(60).optional(),
  userQuestion: z.string().max(400).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required for AI recommendations.', 401, 'UNAUTHORIZED');
    }

    const clientIp = getClientIdentifier(request);
    const rate = checkRateLimit(`ai-recommend:${clientIp}`, 30, 60_000);
    if (!rate.allowed) {
      throw new AppError('Too many AI requests. Please wait a minute.', 429, 'RATE_LIMITED');
    }

    const body = RecommendRequestSchema.parse(await request.json());
    const commodity = sanitizeText(body.commodity, 60);
    const state = body.state ? sanitizeText(body.state, 60) : undefined;
    const district = body.district ? sanitizeText(body.district, 60) : undefined;
    const userQuestion = body.userQuestion ? sanitizeText(body.userQuestion, 400) : undefined;

    const marketResponse = await fetchMarketPrices({
      commodity,
      state,
    });

    const recommendation = await generateMarketRecommendation({
      commodity,
      quantityQuintals: body.quantityQuintals,
      language: body.language,
      farmerDistrict: district,
      prices: marketResponse.prices,
      userQuestion,
    });

    return NextResponse.json({
      recommendation,
      marketContext: {
        isDemoData: marketResponse.isDemoData,
        sourceLabel: marketResponse.sourceLabel,
        count: marketResponse.prices.length,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
