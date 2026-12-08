import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProvider } from '@/components/providers/AppProvider';

export const metadata: Metadata = {
  title: 'MANDISETU — Bridging Farmers to Better Markets',
  description:
    'AI-powered agricultural market intelligence, net realization estimator, collective FPO selling, and verified buyer connectivity.',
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased selection:bg-harvest-400/30 selection:text-harvest-200">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
