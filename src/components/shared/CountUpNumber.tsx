'use client';

import { useEffect, useState } from 'react';
import { useApp } from '@/components/providers/AppProvider';

export function CountUpNumber({
  value,
  prefix = '',
  suffix = '',
  durationMs = 700,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
}) {
  const { lowBandwidth } = useApp();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (lowBandwidth || typeof window === 'undefined') {
      setDisplay(value);
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const from = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs, lowBandwidth]);

  return (
    <span>
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}
