import type { CollectivePool, PoolMember } from '@/types';
import { SEED_POOLS } from '@/lib/data/seed';

export function computeBulkBonusPct(totalQuintals: number): number {
  if (totalQuintals >= 250) return 7.5;
  if (totalQuintals >= 150) return 5.5;
  if (totalQuintals >= 75) return 3.5;
  return 2.0;
}

export function recalculatePoolMetrics(pool: CollectivePool): CollectivePool {
  const currentQuintals = pool.members.reduce((sum, m) => sum + m.quantityQuintals, 0);
  const bonusPct = computeBulkBonusPct(Math.max(currentQuintals, pool.targetQuintals * 0.5));
  const estimatedPoolPrice = Math.round(pool.baseModalPrice * (1 + bonusPct / 100));

  const members: PoolMember[] = pool.members.map((member) => ({
    ...member,
    sharePercent:
      currentQuintals > 0
        ? Math.round((member.quantityQuintals / currentQuintals) * 10000) / 100
        : 0,
  }));

  const status =
    currentQuintals >= pool.targetQuintals && pool.status === 'open' ? 'locked' : pool.status;

  return {
    ...pool,
    currentQuintals,
    estimatedBulkBonusPct: bonusPct,
    estimatedPoolPrice,
    members,
    status,
  };
}

// Server-side in-memory store seeded with demo FPO pools
let poolsStore: CollectivePool[] = SEED_POOLS.map(recalculatePoolMetrics);

export function listPools(): CollectivePool[] {
  return poolsStore;
}

export function createPool(input: {
  title: string;
  fpoName: string;
  commodity: string;
  grade: string;
  state: string;
  district: string;
  targetQuintals: number;
  baseModalPrice: number;
  closingDate: string;
  creatorUid: string;
  creatorName: string;
  initialQuintals: number;
}): CollectivePool {
  const newPool: CollectivePool = recalculatePoolMetrics({
    id: `pool-${Date.now()}`,
    title: input.title,
    fpoName: input.fpoName,
    commodity: input.commodity,
    grade: input.grade,
    state: input.state,
    district: input.district,
    targetQuintals: input.targetQuintals,
    currentQuintals: input.initialQuintals,
    baseModalPrice: input.baseModalPrice,
    estimatedBulkBonusPct: 4.0,
    estimatedPoolPrice: Math.round(input.baseModalPrice * 1.04),
    closingDate: input.closingDate,
    status: 'open',
    members: [
      {
        uid: input.creatorUid,
        farmerName: input.creatorName,
        district: input.district,
        quantityQuintals: input.initialQuintals,
        sharePercent: 100,
        joinedAt: new Date().toISOString().slice(0, 10),
      },
    ],
  });

  poolsStore = [newPool, ...poolsStore];
  return newPool;
}

export function joinPool(
  poolId: string,
  member: Omit<PoolMember, 'sharePercent' | 'joinedAt'>,
): CollectivePool | null {
  const idx = poolsStore.findIndex((p) => p.id === poolId);
  if (idx === -1) return null;

  const target = poolsStore[idx]!;
  const existingIdx = target.members.findIndex((m) => m.uid === member.uid);
  const updatedMembers = [...target.members];

  if (existingIdx >= 0) {
    const existing = updatedMembers[existingIdx]!;
    updatedMembers[existingIdx] = {
      ...existing,
      quantityQuintals: existing.quantityQuintals + member.quantityQuintals,
    };
  } else {
    updatedMembers.push({
      ...member,
      sharePercent: 0,
      joinedAt: new Date().toISOString().slice(0, 10),
    });
  }

  const updated = recalculatePoolMetrics({
    ...target,
    members: updatedMembers,
  });
  poolsStore[idx] = updated;
  return updated;
}

export function resetPoolsStore(): void {
  poolsStore = SEED_POOLS.map(recalculatePoolMetrics);
}
