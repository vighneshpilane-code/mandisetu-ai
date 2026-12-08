'use client';

import { useEffect, useState } from 'react';
import type { MarketPrice } from '@/types';
import { useApp } from '@/components/providers/AppProvider';

export function LiveTicker() {
  const { lowBandwidth } = useApp();
  const [prices, setPrices] = useState<MarketPrice[]>([]);

  useEffect(() => {
    fetch('/api/prices')
      .then((res) => res.json())
      .then((data: { prices: MarketPrice[] }) => setPrices(data.prices.slice(0, 10)))
      .catch(() => undefined);
  }, []);

  if (prices.length === 0) return null;

  const items = lowBandwidth ? prices.slice(0, 4) : [...prices, ...prices];

  return (
    <div
      className="overflow-hidden border-y border-agri-500/25 bg-agri-900/60 py-2.5 text-xs text-white"
      aria-label="Live mandi price ticker"
    >
      <div
        className={
          lowBandwidth
            ? 'flex flex-wrap justify-center gap-4 px-4'
            : 'flex w-max animate-marquee gap-6'
        }
      >
        {items.map((p, idx) => (
          <div
            key={`${p.id}-${idx}`}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap"
          >
            <span className="h-2 w-2 rounded-full bg-agri-400" />
            <span className="font-bold text-harvest-300">{p.commodity}</span>
            <span className="opacity-80">{p.market}:</span>
            <span className="font-extrabold">₹{p.modalPrice}/Q</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] opacity-75">
              {p.arrivalDate}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
