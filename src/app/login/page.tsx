import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { GoogleLoginCard } from '@/components/auth/GoogleLoginCard';
import { isGoogleOAuthConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in to MANDISETU with Google OAuth or Demo Farmer access to explore live mandi prices, Net Realization Estimator, Gemini AI advisor, FPO pools, Year Finance, and Dairy Mode.',
};

export default function LoginPage() {
  const googleOAuthEnabled = isGoogleOAuthConfigured();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-agri-950 via-agri-900 to-[#071a0f] px-4 py-12 text-white">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-harvest-500/15 blur-3xl" />

      <div className="mb-6 w-full max-w-lg">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-agri-200 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to MANDISETU Home
        </Link>
      </div>

      <Suspense
        fallback={<div className="h-96 w-full max-w-lg animate-pulse rounded-3xl bg-agri-900/60" />}
      >
        <GoogleLoginCard googleOAuthEnabled={googleOAuthEnabled} />
      </Suspense>
    </div>
  );
}
