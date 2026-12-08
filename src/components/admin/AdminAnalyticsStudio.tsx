'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import { CardSkeleton } from '@/components/shared/Skeletons';
import type { CropListing, CropListingStatus } from '@/types';

interface AdminMetricsPayload {
  viewerRole: string;
  generatedAt: string;
  users: {
    totalRegisteredUsers: number;
    farmers: number;
    buyers: number;
    fpos: number;
    admins: number;
  };
  marketplace: {
    totalListings: number;
    activeListings: number;
    flaggedListings: number;
    totalListingInquiries: number;
    registeredVerifiedBuyers: number;
    directBuyerInquiries: number;
  };
  fpoAndOrders: {
    totalPools: number;
    openPools: number;
    totalPooledQuintals: number;
    totalOrders: number;
    completedOrders: number;
    inTransitOrActiveOrders: number;
    totalOrderValueInr: number;
  };
  marketDataHealth: {
    totalQuotes: number;
    freshCount: number;
    staleCount: number;
    outlierCount: number;
    freshnessPercent: number;
    isDemoData: boolean;
    sourceLabel: string;
  };
  systemHealth: {
    status: string;
    geminiConfigured: boolean;
    agmarknetConfigured: boolean;
    googleOAuthConfigured: boolean;
    firebaseAdminConfigured: boolean;
  };
  listingsForModeration: CropListing[];
}

export function AdminAnalyticsStudio() {
  const { user } = useApp();
  const [metrics, setMetrics] = useState<AdminMetricsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/metrics', { cache: 'no-store' });
      if (!res.ok) throw new Error('Unable to load platform analytics.');
      const data = (await res.json()) as AdminMetricsPayload;
      setMetrics(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error loading analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMetrics();
  }, []);

  const handleModerate = async (id: string, status: CropListingStatus) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/listings/${id}/moderate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        listing?: CropListing;
        error?: { message?: string };
      };
      if (!res.ok) {
        throw new Error(body.error?.message || 'Moderation failed.');
      }
      setNotice(`Listing ${id} updated to "${status}".`);
      void loadMetrics();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Moderation failed.');
    }
  };

  if (loading && !metrics) {
    return (
      <div className="space-y-4">
        <CardSkeleton rows={4} />
        <CardSkeleton rows={4} />
      </div>
    );
  }

  const canModerate = user?.role === 'admin' || user?.role === 'fpo';

  return (
    <div className="space-y-6" data-testid="admin-analytics-studio">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full bg-agri-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-agri-700 dark:text-agri-300">
            Live Store Telemetry • Zero Hardcoded Counts
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
            Admin &amp; FPO Platform Analytics
          </h1>
          <p className="text-xs opacity-75">
            Computed directly from active user sessions, FPO pools, marketplace listings, orders,
            and Agmarknet cache health.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadMetrics()}
          className="touch-target inline-flex items-center gap-2 rounded-2xl border border-agri-500/35 bg-agri-500/10 px-4 py-2.5 text-xs font-bold"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh Telemetry
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-agri-500/40 bg-agri-500/15 px-4 py-3 text-xs font-semibold text-agri-700 dark:text-agri-300"
        >
          {notice}
        </div>
      )}

      {metrics && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card rounded-3xl p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                <Users className="h-4 w-4 text-agri-500" aria-hidden="true" />
                Active Session Users
              </p>
              <p
                className="mt-2 font-display text-3xl font-extrabold"
                data-testid="admin-users-count"
              >
                {metrics.users.totalRegisteredUsers}
              </p>
              <p className="mt-1 text-xs opacity-75">
                Farmers: {metrics.users.farmers} • Buyers: {metrics.users.buyers} • FPO:{' '}
                {metrics.users.fpos}
              </p>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                <Activity className="h-4 w-4 text-harvest-500" aria-hidden="true" />
                Marketplace &amp; Pools
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold">
                {metrics.marketplace.activeListings} / {metrics.fpoAndOrders.totalPools}
              </p>
              <p className="mt-1 text-xs opacity-75">
                Listings active • {metrics.fpoAndOrders.totalPooledQuintals} Q pooled across FPOs
              </p>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Orders &amp; Gross Volume
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold">
                {metrics.fpoAndOrders.completedOrders}/{metrics.fpoAndOrders.totalOrders}
              </p>
              <p className="mt-1 text-xs opacity-75">
                Paid • ₹{metrics.fpoAndOrders.totalOrderValueInr.toLocaleString('en-IN')} tracked
              </p>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-75">
                <Database className="h-4 w-4 text-sky-500" aria-hidden="true" />
                Mandi Data Freshness
              </p>
              <p className="mt-2 font-display text-3xl font-extrabold">
                {metrics.marketDataHealth.freshnessPercent}%
              </p>
              <p className="mt-1 text-xs opacity-75">
                {metrics.marketDataHealth.freshCount} fresh • {metrics.marketDataHealth.staleCount}{' '}
                stale • {metrics.marketDataHealth.outlierCount} outliers
              </p>
            </div>
          </div>

          {/* API & Integration Health Matrix */}
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
              <ShieldCheck className="h-5 w-5 text-agri-500" aria-hidden="true" />
              Backend Integrations &amp; Server Security Status
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              {[
                [
                  'Gemini AI Key',
                  metrics.systemHealth.geminiConfigured,
                  'Deterministic Fallback Active',
                ],
                [
                  'Agmarknet API Key',
                  metrics.systemHealth.agmarknetConfigured,
                  'Sample Demo Mode Active',
                ],
                [
                  'Google OAuth 2.0',
                  metrics.systemHealth.googleOAuthConfigured,
                  'Direct Gmail Sign-In Ready',
                ],
                [
                  'Firebase Admin DB',
                  metrics.systemHealth.firebaseAdminConfigured,
                  'In-Memory Store Active',
                ],
              ].map(([name, configured, fallbackLabel]) => (
                <div key={String(name)} className="rounded-2xl bg-agri-500/10 p-3.5">
                  <p className="font-bold">{String(name)}</p>
                  <p className="mt-1 font-semibold text-harvest-600 dark:text-harvest-300">
                    {configured ? 'Live Configured' : String(fallbackLabel)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Marketplace Moderation Table */}
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">
                Crop Listing Moderation Queue ({metrics.listingsForModeration.length})
              </h2>
              {!canModerate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                  Read-only for {user?.role} (switch to FPO in Profile to moderate)
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-xs">
                <thead>
                  <tr className="border-b border-agri-500/20 opacity-75">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Commodity</th>
                    <th className="py-2 pr-3">Seller</th>
                    <th className="py-2 pr-3">Price/Q</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-agri-500/10">
                  {metrics.listingsForModeration.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-3 font-mono font-bold">{l.id}</td>
                      <td className="py-2.5 pr-3">
                        {l.commodity} ({l.quantityQuintals} Q)
                      </td>
                      <td className="py-2.5 pr-3">
                        {l.sellerName} • {l.district}
                      </td>
                      <td className="py-2.5 pr-3 font-bold">
                        ₹{l.expectedPricePerQuintal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            l.status === 'flagged'
                              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                              : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right space-x-2">
                        <button
                          type="button"
                          disabled={!canModerate || l.status === 'active'}
                          onClick={() => void handleModerate(l.id, 'active')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={!canModerate || l.status === 'flagged'}
                          onClick={() => void handleModerate(l.id, 'flagged')}
                          data-testid={`flag-listing-${l.id}`}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                        >
                          Flag
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
