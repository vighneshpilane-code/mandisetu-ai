import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/lib/errors';
import { getClientIdentifier } from '@/lib/security/rate-limit';
import { sendSmsOtp } from '@/lib/auth/sms-otp';

const SendOtpSchema = z.object({
  phone: z.string().min(10).max(20),
});

export async function POST(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const body = SendOtpSchema.parse(await request.json());
    const result = await sendSmsOtp(body.phone, clientIp);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
