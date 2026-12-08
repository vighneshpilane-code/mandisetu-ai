import { describe, expect, it } from 'vitest';
import { computeBulkBonusPct, createPool, joinPool, resetPoolsStore } from '@/lib/domain/pools';
import {
  advanceOrderStage,
  createBuyerInquiry,
  getNextOrderStage,
  listInquiries,
  listOrders,
  listVerifiedBuyers,
  resetOrdersStore,
} from '@/lib/domain/orders';

describe('Pools & Orders Domain Logic', () => {
  it('calculates bulk bonus and recalculates member share percentages on join', () => {
    resetPoolsStore();
    expect(computeBulkBonusPct(300)).toBe(7.5);
    expect(computeBulkBonusPct(180)).toBe(5.5);
    expect(computeBulkBonusPct(80)).toBe(3.5);
    expect(computeBulkBonusPct(40)).toBe(2.0);

    const created = createPool({
      title: 'Test Soybean Pool',
      fpoName: 'Test FPO',
      commodity: 'Soybean',
      grade: 'FAQ',
      state: 'Maharashtra',
      district: 'Latur',
      targetQuintals: 100,
      baseModalPrice: 4680,
      closingDate: '2026-12-15',
      creatorUid: 'u1',
      creatorName: 'Farmer A',
      initialQuintals: 60,
    });

    const joined = joinPool(created.id, {
      uid: 'u2',
      farmerName: 'Farmer B',
      district: 'Latur',
      quantityQuintals: 40,
    })!;

    expect(joined.currentQuintals).toBe(100);
    expect(joined.status).toBe('locked');
    expect(joined.members[0]?.sharePercent).toBe(60);
    expect(joined.members[1]?.sharePercent).toBe(40);

    // Joining again increments same member quantity
    const rejoined = joinPool(created.id, {
      uid: 'u2',
      farmerName: 'Farmer B',
      district: 'Latur',
      quantityQuintals: 20,
    })!;
    expect(rejoined.currentQuintals).toBe(120);
    expect(
      joinPool('non-existent', { uid: 'u3', farmerName: 'X', district: 'Y', quantityQuintals: 10 }),
    ).toBeNull();
  });

  it('creates buyer inquiry with linked order and advances through 7 stages', () => {
    resetOrdersStore();
    expect(listVerifiedBuyers().length).toBeGreaterThanOrEqual(5);
    expect(listInquiries().length).toBeGreaterThanOrEqual(1);
    expect(listOrders().length).toBeGreaterThanOrEqual(2);
    expect(getNextOrderStage('Listed')).toBe('Inquiry');
    expect(getNextOrderStage('Payment')).toBeNull();
    expect(
      createBuyerInquiry({
        buyerId: 'missing-buyer',
        senderUid: 'u1',
        senderName: 'Ramesh',
        commodity: 'Soybean',
        quantityQuintals: 10,
        expectedPricePerQuintal: 4500,
        notes: '',
      }),
    ).toBeNull();

    const created = createBuyerInquiry({
      buyerId: 'buyer-itc-choupal',
      senderUid: 'u1',
      senderName: 'Ramesh Patidar',
      commodity: 'Soybean',
      quantityQuintals: 50,
      expectedPricePerQuintal: 4950,
      notes: 'Clean lot',
    })!;

    expect(created.order.currentStage).toBe('Offer');
    const accepted = advanceOrderStage(created.order.id, 'Ramesh Patidar')!;
    expect(accepted.currentStage).toBe('Accepted');
    expect(advanceOrderStage('non-existent', 'X')).toBeNull();
  });
});
