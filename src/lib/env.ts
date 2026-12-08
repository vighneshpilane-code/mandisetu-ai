import { z } from 'zod';

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().min(1).default('gemini-2.5-flash'),
  DATA_GOV_API_KEY: z.string().optional().default(''),
  DATA_GOV_RESOURCE_ID: z.string().min(1).default('9ef84268-d588-465a-a308-a864a43d0070'),
  SESSION_SECRET: z.string().default('dev-only-mandisetu-session-secret-key-minimum-32'),
  FIREBASE_PROJECT_ID: z.string().optional().default(''),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(''),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(''),
  TWILIO_ACCOUNT_SID: z.string().optional().default(''),
  TWILIO_AUTH_TOKEN: z.string().optional().default(''),
  TWILIO_VERIFY_SID: z.string().optional().default(''),
  MSG91_AUTH_KEY: z.string().optional().default(''),
  MSG91_TEMPLATE_ID: z.string().optional().default(''),
  NEXT_PUBLIC_DEMO_OTP_ENABLED: z.string().optional().default('false'),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const runtimeEnv: Record<string, string | undefined> = process.env;
  const parsed = ServerEnvSchema.safeParse({
    NODE_ENV: runtimeEnv['NODE_ENV'],
    GEMINI_API_KEY: runtimeEnv['GEMINI_API_KEY'],
    GEMINI_MODEL: runtimeEnv['GEMINI_MODEL'] || 'gemini-2.5-flash',
    DATA_GOV_API_KEY: runtimeEnv['DATA_GOV_API_KEY'],
    DATA_GOV_RESOURCE_ID:
      runtimeEnv['DATA_GOV_RESOURCE_ID'] || '9ef84268-d588-465a-a308-a864a43d0070',
    SESSION_SECRET:
      runtimeEnv['SESSION_SECRET'] || 'dev-only-mandisetu-session-secret-key-minimum-32',
    FIREBASE_PROJECT_ID: runtimeEnv['FIREBASE_PROJECT_ID'],
    FIREBASE_CLIENT_EMAIL: runtimeEnv['FIREBASE_CLIENT_EMAIL'],
    FIREBASE_PRIVATE_KEY: runtimeEnv['FIREBASE_PRIVATE_KEY'],
    TWILIO_ACCOUNT_SID: runtimeEnv['TWILIO_ACCOUNT_SID'],
    TWILIO_AUTH_TOKEN: runtimeEnv['TWILIO_AUTH_TOKEN'],
    TWILIO_VERIFY_SID: runtimeEnv['TWILIO_VERIFY_SID'],
    MSG91_AUTH_KEY: runtimeEnv['MSG91_AUTH_KEY'],
    MSG91_TEMPLATE_ID: runtimeEnv['MSG91_TEMPLATE_ID'],
    NEXT_PUBLIC_DEMO_OTP_ENABLED: runtimeEnv['NEXT_PUBLIC_DEMO_OTP_ENABLED'] ?? 'false',
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}

export function isFirebaseAdminConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.FIREBASE_PROJECT_ID && env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY);
}
