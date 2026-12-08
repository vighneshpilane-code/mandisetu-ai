'use client';

import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, CheckCircle2, Clock, PackageCheck } from 'lucide-react';
import { ORDER_STAGES, type OrderTransaction } from '@/types';
import { LottieState } from '@/components/shared/LottieState';
import { CardSkeleton } from '@/components/shared/Skeletons';
import { useApp } from '@/components/providers/AppProvider';

export function OrdersStudio() {
  const { lowBandwidth } = useApp();
  const [orders, setOrders] = useState<OrderTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    fetch('/api/orders')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Could not load orders.');
        }
        const data = (await res.json()) as { orders: OrderTransaction[] };
        setOrders(data.orders || []);
      })
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : 'Network error loading orders.'),
      )
      .finally(() => setLoading(false));
  }, []);

  const handleAdvance = async (orderId: string) => {
    if (advancingId) return;
    setAdvancingId(orderId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(errBody.error?.message || 'Failed to advance order stage.');
      }
      const data = (await res.json()) as { order: OrderTransaction };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      if (data.order.currentStage === 'Payment' || data.order.currentStage === 'Accepted') {
        setCompletedBanner(`Order ${data.order.id} reached "${data.order.currentStage}" stage!`);
        if (!lowBandwidth) {
          void confetti({ particleCount: 75, spread: 70, origin: { y: 0.7 } });
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error advancing order.');
    } finally {
      setAdvancingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton rows={4} />
        <CardSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="orders-studio">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          Order & Transaction Tracking
        </h1>
        <p className="text-sm opacity-75">
          Full end-to-end transparency from Listed lot to Verified Bank Payment.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {completedBanner && (
        <LottieState
          variant="success"
          title={completedBanner}
          subtitle="Timestamped audit log updated for farmer, FPO, and verified buyer."
        />
      )}

      {orders.length === 0 ? (
        <LottieState
          variant="empty"
          title="No orders yet"
          subtitle="Send an inquiry to a verified buyer or join an FPO pool to start your first trade."
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const currentIdx = ORDER_STAGES.indexOf(order.currentStage);
            const isComplete = order.currentStage === 'Payment';

            return (
              <div
                key={order.id}
                data-testid={`order-card-${order.id}`}
                className="glass-card rounded-3xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <PackageCheck className="h-5 w-5 text-agri-500" />
                      <span className="font-mono text-xs font-bold opacity-75">{order.id}</span>
                      <span className="rounded-full bg-agri-500/20 px-3 py-0.5 text-xs font-bold text-agri-600 dark:text-agri-300">
                        {order.currentStage}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-xl font-extrabold">
                      {order.quantityQuintals} Quintals {order.commodity} ({order.grade})
                    </h2>
                    <p className="text-xs opacity-75">
                      Seller: <strong>{order.sellerName}</strong> → Buyer:{' '}
                      <strong>{order.buyerName}</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs opacity-70">
                      ₹{order.agreedPricePerQuintal.toLocaleString('en-IN')}/Quintal
                    </p>
                    <p className="font-display text-2xl font-extrabold text-harvest-500">
                      ₹{order.totalValue.toLocaleString('en-IN')}
                    </p>
                    {!isComplete && (
                      <button
                        type="button"
                        disabled={advancingId === order.id}
                        onClick={() => void handleAdvance(order.id)}
                        data-testid={`advance-order-${order.id}`}
                        className="mt-2 inline-flex items-center gap-1 rounded-xl bg-agri-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:bg-agri-500 disabled:opacity-60"
                      >
                        Advance to Next Stage
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 7-Stage Timeline */}
                <div className="overflow-x-auto pb-2">
                  <ol className="flex min-w-[640px] items-center justify-between gap-2">
                    {ORDER_STAGES.map((stage, idx) => {
                      const done = idx <= currentIdx;
                      const current = idx === currentIdx;
                      return (
                        <li key={stage} className="flex flex-1 flex-col items-center text-center">
                          <div className="flex w-full items-center">
                            <div
                              className={`h-1 flex-1 ${
                                idx === 0
                                  ? 'bg-transparent'
                                  : done
                                    ? 'bg-agri-500'
                                    : 'bg-agri-500/20'
                              }`}
                            />
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                                current
                                  ? 'border-harvest-400 bg-harvest-500 text-agri-950 shadow-glow'
                                  : done
                                    ? 'border-agri-500 bg-agri-600 text-white'
                                    : 'border-agri-500/30 bg-transparent opacity-50'
                              }`}
                            >
                              {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                            </span>
                            <div
                              className={`h-1 flex-1 ${
                                idx === ORDER_STAGES.length - 1
                                  ? 'bg-transparent'
                                  : idx < currentIdx
                                    ? 'bg-agri-500'
                                    : 'bg-agri-500/20'
                              }`}
                            />
                          </div>
                          <span
                            className={`mt-1.5 text-[11px] font-bold ${
                              current ? 'text-harvest-500' : done ? '' : 'opacity-50'
                            }`}
                          >
                            {stage}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* History Log */}
                <div className="rounded-2xl bg-agri-500/5 p-4">
                  <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                    <Clock className="h-3.5 w-3.5 text-harvest-500" />
                    Transaction Audit Log
                  </p>
                  <ul className="space-y-2 text-xs">
                    {order.history.map((entry, idx) => (
                      <li
                        key={idx}
                        className="flex flex-wrap items-baseline justify-between gap-2 border-l-2 border-agri-500/40 pl-3"
                      >
                        <div>
                          <span className="font-bold text-agri-600 dark:text-agri-300">
                            [{entry.stage}]
                          </span>{' '}
                          <span>{entry.note}</span>{' '}
                          <span className="opacity-65">— {entry.actor}</span>
                        </div>
                        <time className="font-mono text-[11px] opacity-65">
                          {new Date(entry.timestamp).toLocaleString()}
                        </time>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
