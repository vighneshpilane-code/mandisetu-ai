# MANDISETU Database & Persistence Architecture

MANDISETU preserves zero-config judge evaluation while supporting production Google Cloud Firestore persistence:

## 1. Persistence Layers

| Entity / Domain                                                                  | Production Store (When Firebase Admin Env Is Set)                         | Fallback / Local Mode                                                                                 | Validation & Constraints                                                                                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `UserProfile` (`users/{uid}`)                                                    | Cloud Firestore (`upsertFirestoreUserProfile`, `getFirestoreUserProfile`) | Server in-memory `localProfileStore` + signed `httpOnly` HMAC cookie                                  | `UserProfileSchema` (Zod); `PublicUserRoleSchema` blocks client self-escalation to `admin`; `firestore.rules` enforces `uid == request.auth.uid` |
| `CollectivePool` (`pools/{poolId}`)                                              | `firestore.rules` ready (`farmer`/`fpo` access)                           | Server domain store (`src/lib/domain/pools.ts`) seeded via `SEED_POOLS`                               | `CreatePoolSchema`, `JoinPoolSchema`, auto-recalculates `sharePercent` summing to 100%                                                           |
| `CropListing` & `MarketplaceInquiry`                                             | Extensible Firestore `listings`/`inquiries` pattern                       | Server domain store (`src/lib/domain/marketplace.ts`)                                                 | `CropListingSchema`, photo size/scheme check (`https://` or base64 image only), ownership check on `DELETE`, RBAC on moderation                  |
| `OrderTransaction` & `BuyerInquiry`                                              | `firestore.rules` ready (`inquiries`/`orders`)                            | Server domain store (`src/lib/domain/orders.ts`) seeded via `SEED_ORDERS`                             | Strict 7-stage state machine (`ORDER_STAGES`), timestamped `OrderHistoryEntry` audit trail                                                       |
| `MarketPrice` & `AgriWeatherResponse`                                            | Live `api.data.gov.in` (Agmarknet) + `api.open-meteo.com`                 | 5–15 min TTL server cache (`src/lib/data/cache.ts`) + labeled `SEED_RAW_PRICES` (24 crops, 10 states) | `MarketPriceSchema`, Stale (`>3 days`) & Outlier (`>2.2x` median deviation) flags                                                                |
| `AnnualFinanceEntry`, `DairyAnimal`, `MilkCollectionLog`, `PriceAlert`, `AiChat` | Client device-local persistence                                           | `localStorage` (`mandisetu_annual_finance_v1`, `mandisetu_dairy_herd_v1`, `mandisetu_dairy_logs_v1`)  | Offline-capable without server roundtrips; CSV export & Sync bridge between Dairy Mode and Year Finance                                          |

## 2. Security Rules (`firestore.rules`)

- Public writes to `buyers/` are denied (`allow write: if false`).
- `users/{uid}` restricts self-creation/updates to `['farmer', 'fpo', 'buyer']` roles only (`allow delete: if false`).
- `orders/{orderId}` prohibits deletion (`allow delete: if false`) to preserve financial auditability.
