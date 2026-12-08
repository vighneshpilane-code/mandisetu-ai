# MANDISETU — _Bridging Farmers to Better Markets._

[![MANDISETU CI](https://github.com/vighneshpilane-code/mandisetu-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/vighneshpilane-code/mandisetu-ai/actions/workflows/ci.yml)

**Hackathon Submission:** PromptWars x HackAegis (Google for Developers, H2S)  
**Problem Statement PS2:** _Transparent Markets & Collective Selling for Farmers_

> **Responsible AI & Financial Disclaimer:**  
> **Estimate only. Not guaranteed.** Verified mandi quotes display a green **Verified Market Data** badge with official source and arrival date. AI recommendations, net-realization projections, and bulk pool price uplifts display an amber **AI Suggestion / Estimate** badge and are never guaranteed.

---

## 1. Problem Alignment Matrix

| PS2 Requirement                                                            | MANDISETU Module / Feature                                                                                                                                        | Primary Implementation Files                                                                                           |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Transparent Market Prices (Min/Max/Modal, Grade, Quintal, Source, Updated) | **Market Price Intelligence** + Agmarknet normalization + Stale (>3d) & Outlier quality checks + Demo Data Banner                                                 | `src/lib/data/agmarknet.ts`, `src/lib/data/quality.ts`, `src/components/prices/PriceExplorer.tsx`                      |
| Price Comparison across Markets                                            | **Price Comparison** (filters by state, district, commodity, grade, quantity; sortable table + Recharts bar chart)                                                | `src/components/prices/PriceExplorer.tsx`, `src/app/dashboard/prices/page.tsx`                                         |
| AI-Driven Selling Decisions (Beyond raw prices)                            | **Gemini Selling Advisor** (`gemini-2.5-flash` server-only, "Where to sell, why, what to watch", Why Explainer, Ask MANDISETU Chat, Voice Q&A)                    | `src/lib/ai/prompts/v1.ts`, `src/lib/ai/client.ts`, `src/lib/ai/guard.ts`, `src/components/ai/GeminiAdvisorStudio.tsx` |
| True Net Profit Evaluation                                                 | **Net Realization Estimator** (`net = (price × quantity) - transport - loading - commission - mandiFee - otherCosts`, 2–4 markets side-by-side + Waterfall chart) | `src/lib/domain/net-realization.ts`, `src/components/calculator/NetRealizationStudio.tsx`                              |
| Collective Bargaining Power (FPOs)                                         | **Collective Selling Pools** (create/join commodity pools, bulk uplift estimate, transparent member share %)                                                      | `src/lib/domain/pools.ts`, `src/components/pools/PoolsStudio.tsx`                                                      |
| Verified Buyer Connectivity                                                | **Verified Buyer Directory** (Verified badge + audit criteria modal, direct inquiry/offer requests, buyer responses)                                              | `src/lib/domain/orders.ts`, `src/components/buyers/BuyersStudio.tsx`                                                   |
| End-to-End Transaction Transparency                                        | **Order & Transaction Tracking** (7-stage timeline: `Listed → Inquiry → Offer → Accepted → Pickup → Delivered → Payment` + timestamped log)                       | `src/components/orders/OrdersStudio.tsx`, `src/app/api/orders/[id]/advance/route.ts`                                   |
| Multilingual, Low-Literacy & Rural Accessibility                           | **English / Hindi / Marathi**, **Simple Farmer Mode** (4 giant voice-enabled buttons), Read-Aloud TTS, Lite Bandwidth Mode, Offline PWA                           | `src/lib/i18n/index.ts`, `src/lib/i18n/speech.ts`, `src/components/shared/SimpleModeView.tsx`, `public/sw.js`          |
| Secure Farmer Onboarding & Role Dashboards                                 | **Firebase Phone OTP + Session Auth** (+91, invisible reCAPTCHA, 6-digit WebOTP, httpOnly cookie, Farmer/FPO/Buyer dashboards)                                    | `src/components/auth/PhoneLoginForm.tsx`, `src/lib/auth/firebase-admin.ts`, `src/middleware.ts`, `firestore.rules`     |

---

## 2. System Architecture

```mermaid
flowchart LR
    U["Farmer / FPO / Buyer Browser<br/>(PWA + Voice + Simple/Advanced Mode)"] --> MW["Next.js Middleware<br/>(Session Auth + Request ID)"]
    MW --> API["Next.js Route Handlers<br/>(Zod Validation + Rate Limit + Sanitize)"]
    API --> AUTH["AuthProvider Interface<br/>(Firebase Phone Auth + Admin SDK)"]
    API --> DATA["Market Data Pipeline<br/>(Agmarknet API + Cache + Quality Flags)"]
    API --> AI["Gemini AI Pipeline<br/>(v1 Prompts + Injection Guard + Fallback)"]
    API --> DOM["Domain Engines<br/>(Net Realization + Pools + Buyers + Orders)"]
    DATA --> DEMO["Seed / Demo Data Mode<br/>(3 States, 10 Crops, 3 FPOs, 5 Buyers)"]
    AUTH --> FS[("Firestore + Role Security Rules")]
```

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
- `NEXT_PUBLIC_FIREBASE_*` & `FIREBASE_*` — Firebase client & Admin SDK credentials for real SMS OTP and Firestore persistence.
- `NEXT_PUBLIC_DEMO_OTP_ENABLED` — Set to `true` to allow the documented judge test flow locally.

---

## 5. Real Mobile OTP & Firebase Setup

1. Create a Firebase project -> **Authentication** -> **Sign-in method** -> enable **Phone**.
2. Add your deployment domain and `localhost` under **Authorized domains**.
3. **Firebase Test Phone Numbers (for Judges & Demos):**  
   In Firebase Console -> _Phone_ -> _Phone numbers for testing_, add:
   - Phone: `+91 9999999999`
   - Verification Code: `123456`
4. **SMS Billing Note:** Firebase Phone Auth provides a free Spark tier quota for testing; real production SMS volume requires upgrading to Blaze pay-as-you-go billing.
5. **Production-Scale India SMS Note (Backend OTP + DLT Adapters Included):**  
   LLMs must **never** generate or inspect OTP codes. MANDISETU provides server-side endpoints [`POST /api/auth/otp/send`](src/app/api/auth/otp/send/route.ts) and [`POST /api/auth/otp/verify`](src/app/api/auth/otp/verify/route.ts) in [`src/lib/auth/sms-otp.ts`](src/lib/auth/sms-otp.ts) featuring:
   - `crypto.randomInt` CSPRNG 6-digit generation + salted SHA-256 hash storage (`timingSafeEqual`)
   - 5-minute expiry, 5-attempt lockout, single-use invalidation, and per-phone + per-IP rate limiting
   - Built-in REST adapters for **Twilio Verify** (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID`) and **MSG91 India DLT** (`MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`) behind `AuthProvider` (`src/lib/auth/provider.ts`).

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
