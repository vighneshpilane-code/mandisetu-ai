import { z } from 'zod';

export const SupportedLanguageSchema = z.enum(['en', 'hi', 'mr']);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const PublicUserRoleSchema = z.enum(['farmer', 'fpo', 'buyer']);
export type PublicUserRole = z.infer<typeof PublicUserRoleSchema>;

export const UserRoleSchema = z.enum(['farmer', 'fpo', 'buyer', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserProfileSchema = z.object({
  uid: z.string().min(1),
  email: z.string().email(),
  avatarUrl: z.string().url().optional(),
  name: z.string().min(2).max(80),
  role: UserRoleSchema,
  language: SupportedLanguageSchema.default('en'),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(60),
  primaryCrops: z.array(z.string().min(1)).min(1).max(10),
  createdAt: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const MarketPriceSchema = z.object({
  id: z.string(),
  market: z.string().min(1),
  state: z.string().min(1),
  district: z.string().min(1),
  commodity: z.string().min(1),
  variety: z.string().min(1),
  grade: z.string().min(1),
  unit: z.literal('Quintal'),
  minPrice: z.number().nonnegative(),
  maxPrice: z.number().nonnegative(),
  modalPrice: z.number().nonnegative(),
  arrivalDate: z.string(), // ISO YYYY-MM-DD
  source: z.string().min(1),
  lastUpdated: z.string(),
  distanceKm: z.number().nonnegative().optional(),
  qualityFlags: z.object({
    isStale: z.boolean(),
    isOutlier: z.boolean(),
    ageDays: z.number().int().nonnegative(),
    notes: z.array(z.string()),
  }),
});
export type MarketPrice = z.infer<typeof MarketPriceSchema>;

export const NetRealizationInputSchema = z.object({
  marketId: z.string(),
  marketName: z.string().min(1),
  commodity: z.string().min(1),
  pricePerQuintal: z.number().nonnegative(),
  quantityQuintals: z.number().positive(),
  transportCost: z.number().nonnegative(),
  loadingUnloadingCost: z.number().nonnegative(),
  commissionCost: z.number().nonnegative(),
  mandiFeeCost: z.number().nonnegative(),
  otherCosts: z.number().nonnegative(),
});
export type NetRealizationInput = z.infer<typeof NetRealizationInputSchema>;

export interface NetRealizationResult {
  marketId: string;
  marketName: string;
  commodity: string;
  grossRevenue: number;
  totalCosts: number;
  netRealization: number;
  netPerQuintal: number;
  breakdown: {
    grossRevenue: number;
    transportCost: number;
    loadingUnloadingCost: number;
    commissionCost: number;
    mandiFeeCost: number;
    otherCosts: number;
  };
}

export const AIRecommendationSchema = z.object({
  recommendation: z.string().min(10),
  bestMarket: z.string().min(1),
  timingAdvice: z.string().min(5),
  reasoning: z.array(z.string().min(5)).min(1).max(6),
  assumptions: z.array(z.string().min(3)).min(1).max(5),
  risks: z.array(z.string().min(3)).min(1).max(5),
  confidence: z.enum(['Low', 'Medium', 'High']),
  dataPointsUsed: z
    .array(
      z.object({
        market: z.string(),
        commodity: z.string(),
        modalPrice: z.number(),
        arrivalDate: z.string(),
        source: z.string(),
      }),
    )
    .min(1),
  disclaimer: z.literal('Estimate only. Not guaranteed.'),
  modelUsed: z.string(),
  promptVersion: z.string(),
  isFallback: z.boolean().default(false),
});
export type AIRecommendation = z.infer<typeof AIRecommendationSchema>;

export const PoolMemberSchema = z.object({
  uid: z.string(),
  farmerName: z.string().min(1),
  district: z.string().min(1),
  quantityQuintals: z.number().positive(),
  sharePercent: z.number().min(0).max(100),
  joinedAt: z.string(),
});
export type PoolMember = z.infer<typeof PoolMemberSchema>;

export const CollectivePoolSchema = z.object({
  id: z.string(),
  title: z.string().min(3),
  fpoName: z.string().min(2),
  commodity: z.string().min(1),
  grade: z.string().min(1),
  state: z.string().min(1),
  district: z.string().min(1),
  targetQuintals: z.number().positive(),
  currentQuintals: z.number().nonnegative(),
  baseModalPrice: z.number().positive(),
  estimatedBulkBonusPct: z.number().min(0).max(30),
  estimatedPoolPrice: z.number().positive(),
  closingDate: z.string(),
  status: z.enum(['open', 'locked', 'matched', 'completed']),
  members: z.array(PoolMemberSchema),
});
export type CollectivePool = z.infer<typeof CollectivePoolSchema>;

export const VerifiedBuyerSchema = z.object({
  id: z.string(),
  businessName: z.string().min(2),
  buyerType: z.enum(['Processor', 'Exporter', 'FPO Aggregator', 'Retail Chain', 'Wholesaler']),
  verified: z.boolean(),
  verificationCriteria: z.array(z.string()),
  state: z.string(),
  district: z.string(),
  commodities: z.array(z.string()),
  minLotQuintals: z.number().positive(),
  indicativePriceRange: z.object({
    min: z.number().positive(),
    max: z.number().positive(),
  }),
  paymentTerms: z.string(),
  rating: z.number().min(1).max(5),
  completedTrades: z.number().int().nonnegative(),
});
export type VerifiedBuyer = z.infer<typeof VerifiedBuyerSchema>;

export const ORDER_STAGES = [
  'Listed',
  'Inquiry',
  'Offer',
  'Accepted',
  'Pickup',
  'Delivered',
  'Payment',
] as const;

export type OrderStage = (typeof ORDER_STAGES)[number];

export const OrderHistoryEntrySchema = z.object({
  stage: z.enum(ORDER_STAGES),
  timestamp: z.string(),
  actor: z.string(),
  note: z.string(),
});
export type OrderHistoryEntry = z.infer<typeof OrderHistoryEntrySchema>;

export const OrderTransactionSchema = z.object({
  id: z.string(),
  commodity: z.string(),
  grade: z.string(),
  quantityQuintals: z.number().positive(),
  agreedPricePerQuintal: z.number().positive(),
  totalValue: z.number().positive(),
  sellerName: z.string(),
  buyerId: z.string(),
  buyerName: z.string(),
  poolId: z.string().optional(),
  currentStage: z.enum(ORDER_STAGES),
  createdAt: z.string(),
  updatedAt: z.string(),
  history: z.array(OrderHistoryEntrySchema),
});
export type OrderTransaction = z.infer<typeof OrderTransactionSchema>;

export const CropListingStatusSchema = z.enum(['active', 'flagged', 'sold']);
export type CropListingStatus = z.infer<typeof CropListingStatusSchema>;

export const CropListingSchema = z.object({
  id: z.string(),
  sellerUid: z.string(),
  sellerName: z.string().min(2).max(80),
  commodity: z.string().min(1).max(60),
  variety: z.string().min(1).max(60),
  grade: z.string().min(1).max(30),
  quantityQuintals: z.number().positive().max(25000),
  expectedPricePerQuintal: z.number().positive().max(200000),
  state: z.string().min(2).max(60),
  district: z.string().min(2).max(60),
  harvestReadyDate: z.string(),
  photoUrl: z.string().max(400000).optional(),
  notes: z.string().max(400),
  status: CropListingStatusSchema.default('active'),
  inquiryCount: z.number().int().nonnegative().default(0),
  createdAt: z.string(),
});
export type CropListing = z.infer<typeof CropListingSchema>;

export interface MarketplaceInquiry {
  id: string;
  listingId: string;
  commodity: string;
  sellerName: string;
  buyerUid: string;
  buyerName: string;
  quantityQuintals: number;
  offeredPricePerQuintal: number;
  message: string;
  status: 'Pending' | 'Accepted' | 'Declined';
  createdAt: string;
}

export interface WeatherDayPoint {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  rainMm: number;
  windKmh: number;
}

export interface AgriWeatherResponse {
  district: string;
  latitude: number;
  longitude: number;
  source: string;
  fetchedAt: string;
  isLive: boolean;
  fallbackReason?: string;
  current: {
    tempC: number;
    windKmh: number;
    rainMm: number;
    advisory: string;
  } | null;
  daily: WeatherDayPoint[];
}
