'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { CheckCircle2, Sprout } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

const Lottie = dynamic(() => import('lottie-react'), { ssr: false });

export function LottieState({
  variant,
  title,
  subtitle,
}: {
  variant: 'success' | 'empty';
  title: string;
  subtitle?: string;
}) {
  const { lowBandwidth } = useApp();
  const [animData, setAnimData] = useState<object | null>(null);

  useEffect(() => {
    if (lowBandwidth) return;
    fetch(`/lottie/${variant}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAnimData(data))
      .catch(() => undefined);
  }, [variant, lowBandwidth]);

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-agri-500/20 bg-agri-500/5 p-6 text-center">
      {animData && !lowBandwidth ? (
        <div className="h-20 w-20">
          <Lottie animationData={animData} loop={variant === 'empty'} />
        </div>
      ) : (
        <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-agri-500/15 text-agri-500">
          {variant === 'success' ? (
            <CheckCircle2 className="h-7 w-7" />
          ) : (
            <Sprout className="h-7 w-7 text-harvest-500" />
          )}
        </div>
      )}
      <p className="text-base font-semibold">{title}</p>
      {subtitle && <p className="mt-1 max-w-md text-xs opacity-75">{subtitle}</p>}
    </div>
  );
}
