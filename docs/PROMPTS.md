# MANDISETU — Gemini Prompt Engineering & Design Reasoning

All Gemini prompt templates live in [`src/lib/ai/prompts/v1.ts`](../src/lib/ai/prompts/v1.ts) and are strictly executed **server-side** inside Next.js Route Handlers ([`/api/ai/recommend`](../src/app/api/ai/recommend/route.ts) and [`/api/ai/chat`](../src/app/api/ai/chat/route.ts)).

---

## 1. Core Prompt Architecture (`PROMPT_VERSION = "v1.0.0"`)

### A. System Prompt (`SYSTEM_PROMPT_V1`)

Enforces four non-negotiable guardrails:

1. **Strict Data Grounding:** Gemini may ONLY cite markets, modal/min/max prices, arrival dates, and sources contained inside `VERIFIED_MARKET_DATA`. It is explicitly forbidden from inventing numbers.
2. **Responsible AI (No Guarantees):** Never promise profits, future rates, or guaranteed buyers. Words like `"guaranteed"`, `"assured profit"`, `"100% certain"`, and `"risk-free"` are prohibited in prompts AND scrubbed in [`src/lib/ai/guard.ts`](../src/lib/ai/guard.ts).
3. **Actionable Farmer-Friendly Structure:** Converts raw mandi rows into:
   - **Where to sell** (`bestMarket` + `recommendation`)
   - **Why** (`reasoning` citing spread and distance)
   - **What to watch** (`timingAdvice` + `risks` including stale/outlier flags)
4. **Multilingual Native Output:** Responds in `en` (simple English), `hi` (Devanagari Hindi), or `mr` (Devanagari Marathi).

### B. Few-Shot Example (`FEW_SHOT_EXAMPLES_V1`)

Provides a canonical Soybean comparison between Indore Krishi Upaj Mandi and Akola APMC so Gemini learns exact tone, ₹ formatting, explicit assumptions, and `"Estimate only. Not guaranteed."` compliance.

### C. Structured JSON Schema + Zod Validation

Gemini is invoked with `responseMimeType: "application/json"` and validated at runtime against `AIRecommendationSchema` (`src/types/index.ts`):

- `recommendation`
- `bestMarket`
- `timingAdvice`
- `reasoning[]`
- `assumptions[]`
- `risks[]`
- `confidence`: `"Low" | "Medium" | "High"`
- `dataPointsUsed[]`: `{ market, commodity, modalPrice, arrivalDate, source }`
- `disclaimer`: literal `"Estimate only. Not guaranteed."`

---

## 2. Prompt-Injection Defense & Grounding Verifier (`guard.ts`)

1. `detectPromptInjection` & `scrubUserQuestion` neutralize attempts to override system instructions, leak prompts, or request fabricated prices.
2. `enforceGroundingAndSafety` post-processes every AI output:
   - Verifies `bestMarket` and every `dataPointsUsed` entry exists in the verified input dataset.
   - Replaces any accidental guarantee wording with `"estimated"`.
   - Forces `disclaimer = "Estimate only. Not guaranteed."`.

---

## 3. Graceful Fallbacks & Timeout/Retry (`client.ts` & `fallback.ts`)

- **Timeout & Retry:** 10-second timeout race + 1 automatic retry.
- **Rule-Based Fallback:** If `GEMINI_API_KEY` is absent or Gemini fails, `buildRuleBasedRecommendation` scores verified markets by modal price adjusted for distance and staleness, generating localized guidance (`en` / `hi` / `mr`) conforming to the exact same `AIRecommendationSchema`.
