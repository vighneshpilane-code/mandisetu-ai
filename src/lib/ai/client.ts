import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { getServerEnv } from '@/lib/env';
import { logger } from '@/lib/logger';
import {
  AIRecommendationSchema,
  type AIRecommendation,
  type MarketPrice,
  type SupportedLanguage,
} from '@/types';
import {
  buildChatPrompt,
  buildRecommendationPrompt,
  MANDATORY_DISCLAIMER,
  PROMPT_VERSION,
} from '@/lib/ai/prompts/v1';
import {
  enforceGroundingAndSafety,
  sanitizeGuaranteeLanguage,
  scrubUserQuestion,
} from '@/lib/ai/guard';
import { buildRuleBasedRecommendation } from '@/lib/ai/fallback';

const GeminiRawRecommendationSchema = AIRecommendationSchema.omit({
  modelUsed: true,
  promptVersion: true,
  isFallback: true,
});

const ChatResponseSchema = z.object({
  answer: z.string().min(5),
  citedMarkets: z.array(z.string()).default([]),
  confidence: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  disclaimer: z.literal(MANDATORY_DISCLAIMER).default(MANDATORY_DISCLAIMER),
});

export interface ChatAnswer {
  answer: string;
  citedMarkets: string[];
  confidence: 'Low' | 'Medium' | 'High';
  disclaimer: typeof MANDATORY_DISCLAIMER;
  modelUsed: string;
  isFallback: boolean;
}

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function callGeminiWithRetry(
  prompt: string,
  timeoutMs = 10_000,
): Promise<{ text: string; model: string }> {
  const env = getServerEnv();
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const model = env.GEMINI_MODEL || 'gemini-2.5-flash';

  let lastError: unknown;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const responsePromise = ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Gemini timeout after ${timeoutMs}ms`)), timeoutMs),
      );

      const result = await Promise.race([responsePromise, timeoutPromise]);
      const text = result.text;
      if (!text) throw new Error('Empty response from Gemini');
      return { text, model };
    } catch (err) {
      lastError = err;
      logger.warn('Gemini call attempt failed', {
        attempt,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gemini request failed');
}

export async function generateMarketRecommendation(input: {
  commodity: string;
  quantityQuintals: number;
  language: SupportedLanguage;
  farmerDistrict?: string;
  prices: MarketPrice[];
  userQuestion?: string;
}): Promise<AIRecommendation> {
  const safeQuestion = input.userQuestion ? scrubUserQuestion(input.userQuestion) : undefined;
  const prompt = buildRecommendationPrompt({
    ...input,
    userQuestion: safeQuestion,
  });

  try {
    const { text, model } = await callGeminiWithRetry(prompt);
    const parsedJson = extractJsonObject(text);
    const validated = GeminiRawRecommendationSchema.parse({
      ...(parsedJson as Record<string, unknown>),
      disclaimer: MANDATORY_DISCLAIMER,
    });

    const full: AIRecommendation = {
      ...validated,
      modelUsed: model,
      promptVersion: PROMPT_VERSION,
      isFallback: false,
    };

    return enforceGroundingAndSafety(full, input.prices);
  } catch (err) {
    logger.warn('Falling back to deterministic recommendation', {
      reason: err instanceof Error ? err.message : String(err),
    });
    const fallback = buildRuleBasedRecommendation(input);
    return enforceGroundingAndSafety(fallback, input.prices);
  }
}

export async function answerMarketQuestion(input: {
  question: string;
  language: SupportedLanguage;
  prices: MarketPrice[];
}): Promise<ChatAnswer> {
  const safeQuestion = scrubUserQuestion(input.question);
  const prompt = buildChatPrompt({
    question: safeQuestion,
    language: input.language,
    prices: input.prices,
  });

  try {
    const { text, model } = await callGeminiWithRetry(prompt);
    const parsedJson = extractJsonObject(text);
    const validated = ChatResponseSchema.parse({
      ...(parsedJson as Record<string, unknown>),
      disclaimer: MANDATORY_DISCLAIMER,
    });

    return {
      ...validated,
      answer: sanitizeGuaranteeLanguage(validated.answer),
      modelUsed: model,
      isFallback: false,
    };
  } catch {
    const top = [...input.prices].sort((a, b) => b.modalPrice - a.modalPrice)[0];
    const fallbackAnswer = top
      ? input.language === 'hi'
        ? `सत्यापित डेटा के अनुसार ${top.commodity} का सबसे ऊंचा मॉडल भाव ${top.market} में ₹${top.modalPrice}/क्विंटल (${top.arrivalDate}) दर्ज है। अनुमान मात्र, गारंटी नहीं।`
        : input.language === 'mr'
          ? `प्रमाणित माहितीनुसार ${top.commodity} चा सर्वाधिक सरासरी दर ${top.market} येथे ₹${top.modalPrice}/क्विंटल (${top.arrivalDate}) आहे. हा फक्त अंदाज आहे, हमी नाही.`
          : `Based on verified market records, ${top.market} currently shows the highest modal price for ${top.commodity} at ₹${top.modalPrice}/Quintal (${top.arrivalDate}, ${top.source}). Estimate only. Not guaranteed.`
      : 'No verified market quotes match your question right now. Please select a commodity from the live mandi table.';

    return {
      answer: fallbackAnswer,
      citedMarkets: top ? [top.market] : [],
      confidence: top ? 'Medium' : 'Low',
      disclaimer: MANDATORY_DISCLAIMER,
      modelUsed: 'rule-based-fallback',
      isFallback: true,
    };
  }
}
