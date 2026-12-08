import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/components/providers/AppProvider';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://mandisetu-ai.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'MANDISETU — Bridging Farmers to Better Markets',
    template: '%s | MANDISETU',
  },
  description:
    'AI-powered Indian agricultural market intelligence, Agmarknet price comparison across 24 crops & 10 states, net realization profit calculator, collective FPO pools, crop marketplace, annual farmer finance, and dairy mode.',
  keywords: [
    'MANDISETU',
    'Agmarknet mandi prices',
    'Indian farmer marketplace',
    'FPO collective selling',
    'net realization calculator',
    'crop guide QR',
    'farmer finance',
    'dairy farming India',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'MANDISETU',
    title: 'MANDISETU — Transparent Markets & Collective Selling for Farmers',
    description:
      'Verified mandi quotes, Gemini selling advisor (EN/HI/MR), Net Realization Estimator, FPO Collective Pools, Crop Marketplace, Year Finance & Dairy Mode.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MANDISETU — Bridging Farmers to Better Markets',
    description:
      'Transparent mandi prices, AI selling intelligence, FPO collective pools & rural accessibility across India.',
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.svg',
    apple: '/icons/icon-192.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#195530',
  width: 'device-width',
  initialScale: 1,
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'MANDISETU',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  description:
    'AI-powered agricultural market intelligence, net realization profit estimator, collective FPO selling, and verified buyer connectivity for Indian farmers.',
  inLanguage: ['en', 'hi', 'mr'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased selection:bg-harvest-400/30 selection:text-harvest-200">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
