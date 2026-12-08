import { NextResponse } from 'next/server';
import { getServerEnv, isFirebaseAdminConfigured } from '@/lib/env';

export async function GET() {
  const env = getServerEnv();
  return NextResponse.json({
    status: 'ok',
    app: 'MANDISETU',
    timestamp: new Date().toISOString(),
    modes: {
      geminiConfigured: Boolean(env.GEMINI_API_KEY),
      agmarknetConfigured: Boolean(env.DATA_GOV_API_KEY),
      firebaseAdminConfigured: isFirebaseAdminConfigured(),
      demoOtpEnabled: env.NEXT_PUBLIC_DEMO_OTP_ENABLED === 'true',
    },
  });
}
