'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Bot, HelpCircle, Mic, Send, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';
import type { AIRecommendation } from '@/types';
import { AiEstimateBadge, VerifiedDataBadge } from '@/components/shared/Badges';
import { CardSkeleton } from '@/components/shared/Skeletons';
import { DEMO_COMMODITIES } from '@/lib/data/seed';
import { speakText, startVoiceRecognition } from '@/lib/i18n/speech';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  citedMarkets?: string[];
  disclaimer?: string;
}

export function GeminiAdvisorStudio({ initialQuery }: { initialQuery?: string }) {
  const { language, user, t } = useApp();
  const [commodity, setCommodity] = useState(user?.primaryCrops[0] || 'Soybean');
  const [quantity, setQuantity] = useState(30);
  const [loading, setLoading] = useState(false);
  const [rec, setRec] = useState<AIRecommendation | null>(null);
  const [showExplainer, setShowExplainer] = useState(false);

  // Chat + Voice Q&A state
  const [chatInput, setChatInput] = useState(initialQuery || '');
  const [chatLoading, setChatLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('mandisetu_ai_chat_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed)) setMessages(parsed.slice(-20));
      }
    } catch {
      // ignore invalid stored chat
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('mandisetu_ai_chat_v1', JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore storage quota
    }
  }, [messages]);

  const handleGenerate = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity,
          quantityQuintals: quantity,
          language,
          district: user?.district,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        recommendation?: AIRecommendation;
        error?: { message?: string };
      };
      if (!res.ok || !data.recommendation) {
        throw new Error(data.error?.message || 'Unable to generate recommendation right now.');
      }
      setRec(data.recommendation);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error generating recommendation.');
    } finally {
      setLoading(false);
    }
  };

  const handleChatSend = async (questionText?: string) => {
    if (chatLoading) return;
    const q = (questionText ?? chatInput).trim();
    if (q.length < 2) {
      setErrorMsg('Please enter at least 2 characters for your crop market question.');
      return;
    }

    setErrorMsg(null);
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!questionText) setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          commodity,
          language,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        answer?: string;
        citedMarkets?: string[];
        disclaimer?: string;
        error?: { message?: string };
      };
      if (!res.ok || !data.answer) {
        throw new Error(data.error?.message || 'Could not reach MANDISETU Advisor.');
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer!,
          citedMarkets: data.citedMarkets,
          disclaimer: data.disclaimer,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Network error. Please retry.',
          disclaimer: t.badges.disclaimer,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleVoiceQuestion = () => {
    setListening(true);
    const stop = startVoiceRecognition(
      language,
      (transcript) => {
        setChatInput(transcript);
        void handleChatSend(transcript);
      },
      () => setListening(false),
    );
    if (!stop) {
      setListening(false);
      setMessages((prev) => [...prev, { role: 'assistant', text: t.voice.unsupported }]);
    }
  };

  return (
    <div className="space-y-6" data-testid="gemini-advisor-studio">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            Gemini Selling Advisor & Voice Q&A
          </h1>
          <p className="text-sm opacity-75">
            Grounded strictly in verified mandi data — tells you where to sell, why, and what to
            watch.
          </p>
        </div>
        <AiEstimateBadge />
      </div>

      {/* Controls */}
      <div className="glass-card flex flex-wrap items-end gap-4 rounded-2xl p-5">
        <label className="text-xs font-bold">
          Commodity
          <select
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            data-testid="ai-commodity-select"
            className="mt-1 block h-11 rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
          >
            {DEMO_COMMODITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-bold">
          Quantity (Quintals)
          <input
            type="number"
            min={1}
            max={5000}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            className="mt-1 block h-11 w-32 rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
          />
        </label>

        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={loading}
          data-testid="generate-ai-rec-btn"
          className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-6 py-3 text-sm font-extrabold text-agri-950 shadow-lg transition hover:brightness-105 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? 'Analyzing Verified Mandis…' : 'Get Gemini Recommendation'}
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {loading && <CardSkeleton rows={4} />}

      {rec && !loading && (
        <div
          className="glass-card space-y-5 rounded-3xl border border-harvest-500/40 p-6"
          data-testid="ai-recommendation-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AiEstimateBadge />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-agri-500/20 px-3 py-1 text-xs font-bold">
                Confidence: {rec.confidence}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-mono opacity-80">
                {rec.modelUsed} • {rec.promptVersion}
              </span>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `${rec.recommendation}. ${rec.timingAdvice}. ${rec.disclaimer}`,
                    language,
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-harvest-500/40 px-3 py-1.5 text-xs font-bold"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {t.voice.readAloud}
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-harvest-500">
              Best Market Option: {rec.bestMarket}
            </p>
            <p className="mt-2 font-display text-xl font-bold leading-snug">{rec.recommendation}</p>
            <p className="mt-2 text-sm opacity-85">
              <strong>Timing & Freshness:</strong> {rec.timingAdvice}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-agri-500/10 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-agri-500">
                Why (Reasoning)
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs">
                {rec.reasoning.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-harvest-500/10 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-harvest-500">
                Assumptions
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs">
                {rec.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-rose-500/10 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                What to Watch (Risks)
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs">
                {rec.risks.map((risk, i) => (
                  <li key={i}>{risk}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-agri-500/20 pt-4">
            <button
              type="button"
              onClick={() => setShowExplainer(!showExplainer)}
              data-testid="why-explainer-btn"
              className="inline-flex items-center gap-1.5 rounded-xl border border-agri-500/35 px-3 py-2 text-xs font-bold"
            >
              <HelpCircle className="h-4 w-4 text-harvest-500" />
              {showExplainer
                ? 'Hide Data Citations'
                : 'Why this recommendation? (View Grounded Data)'}
            </button>
            <p className="inline-flex items-center gap-1 text-xs font-bold text-harvest-600 dark:text-harvest-300">
              <AlertCircle className="h-3.5 w-3.5" />
              {rec.disclaimer}
            </p>
          </div>

          {showExplainer && (
            <div
              className="space-y-2 rounded-2xl border border-agri-500/25 bg-agri-500/5 p-4"
              data-testid="why-explainer-panel"
            >
              <p className="text-xs font-bold uppercase tracking-wider">
                Verified Data Points Cited by AI
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {rec.dataPointsUsed.map((dp, idx) => (
                  <div key={idx} className="rounded-xl border border-agri-500/20 p-3 text-xs">
                    <p className="font-bold">{dp.market}</p>
                    <p>
                      {dp.commodity}: <strong>₹{dp.modalPrice}/Quintal</strong>
                    </p>
                    <div className="mt-1">
                      <VerifiedDataBadge source={dp.source} arrivalDate={dp.arrivalDate} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ask MANDISETU Chat + Voice Q&A */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <Bot className="h-5 w-5 text-agri-500" />
            Ask MANDISETU (Grounded Chat &amp; Voice Q&amp;A)
          </h2>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                className="inline-flex items-center gap-1 rounded-xl border border-agri-500/25 px-3 py-1.5 text-xs font-bold hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear History
              </button>
            )}
            <AiEstimateBadge showDisclaimer={false} />
          </div>
        </div>

        <div className="max-h-72 space-y-3 overflow-y-auto rounded-2xl bg-agri-500/5 p-4">
          {messages.length === 0 && (
            <p className="text-xs opacity-75">
              Ask e.g. &ldquo;Which mandi has the highest Soybean price today?&rdquo; or tap the mic
              to speak in English, Hindi, or Marathi.
            </p>
          )}
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-3 text-sm ${
                m.role === 'user'
                  ? 'ml-auto max-w-[85%] bg-agri-600 text-white'
                  : 'mr-auto max-w-[90%] border border-agri-500/25 bg-white/80 dark:bg-agri-950/70'
              }`}
            >
              <p>{m.text}</p>
              {m.citedMarkets && m.citedMarkets.length > 0 && (
                <p className="mt-1 text-[11px] opacity-75">Cited: {m.citedMarkets.join(', ')}</p>
              )}
              {m.disclaimer && (
                <p className="mt-1 text-[11px] font-semibold text-harvest-500">{m.disclaimer}</p>
              )}
            </div>
          ))}
          {chatLoading && <p className="text-xs italic opacity-70">Thinking…</p>}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleChatSend()}
            placeholder="Ask about mandi prices, transport vs profit, or FPO pools…"
            data-testid="ask-mandisetu-input"
            className="h-12 flex-1 rounded-2xl border border-agri-500/30 bg-white/80 px-4 text-sm dark:bg-agri-950/70"
          />
          <button
            type="button"
            onClick={handleVoiceQuestion}
            aria-label="Ask by voice"
            className={`touch-target rounded-2xl px-4 text-white ${
              listening ? 'animate-pulse bg-rose-600' : 'bg-harvest-600 hover:bg-harvest-500'
            }`}
          >
            <Mic className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => void handleChatSend()}
            disabled={chatLoading}
            data-testid="ask-mandisetu-send"
            className="touch-target inline-flex items-center gap-1.5 rounded-2xl bg-agri-600 px-5 text-sm font-bold text-white"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </div>
      </div>
    </div>
  );
}
