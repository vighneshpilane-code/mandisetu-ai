'use client';

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="glass-card animate-pulse rounded-2xl p-5 space-y-3" aria-busy="true">
      <div className="h-5 w-1/3 rounded bg-agri-500/20" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 w-full rounded bg-agri-500/10" />
      ))}
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="glass-card animate-pulse rounded-2xl p-5 space-y-3" aria-busy="true">
      <div className="h-8 w-full rounded bg-agri-500/20" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-10 w-full rounded bg-agri-500/10" />
      ))}
    </div>
  );
}
