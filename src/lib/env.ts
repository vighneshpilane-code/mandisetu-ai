import { z } from 'zod';

const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().min(1).default('gemini-2.5-flash'),
  DATA_GOV_API_KEY: z.string().optional().default(''),
  DATA_GOV_RESOURCE_ID: z.string().min(1).default('9ef84268-d588-465a-a308-a864a43d0070'),
  SESSION_SECRET: z.string().default('dev-only-mandisetu-session-secret-key-minimum-32'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_REDIRECT_URI: z.string().optional().default(''),
  FIREBASE_PROJECT_ID: z.string().optional().default(''),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(''),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(''),
  ENABLE_TEST_GOOGLE_AUTH: z.string().optional().default('false'),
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
    GOOGLE_CLIENT_ID: runtimeEnv['GOOGLE_CLIENT_ID'],
    GOOGLE_CLIENT_SECRET: runtimeEnv['GOOGLE_CLIENT_SECRET'],
    GOOGLE_REDIRECT_URI: runtimeEnv['GOOGLE_REDIRECT_URI'],
    FIREBASE_PROJECT_ID: runtimeEnv['FIREBASE_PROJECT_ID'],
    FIREBASE_CLIENT_EMAIL: runtimeEnv['FIREBASE_CLIENT_EMAIL'],
    FIREBASE_PRIVATE_KEY: runtimeEnv['FIREBASE_PRIVATE_KEY'],
    ENABLE_TEST_GOOGLE_AUTH: runtimeEnv['ENABLE_TEST_GOOGLE_AUTH'] ?? 'false',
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

export function isGoogleOAuthConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
