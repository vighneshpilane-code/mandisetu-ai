import {
  DEMO_COMMODITIES,
  DEMO_STATES,
  SEED_BUYERS,
  SEED_ORDERS,
  SEED_POOLS,
  SEED_RAW_PRICES,
} from '@/lib/data/seed';
import { applyDataQualityFlags, deduplicatePrices } from '@/lib/data/quality';
import { isFirebaseAdminConfigured, getServerEnv } from '@/lib/env';

async function main() {
  getServerEnv();
  const normalizedPrices = applyDataQualityFlags(
    deduplicatePrices(
      SEED_RAW_PRICES.map((row, idx) => ({
        ...row,
        id: `seed-${idx}`,
        lastUpdated: new Date().toISOString(),
        qualityFlags: { isStale: false, isOutlier: false, ageDays: 0, notes: [] },
      })),
    ),
  );

  console.log('=== MANDISETU Seed Summary ===');
  console.log(`States (${DEMO_STATES.length}): ${DEMO_STATES.join(', ')}`);
  console.log(`Commodities (${DEMO_COMMODITIES.length}): ${DEMO_COMMODITIES.join(', ')}`);
  console.log(`Market Price Rows: ${normalizedPrices.length}`);
  console.log(`Collective FPO Pools: ${SEED_POOLS.length}`);
  console.log(`Verified Buyers: ${SEED_BUYERS.length}`);
  console.log(`Sample Orders: ${SEED_ORDERS.length}`);
  console.log(`Firebase Admin Configured: ${isFirebaseAdminConfigured()}`);

  if (isFirebaseAdminConfigured()) {
    console.log('Firebase Admin detected — ready to write seed collections to Firestore.');
  } else {
    console.log(
      'Running in local/demo mode — in-memory seed dataset is automatically loaded by the app.',
    );
  }
}

main().catch((err) => {
  console.error('Seed script failed:', err);
  process.exit(1);
});
