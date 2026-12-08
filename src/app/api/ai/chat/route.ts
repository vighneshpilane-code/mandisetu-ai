import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, AppError } from '@/lib/errors';
import { checkRateLimit, getClientIdentifier } from '@/lib/security/rate-limit';
import { sanitizeText } from '@/lib/security/sanitize';
import { getServerSession } from '@/lib/security/session';
import { fetchMarketPrices } from '@/lib/data/agmarknet';
import { answerMarketQuestion } from '@/lib/ai/client';
import { SupportedLanguageSchema } from '@/types';

const ChatRequestSchema = z.object({
  question: z.string().min(2).max(400),
  commodity: z.string().max(60).optional(),
  language: SupportedLanguageSchema.default('en'),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required for AI advisor chat.', 401, 'UNAUTHORIZED');
    }

    const clientIp = getClientIdentifier(request);
    const rate = checkRateLimit(`ai-chat:${clientIp}`, 30, 60_000);
    if (!rate.allowed) {
      throw new AppError('Too many chat messages. Please wait a moment.', 429, 'RATE_LIMITED');
    }

    const body = ChatRequestSchema.parse(await request.json());
    const commodity = body.commodity ? sanitizeText(body.commodity, 60) : undefined;
    const question = sanitizeText(body.question, 400);

    const marketResponse = await fetchMarketPrices({ commodity });
    const answer = await answerMarketQuestion({
      question,
      language: body.language,
      prices: marketResponse.prices,
    });

    return NextResponse.json({
      ...answer,
      isDemoData: marketResponse.isDemoData,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
