# MANDISETU — _Bridging Farmers to Better Markets._

[![MANDISETU CI](https://github.com/vighneshpilane-code/mandisetu-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/vighneshpilane-code/mandisetu-ai/actions/workflows/ci.yml)

**Hackathon Submission:** PromptWars x HackAegis (Google for Developers, H2S)  
**Problem Statement PS2:** _Transparent Markets & Collective Selling for Farmers_

> **Responsible AI & Financial Disclaimer:**  
> **Estimate only. Not guaranteed.** Verified mandi quotes display a green **Verified Market Data** badge with official source and arrival date. AI recommendations, net-realization projections, and bulk pool price uplifts display an amber **AI Suggestion / Estimate** badge and are never guaranteed.

---

## 1. Problem Alignment Matrix

| PS2 Requirement                                                            | MANDISETU Module / Feature                                                                                                                                        | Primary Implementation Files                                                                                                                                |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Transparent Market Prices (Min/Max/Modal, Grade, Quintal, Source, Updated) | **Market Price Intelligence** + Agmarknet normalization + Stale (>3d) & Outlier quality checks + Demo Data Banner                                                 | `src/lib/data/agmarknet.ts`, `src/lib/data/quality.ts`, `src/components/prices/PriceExplorer.tsx`                                                           |
| Price Comparison across Markets                                            | **Price Comparison** (filters by state, district, commodity, grade, quantity; sortable table + Recharts bar chart)                                                | `src/components/prices/PriceExplorer.tsx`, `src/app/dashboard/prices/page.tsx`                                                                              |
| AI-Driven Selling Decisions (Beyond raw prices)                            | **Gemini Selling Advisor** (`gemini-2.5-flash` server-only, "Where to sell, why, what to watch", Why Explainer, Ask MANDISETU Chat, Voice Q&A)                    | `src/lib/ai/prompts/v1.ts`, `src/lib/ai/client.ts`, `src/lib/ai/guard.ts`, `src/components/ai/GeminiAdvisorStudio.tsx`                                      |
| True Net Profit Evaluation                                                 | **Net Realization Estimator** (`net = (price × quantity) - transport - loading - commission - mandiFee - otherCosts`, 2–4 markets side-by-side + Waterfall chart) | `src/lib/domain/net-realization.ts`, `src/components/calculator/NetRealizationStudio.tsx`                                                                   |
| Collective Bargaining Power (FPOs)                                         | **Collective Selling Pools** (create/join commodity pools, bulk uplift estimate, transparent member share %)                                                      | `src/lib/domain/pools.ts`, `src/components/pools/PoolsStudio.tsx`                                                                                           |
| Farmer & Buyer Crop Marketplace                                            | **Crop Marketplace** (farmers list produce w/ photos, buyers search/filter location & price, distinct purchase inquiries vs confirmed orders)                     | `src/lib/domain/marketplace.ts`, `src/components/marketplace/MarketplaceStudio.tsx`                                                                         |
| Verified Buyer Connectivity                                                | **Verified Buyer Directory** (Verified badge + audit criteria modal, direct inquiry/offer requests, buyer responses)                                              | `src/lib/domain/orders.ts`, `src/components/buyers/BuyersStudio.tsx`                                                                                        |
| Annual Finance & Livestock Cashflow                                        | **Farmer Finance of the Year** (`Apr–Mar` FY ledger, Recharts cashflow, KCC 4% interest saver, CSV/Print) + **Dairy Mode** (Fat/SNF payout, herd & fodder ration) | `src/lib/domain/farmer-finance.ts`, `src/lib/domain/dairy.ts`, `src/components/finance/AnnualFinanceStudio.tsx`, `src/components/dairy/DairyModeStudio.tsx` |
| Offline Field Reference & Agri Advisory                                    | **24-Crop All-India Guide & QR Cards**, **Open-Meteo Weather**, symptom triage (with KVK confirmation warning), and official `.gov.in` schemes                    | `src/lib/domain/crop-guide.ts`, `src/lib/data/weather.ts`, `src/components/crops/CropGuideQrStudio.tsx`, `src/components/advisory/WeatherSchemesStudio.tsx` |
| Admin Telemetry & Moderation                                               | **Admin Analytics Dashboard** (real-time store user/pool/order/listing counts, mandi freshness %, RBAC listing moderation, integration status)                    | `src/app/api/admin/metrics/route.ts`, `src/components/admin/AdminAnalyticsStudio.tsx`                                                                       |
| End-to-End Transaction Transparency                                        | **Order & Transaction Tracking** (7-stage timeline: `Listed → Inquiry → Offer → Accepted → Pickup → Delivered → Payment` + timestamped log)                       | `src/components/orders/OrdersStudio.tsx`, `src/app/api/orders/[id]/advance/route.ts`                                                                        |
| Multilingual, Low-Literacy & Rural Accessibility                           | **English / Hindi / Marathi**, **Simple Farmer Mode** (4 giant voice-enabled buttons), Read-Aloud TTS, Lite Bandwidth Mode, Offline PWA                           | `src/lib/i18n/index.ts`, `src/lib/i18n/speech.ts`, `src/components/shared/SimpleModeView.tsx`, `public/sw.js`                                               |
| Secure Farmer Onboarding & Role Dashboards                                 | **Google / Gmail Sign-In + Session Auth** (Google OAuth 2.0 + Firebase Google Auth, httpOnly cookie, Farmer/FPO/Buyer dashboards)                                 | `src/components/auth/GoogleLoginCard.tsx`, `src/lib/auth/google-oauth.ts`, `src/app/api/auth/google/route.ts`, `src/middleware.ts`, `firestore.rules`       |

---

## 2. System Architecture

```mermaid
flowchart LR
    U["Farmer / FPO / Buyer Browser<br/>(PWA + Voice + Simple/Advanced Mode)"] --> MW["Next.js Middleware<br/>(Session Auth + Request ID)"]
    MW --> API["Next.js Route Handlers<br/>(Zod Validation + Rate Limit + Sanitize)"]
    API --> AUTH["AuthProvider Interface<br/>(Google OAuth 2.0 + Firebase Google)"]
    API --> DATA["Market Data Pipeline<br/>(Agmarknet API + Cache + Quality Flags)"]
    API --> AI["Gemini AI Pipeline<br/>(v1 Prompts + Injection Guard + Fallback)"]
    API --> DOM["Domain Engines<br/>(Net Realization + Pools + Buyers + Orders)"]
    DATA --> DEMO["Seed / Demo Data Mode<br/>(10 States, 24 Crops, 3 FPOs, 5 Buyers)"]
    AUTH --> FS[("Firestore + Role Security Rules")]
```

> **Additional Technical Docs:** See [docs/API.md](docs/API.md) for endpoint contracts and [docs/DATABASE.md](docs/DATABASE.md) for persistence schemas & RBAC constraints.

---

## 3. Screenshots & Demo Media Placeholders

| Landing Hero & Live Ticker                     | Net Realization Waterfall                            | Gemini Advisor & Simple Mode                       |
| ---------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------- |
| `![Landing Hero](docs/media/landing-hero.png)` | `![Net Realization](docs/media/net-realization.png)` | `![Gemini Advisor](docs/media/gemini-advisor.png)` |

> See [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) for the step-by-step **2-minute judge walkthrough**.

---

## 4. Quick Start & Setup Guide

### Prerequisites

- Node.js `20+` (tested on Node `22+` / `26.14`)
- npm `10+`

### Installation & Local Run

```bash
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.example`)

- `GEMINI_API_KEY` _(server-only)_ — Google AI Studio / Gemini API key. If omitted, deterministic rule-based fallback runs automatically.
- `GEMINI_MODEL` — Defaults to `gemini-2.5-flash`.
- `DATA_GOV_API_KEY` _(server-only)_ — data.gov.in Agmarknet API key. If omitted, **Demo Data Mode** banner is shown with Agmarknet-normalized sample data.
- `SESSION_SECRET` — Secret (32+ chars) used to sign `httpOnly` session cookies.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` _(server-only)_ — Google OAuth 2.0 Web Client credentials for **Sign in with Google (Gmail)**.
- `NEXT_PUBLIC_FIREBASE_*` & `FIREBASE_*` — Optional Firebase Google Sign-In + Firestore persistence.
- `ENABLE_TEST_GOOGLE_AUTH` — Keep `false` in production (used only by Playwright CI).

---

## 5. Google / Gmail Sign-In Setup

MANDISETU uses **Google / Gmail Sign-In** (either Google OAuth 2.0 directly or via Firebase Auth):

### Option A: Google Cloud OAuth 2.0 (Recommended)

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials) -> **Create Credentials** -> **OAuth client ID** (**Web application**).
2. Add Authorized JavaScript origin: `http://localhost:3005` (or your production domain).
3. Add Authorized Redirect URI: `http://localhost:3005/api/auth/google/callback`.
4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to `.env.local` and restart the server.

### Option B: Firebase Google Authentication

1. In Firebase Console -> **Authentication** -> **Sign-in method** -> enable **Google**.
2. Add `localhost` and your deployment domain under **Authorized domains**.
3. Set `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_*` in `.env.local`.

---

## 6. Gemini Prompt Design & Evaluation

Detailed prompt templates, few-shot examples, and grounding checks are documented in [docs/PROMPTS.md](docs/PROMPTS.md).

- Prompts are versioned (`v1.0.0`) in `src/lib/ai/prompts/v1.ts`.
- Outputs are strictly JSON-validated with Zod and checked by `src/lib/ai/guard.ts` to ensure zero guarantee claims, mandatory `"Estimate only. Not guaranteed."` disclaimer, and exact citation of verified input markets only.

---

## 7. Testing & Quality Checks

```bash
npm run lint           # ESLint + Next.js rules
npm run typecheck      # Strict TypeScript (--noEmit)
npm run test:coverage  # Vitest Unit + Integration + 20-Prompt AI Eval (>= 90% line/func coverage)
npm run test:eval      # Run 20-prompt AI Evaluation Suite alone
npm run build          # Production Next.js build
npm run test:e2e       # Playwright E2E user journey + axe WCAG 2.2 AA accessibility tests
```

> **GitHub Actions CI:** The full CI workflow (lint, type-check, test coverage, build, Playwright E2E, Lighthouse CI) is provided at [`docs/ci-workflow.yml`](docs/ci-workflow.yml). Copy it to `.github/workflows/ci.yml` in the GitHub UI or with a token that has the `workflow` scope.

---

## 8. Known Limitations & Roadmap

### Current Limitations

- Without `DATA_GOV_API_KEY` or `GEMINI_API_KEY` in `.env.local`, the app runs using normalized demo mandi feeds and the localized deterministic fallback engine (explicitly badged in the UI).
- In-memory demo stores for pools/orders reset on server restart unless backed by live Firestore credentials.

### Roadmap

1. Real-time e-NAM / Agmarknet webhook ingestion + historical 90-day seasonal price trend ML.
2. Live UPI / e-RUPI escrow integration with FPO bank accounts.
3. Regional language expansion (Gujarati, Punjabi, Kannada, Telugu) + WhatsApp bot bridge.
4. MSG91 DLT SMS adapter plug-in behind `AuthProvider`.
