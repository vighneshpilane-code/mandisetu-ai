'use client';

import { AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { useApp } from '@/components/providers/AppProvider';

export function VerifiedDataBadge({
  source,
  arrivalDate,
}: {
  source?: string;
  arrivalDate?: string;
}) {
  const { t } = useApp();
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-agri-500/40 bg-agri-500/15 px-2.5 py-1 text-xs font-semibold text-agri-700 dark:text-agri-300"
      data-testid="verified-data-badge"
    >
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t.badges.verifiedData}</span>
      {arrivalDate && <span className="opacity-80">• {arrivalDate}</span>}
      {source && <span className="hidden opacity-75 sm:inline">• {source}</span>}
    </span>
  );
}

export function AiEstimateBadge({ showDisclaimer = true }: { showDisclaimer?: boolean }) {
  const { t } = useApp();
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="ai-estimate-badge">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-harvest-500/40 bg-harvest-500/15 px-2.5 py-1 text-xs font-semibold text-harvest-700 dark:text-harvest-300">
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t.badges.aiEstimate}</span>
      </span>
      {showDisclaimer && (
        <span className="text-xs font-medium text-harvest-700 dark:text-harvest-300">
          {t.badges.disclaimer}
        </span>
      )}
    </div>
  );
}

export function DemoDataBanner({ reason }: { reason?: string }) {
  const { t } = useApp();
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-harvest-500/35 bg-harvest-500/10 px-4 py-2.5 text-xs text-harvest-800 dark:text-harvest-200"
      data-testid="demo-data-banner"
    >
      <Info className="h-4 w-4 shrink-0 text-harvest-500" aria-hidden="true" />
      <span className="font-semibold">{t.badges.demoBanner}</span>
      {reason && <span className="opacity-80">({reason})</span>}
    </div>
  );
}

export function QualityFlagPills({
  isStale,
  isOutlier,
  ageDays,
}: {
  isStale: boolean;
  isOutlier: boolean;
  ageDays: number;
}) {
  const { t } = useApp();
  if (!isStale && !isOutlier) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {isStale && (
        <span className="inline-flex items-center gap-1 rounded-md border border-saffron-500/40 bg-saffron-500/15 px-2 py-0.5 text-[11px] font-medium text-saffron-600 dark:text-saffron-400">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          {t.badges.staleWarning} ({ageDays}d)
        </span>
      )}
      {isOutlier && (
        <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          {t.badges.outlierWarning}
        </span>
      )}
    </div>
  );
}
