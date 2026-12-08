import { NextResponse } from 'next/server';
import { AppError, handleApiError } from '@/lib/errors';
import { getServerSession } from '@/lib/security/session';
import { getKnownUserStats } from '@/lib/auth/firebase-admin';
import { listPools } from '@/lib/domain/pools';
import { listInquiries, listOrders, listVerifiedBuyers } from '@/lib/domain/orders';
import { listMarketplaceInquiries, listMarketplaceListings } from '@/lib/domain/marketplace';
import { fetchMarketPrices } from '@/lib/data/agmarknet';
import { getServerEnv, isFirebaseAdminConfigured, isGoogleOAuthConfigured } from '@/lib/env';

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      throw new AppError('Authentication required for platform analytics.', 401, 'UNAUTHORIZED');
    }

    const userStats = getKnownUserStats();
    const pools = listPools();
    const orders = listOrders();
    const buyerInquiries = listInquiries();
    const listings = listMarketplaceListings({ includeFlagged: true });
    const listingInquiries = listMarketplaceInquiries();
    const buyers = listVerifiedBuyers();
    const marketData = await fetchMarketPrices({ includeStale: true });
    const env = getServerEnv();

    const staleCount = marketData.prices.filter((p) => p.qualityFlags.isStale).length;
    const outlierCount = marketData.prices.filter((p) => p.qualityFlags.isOutlier).length;
    const freshPct =
      marketData.prices.length > 0
        ? Math.round(((marketData.prices.length - staleCount) / marketData.prices.length) * 100)
        : 0;

    return NextResponse.json({
      viewerRole: session.user.role,
      generatedAt: new Date().toISOString(),
      users: userStats,
      marketplace: {
        totalListings: listings.length,
        activeListings: listings.filter((l) => l.status === 'active').length,
        flaggedListings: listings.filter((l) => l.status === 'flagged').length,
        totalListingInquiries: listingInquiries.length,
        registeredVerifiedBuyers: buyers.length,
        directBuyerInquiries: buyerInquiries.length,
      },
      fpoAndOrders: {
        totalPools: pools.length,
        openPools: pools.filter((p) => p.status === 'open').length,
        totalPooledQuintals: pools.reduce((acc, p) => acc + p.currentQuintals, 0),
        totalOrders: orders.length,
        completedOrders: orders.filter((o) => o.currentStage === 'Payment').length,
        inTransitOrActiveOrders: orders.filter((o) => o.currentStage !== 'Payment').length,
        totalOrderValueInr: orders.reduce((acc, o) => acc + o.totalValue, 0),
      },
      marketDataHealth: {
        totalQuotes: marketData.prices.length,
        freshCount: marketData.prices.length - staleCount,
        staleCount,
        outlierCount,
        freshnessPercent: freshPct,
        isDemoData: marketData.isDemoData,
        sourceLabel: marketData.sourceLabel,
      },
      systemHealth: {
        status: 'ok',
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
        agmarknetConfigured: Boolean(env.DATA_GOV_API_KEY),
        googleOAuthConfigured: isGoogleOAuthConfigured(),
        firebaseAdminConfigured: isFirebaseAdminConfigured(),
      },
      listingsForModeration: listings,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
