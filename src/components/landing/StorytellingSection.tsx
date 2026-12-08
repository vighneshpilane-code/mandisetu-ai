'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

const STEPS = [
  {
    step: '01',
    title: 'Verify Real Mandi Quotes',
    text: 'Check Agmarknet prices by grade and date — stale (>3 days) and outlier feeds are flagged automatically.',
  },
  {
    step: '02',
    title: 'Deduct Real Selling Costs',
    text: 'Highest mandi rate is not always highest profit. Compare transport, loading, commission, and mandi fee side-by-side.',
  },
  {
    step: '03',
    title: 'Pool Power via FPOs & Sell Direct',
    text: 'Aggregate produce with neighbors, ask Gemini in Hindi/Marathi/English, and track escrow payment end-to-end.',
  },
];

export function StorytellingSection() {
  const { lowBandwidth } = useApp();

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 space-y-10">
      <div className="grid gap-6 md:grid-cols-3">
        {STEPS.map((s, idx) => (
          <motion.div
            key={s.step}
            initial={lowBandwidth ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, delay: idx * 0.1 }}
            className="glass-card rounded-3xl p-6"
          >
            <span className="font-mono text-xs font-extrabold text-harvest-500">STEP {s.step}</span>
            <h3 className="mt-2 font-display text-xl font-extrabold">{s.title}</h3>
            <p className="mt-2 text-sm opacity-80">{s.text}</p>
          </motion.div>
        ))}
      </div>

      {/* Responsible AI & Trust Strip */}
      <div className="glass-card flex flex-col justify-between gap-4 rounded-3xl border border-harvest-500/30 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-agri-500" />
          <div>
            <p className="text-sm font-bold">Verified Market Data (Green)</p>
            <p className="text-xs opacity-75">
              Official Agmarknet / FPO records stamped with source and arrival date.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-harvest-500" />
          <div>
            <p className="text-sm font-bold">AI Suggestion / Estimate (Amber)</p>
            <p className="text-xs opacity-75">
              Grounded Gemini guidance always includes: &ldquo;Estimate only. Not guaranteed.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
