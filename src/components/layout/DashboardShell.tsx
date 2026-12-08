'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bot,
  Calculator,
  CalendarRange,
  CloudSun,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Milk,
  Moon,
  PackageCheck,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';
import { LanguageVoiceBar } from '@/components/shared/LanguageVoiceBar';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t, user, setUser, uiMode, setUiMode, dairyMode, setDairyMode, theme, toggleTheme } =
    useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '/dashboard', label: t.nav.overview, icon: LayoutDashboard },
    { href: '/dashboard/prices', label: t.nav.prices, icon: BarChart3 },
    { href: '/dashboard/marketplace', label: 'Crop Marketplace', icon: ShoppingBag },
    { href: '/dashboard/crop-guide', label: 'Crop Guide & QR', icon: QrCode },
    { href: '/dashboard/finance', label: t.nav.finance, icon: CalendarRange },
    { href: '/dashboard/dairy', label: t.nav.dairy, icon: Milk },
    { href: '/dashboard/calculator', label: t.nav.calculator, icon: Calculator },
    { href: '/dashboard/advisor', label: t.nav.advisor, icon: Bot },
    { href: '/dashboard/advisory', label: 'Weather & Schemes', icon: CloudSun },
    { href: '/dashboard/pools', label: t.nav.pools, icon: Users },
    { href: '/dashboard/buyers', label: t.nav.buyers, icon: Handshake },
    { href: '/dashboard/orders', label: t.nav.orders, icon: PackageCheck },
    { href: '/dashboard/admin', label: 'Admin Analytics', icon: ShieldCheck },
    { href: '/dashboard/profile', label: 'Profile & Settings', icon: UserCog },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <header className="print:hidden sticky top-0 z-40 border-b border-agri-500/20 bg-[var(--bg-primary)]/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="touch-target rounded-xl border border-agri-500/25 p-2.5 lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-agri-600 to-harvest-500 text-white shadow">
                <Sprout className="h-5 w-5" />
              </span>
              <div>
                <span className="font-display text-lg font-extrabold tracking-tight">
                  MANDISETU
                </span>
                <p className="hidden text-[11px] opacity-75 sm:block">{t.tagline}</p>
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDairyMode(!dairyMode)}
              data-testid="toggle-dairy-mode"
              aria-pressed={dairyMode}
              className={`touch-target inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                dairyMode
                  ? 'border-sky-500 bg-sky-600 text-white shadow'
                  : 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
              }`}
            >
              <Milk className="h-3.5 w-3.5" aria-hidden="true" />
              {dairyMode ? t.dairyMode.active : t.dairyMode.inactive}
            </button>

            <button
              type="button"
              onClick={() => setUiMode(uiMode === 'simple' ? 'advanced' : 'simple')}
              data-testid="toggle-ui-mode"
              className={`touch-target rounded-xl border px-3 py-2 text-xs font-bold transition ${
                uiMode === 'simple'
                  ? 'border-harvest-500 bg-harvest-500 text-agri-950 shadow'
                  : 'border-agri-500/30 bg-agri-500/10'
              }`}
            >
              {uiMode === 'simple' ? t.simpleMode.switchToAdvanced : t.simpleMode.switchToSimple}
            </button>

            <LanguageVoiceBar />

            <button
              type="button"
              onClick={toggleTheme}
              className="touch-target rounded-xl border border-agri-500/25 bg-agri-500/10 p-2.5"
              aria-label="Toggle dark or light theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-harvest-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t.nav.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside
          className={`${
            mobileOpen ? 'block' : 'hidden'
          } print:hidden fixed inset-x-4 top-20 z-30 rounded-2xl border border-agri-500/25 bg-[var(--bg-primary)] p-4 shadow-2xl lg:static lg:block lg:w-64 lg:shrink-0 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
        >
          {user && (
            <div className="glass-card mb-4 rounded-2xl p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-harvest-500">
                {user.role.toUpperCase()} ACCOUNT
              </p>
              <p className="mt-0.5 font-display text-base font-bold">{user.name}</p>
              <p className="text-xs opacity-75">
                {user.district}, {user.state}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {user.primaryCrops.map((crop) => (
                  <span
                    key={crop}
                    className="rounded-md bg-agri-500/15 px-2 py-0.5 text-[11px] font-medium text-agri-700 dark:text-agri-300"
                  >
                    {crop}
                  </span>
                ))}
              </div>
            </div>
          )}

          <nav aria-label="Dashboard navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`touch-target flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-agri-600 to-agri-700 text-white shadow-md'
                      : 'hover:bg-agri-500/10'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          {dairyMode && pathname !== '/dashboard/dairy' && (
            <div
              data-testid="dairy-mode-banner"
              className="print:hidden flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-500/35 bg-sky-500/10 px-4 py-2.5 text-xs"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-sky-700 dark:text-sky-300">
                <Milk className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t.dairyMode.banner}
              </span>
              <Link
                href="/dashboard/dairy"
                className="font-extrabold text-sky-700 underline dark:text-sky-300"
              >
                Open Dairy Mode &rarr;
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
