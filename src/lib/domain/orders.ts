import { ORDER_STAGES, type OrderStage, type OrderTransaction, type VerifiedBuyer } from '@/types';
import { SEED_BUYERS, SEED_ORDERS } from '@/lib/data/seed';

let ordersStore: OrderTransaction[] = [...SEED_ORDERS];

export interface BuyerInquiry {
  id: string;
  buyerId: string;
  buyerName: string;
  senderUid: string;
  senderName: string;
  commodity: string;
  quantityQuintals: number;
  expectedPricePerQuintal: number;
  notes: string;
  status: 'Inquiry Sent' | 'Offer Received' | 'Accepted';
  buyerResponse: string;
  respondedOfferPrice?: number;
  createdAt: string;
}

let inquiriesStore: BuyerInquiry[] = [
  {
    id: 'INQ-901',
    buyerId: 'buyer-itc-choupal',
    buyerName: 'ITC e-Choupal Agri Hub',
    senderUid: 'demo-seed',
    senderName: 'Malwa Kisan Samiti FPO',
    commodity: 'Soybean',
    quantityQuintals: 75,
    expectedPricePerQuintal: 4980,
    notes: 'FAQ Yellow Soybean, <11% moisture, ready for pickup in Indore.',
    status: 'Offer Received',
    buyerResponse:
      'Verified Buyer Offer: ₹4,950/Quintal with free digital weighment at Indore Hub.',
    respondedOfferPrice: 4950,
    createdAt: new Date().toISOString(),
  },
];

export function listVerifiedBuyers(): VerifiedBuyer[] {
  return SEED_BUYERS;
}

export function listInquiries(): BuyerInquiry[] {
  return inquiriesStore;
}

export function createBuyerInquiry(input: {
  buyerId: string;
  senderUid: string;
  senderName: string;
  commodity: string;
  quantityQuintals: number;
  expectedPricePerQuintal: number;
  notes: string;
}): { inquiry: BuyerInquiry; order: OrderTransaction } | null {
  const buyer = SEED_BUYERS.find((b) => b.id === input.buyerId);
  if (!buyer) return null;

  const now = new Date().toISOString();
  const offerPrice = Math.round(
    Math.min(
      buyer.indicativePriceRange.max,
      Math.max(buyer.indicativePriceRange.min, input.expectedPricePerQuintal * 0.99),
    ),
  );

  const inquiry: BuyerInquiry = {
    id: `INQ-${Date.now().toString().slice(-4)}`,
    buyerId: buyer.id,
    buyerName: buyer.businessName,
    senderUid: input.senderUid,
    senderName: input.senderName,
    commodity: input.commodity,
    quantityQuintals: input.quantityQuintals,
    expectedPricePerQuintal: input.expectedPricePerQuintal,
    notes: input.notes,
    status: 'Offer Received',
    buyerResponse: `${buyer.businessName} verified your lot & responded with an indicative offer of ₹${offerPrice.toLocaleString('en-IN')}/Quintal (${buyer.paymentTerms}).`,
    respondedOfferPrice: offerPrice,
    createdAt: now,
  };

  inquiriesStore = [inquiry, ...inquiriesStore];

  const order: OrderTransaction = {
    id: `ORD-MS-${Date.now().toString().slice(-4)}`,
    commodity: input.commodity,
    grade: 'FAQ',
    quantityQuintals: input.quantityQuintals,
    agreedPricePerQuintal: offerPrice,
    totalValue: Math.round(offerPrice * input.quantityQuintals),
    sellerName: input.senderName,
    buyerId: buyer.id,
    buyerName: buyer.businessName,
    currentStage: 'Offer',
    createdAt: now,
    updatedAt: now,
    history: [
      {
        stage: 'Listed',
        timestamp: now,
        actor: input.senderName,
        note: `Lot of ${input.quantityQuintals} Quintals ${input.commodity} listed.`,
      },
      {
        stage: 'Inquiry',
        timestamp: now,
        actor: input.senderName,
        note: `Sent inquiry to ${buyer.businessName} (Target ₹${input.expectedPricePerQuintal}/Q).`,
      },
      {
        stage: 'Offer',
        timestamp: now,
        actor: buyer.businessName,
        note: `Buyer responded with ₹${offerPrice}/Quintal offer.`,
      },
    ],
  };

  ordersStore = [order, ...ordersStore];
  return { inquiry, order };
}

export function listOrders(): OrderTransaction[] {
  return ordersStore;
}

export function getNextOrderStage(current: OrderStage): OrderStage | null {
  const idx = ORDER_STAGES.indexOf(current);
  if (idx === -1 || idx >= ORDER_STAGES.length - 1) return null;
  return ORDER_STAGES[idx + 1] ?? null;
}

export function advanceOrderStage(
  orderId: string,
  actor: string,
  note?: string,
): OrderTransaction | null {
  const idx = ordersStore.findIndex((o) => o.id === orderId);
  if (idx === -1) return null;

  const order = ordersStore[idx]!;
  const nextStage = getNextOrderStage(order.currentStage);
  if (!nextStage) return order;

  const now = new Date().toISOString();
  const defaultNotes: Record<OrderStage, string> = {
    Listed: 'Lot listed on MANDISETU.',
    Inquiry: 'Buyer inquiry received.',
    Offer: 'Price offer shared by verified buyer.',
    Accepted: 'Offer accepted by seller; digital contract locked.',
    Pickup: 'Transport vehicle arrived and lot weighed.',
    Delivered: 'Delivered to buyer hub and quality check cleared.',
    Payment: 'Escrow settlement credited to farmer bank account.',
  };

  const updated: OrderTransaction = {
    ...order,
    currentStage: nextStage,
    updatedAt: now,
    history: [
      ...order.history,
      {
        stage: nextStage,
        timestamp: now,
        actor,
        note: note || defaultNotes[nextStage],
      },
    ],
  };

  ordersStore[idx] = updated;
  return updated;
}

export function resetOrdersStore(): void {
  ordersStore = [...SEED_ORDERS];
}
