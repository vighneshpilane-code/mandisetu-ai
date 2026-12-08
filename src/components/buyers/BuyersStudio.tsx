'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Building2, Send, ShieldCheck, Star } from 'lucide-react';
import type { VerifiedBuyer } from '@/types';
import type { BuyerInquiry } from '@/lib/domain/orders';
import { CardSkeleton } from '@/components/shared/Skeletons';
import { DEMO_COMMODITIES } from '@/lib/data/seed';

export function BuyersStudio() {
  const [buyers, setBuyers] = useState<VerifiedBuyer[]>([]);
  const [inquiries, setInquiries] = useState<BuyerInquiry[]>([]);
  const [commodityFilter, setCommodityFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selectedBuyer, setSelectedBuyer] = useState<VerifiedBuyer | null>(null);
  const [criteriaBuyer, setCriteriaBuyer] = useState<VerifiedBuyer | null>(null);

  // Inquiry form
  const [commodity, setCommodity] = useState('Soybean');
  const [qty, setQty] = useState(35);
  const [expectedPrice, setExpectedPrice] = useState(4950);
  const [notes, setNotes] = useState('Good FAQ quality, ready for pickup this week.');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    fetch(`/api/buyers?commodity=${encodeURIComponent(commodityFilter)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load verified buyers.');
        const data = (await res.json()) as { buyers: VerifiedBuyer[]; inquiries: BuyerInquiry[] };
        setBuyers(data.buyers || []);
        setInquiries(data.inquiries || []);
      })
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : 'Network error loading buyers.'),
      )
      .finally(() => setLoading(false));
  }, [commodityFilter]);

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuyer || submitting) return;
    setErrorMsg(null);
    if (
      !Number.isFinite(qty) ||
      qty <= 0 ||
      !Number.isFinite(expectedPrice) ||
      expectedPrice <= 0
    ) {
      setErrorMsg('Quantity and expected price must both be positive numbers.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/buyers/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerId: selectedBuyer.id,
          commodity,
          quantityQuintals: qty,
          expectedPricePerQuintal: expectedPrice,
          notes,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(errBody.error?.message || 'Could not submit inquiry.');
      }
      const data = (await res.json()) as { inquiry: BuyerInquiry };
      setInquiries((prev) => [data.inquiry, ...prev]);
      setSelectedBuyer(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error submitting inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton rows={3} />
        <CardSkeleton rows={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="buyers-studio">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            Verified Buyer Directory & Direct Offers
          </h1>
          <p className="text-sm opacity-75">
            Connect directly with audited processors, exporters, and FPO aggregators — zero hidden
            middlemen.
          </p>
        </div>

        <label className="text-xs font-bold">
          Filter Commodity
          <select
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="mt-1 block h-11 rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
          >
            <option value="All">All Commodities</option>
            {DEMO_COMMODITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {buyers.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center text-sm opacity-80">
          No verified bulk buyers currently match <strong>{commodityFilter}</strong>. Reset to{' '}
          <button
            type="button"
            onClick={() => setCommodityFilter('All')}
            className="font-bold text-agri-600 underline dark:text-agri-300"
          >
            All Commodities
          </button>
          .
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {buyers.map((buyer) => (
            <div
              key={buyer.id}
              data-testid={`buyer-card-${buyer.id}`}
              className="glass-card flex flex-col justify-between rounded-3xl p-5 space-y-4"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-extrabold">{buyer.businessName}</h3>
                      {buyer.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-agri-500/40 bg-agri-500/15 px-2.5 py-0.5 text-[11px] font-bold text-agri-600 dark:text-agri-300">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs opacity-75">
                      <Building2 className="mr-1 inline h-3.5 w-3.5" />
                      {buyer.buyerType} • {buyer.district}, {buyer.state}
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-harvest-500">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {buyer.rating}
                    </span>
                    <p className="opacity-70">{buyer.completedTrades} trades</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {buyer.commodities.map((c) => (
                    <span
                      key={c}
                      className="rounded-lg bg-agri-500/10 px-2.5 py-1 text-xs font-semibold"
                    >
                      {c}
                    </span>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-agri-500/10 p-3 text-xs">
                  <div>
                    <p className="opacity-70">Min Lot Size</p>
                    <p className="font-bold">{buyer.minLotQuintals} Quintals</p>
                  </div>
                  <div>
                    <p className="opacity-70">Indicative Range</p>
                    <p className="font-bold text-harvest-500">
                      ₹{buyer.indicativePriceRange.min}–₹{buyer.indicativePriceRange.max}/Q
                    </p>
                  </div>
                  <div className="col-span-2 pt-1">
                    <p className="opacity-70">Payment Terms</p>
                    <p className="font-semibold">{buyer.paymentTerms}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-agri-500/15 pt-3">
                <button
                  type="button"
                  onClick={() => setCriteriaBuyer(buyer)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-agri-600 hover:underline dark:text-agri-300"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Verification Criteria ({buyer.verificationCriteria.length})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedBuyer(buyer);
                    setCommodity(buyer.commodities[0] || 'Soybean');
                    setExpectedPrice(buyer.indicativePriceRange.min);
                  }}
                  data-testid={`inquire-buyer-${buyer.id}`}
                  className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-4 py-2 text-xs font-extrabold text-agri-950 shadow"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Inquiry / Offer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Verification criteria modal */}
      {criteriaBuyer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="glass-card max-w-md rounded-3xl p-6 space-y-4">
            <h3 className="font-display text-lg font-extrabold">
              Verification Criteria: {criteriaBuyer.businessName}
            </h3>
            <ul className="space-y-2 text-sm">
              {criteriaBuyer.verificationCriteria.map((crit) => (
                <li key={crit} className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-agri-500" />
                  <span>{crit}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setCriteriaBuyer(null)}
              className="touch-target w-full rounded-xl bg-agri-600 py-2.5 text-sm font-bold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Send inquiry modal */}
      {selectedBuyer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSendInquiry}
            className="glass-card w-full max-w-md rounded-3xl p-6 space-y-4"
            data-testid="buyer-inquiry-modal"
          >
            <h3 className="font-display text-lg font-extrabold">
              Send Offer Inquiry to {selectedBuyer.businessName}
            </h3>

            <label className="block text-xs font-semibold">
              Commodity
              <select
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
              >
                {selectedBuyer.commodities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold">
                Quantity (Quintals)
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value) || 1)}
                  className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
                />
              </label>
              <label className="block text-xs font-semibold">
                Target Price (₹/Q)
                <input
                  type="number"
                  min={100}
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(Number(e.target.value) || 1000)}
                  className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-sm dark:bg-agri-950/70"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              Lot Quality & Pickup Notes
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-white/80 p-3 text-sm dark:bg-agri-950/70"
              />
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedBuyer(null)}
                className="touch-target flex-1 rounded-xl border border-agri-500/30 py-2.5 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="submit-inquiry-btn"
                className="touch-target flex-1 rounded-xl bg-harvest-500 py-2.5 text-sm font-extrabold text-agri-950"
              >
                {submitting ? 'Sending…' : 'Send Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Buyer Responses */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent Inquiries & Buyer Responses</h2>
          <Link
            href="/dashboard/orders"
            className="text-xs font-bold text-harvest-500 hover:underline"
          >
            Track in Orders →
          </Link>
        </div>

        <div className="space-y-3">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              data-testid={`inquiry-row-${inq.id}`}
              className="rounded-2xl border border-agri-500/20 bg-agri-500/5 p-4 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">
                  {inq.buyerName} • {inq.quantityQuintals} Q {inq.commodity}
                </p>
                <span className="rounded-full bg-harvest-500/20 px-3 py-0.5 text-xs font-bold text-harvest-600 dark:text-harvest-300">
                  {inq.status}
                </span>
              </div>
              <p className="mt-1 text-xs opacity-80">Your note: {inq.notes}</p>
              <p className="mt-2 rounded-xl bg-agri-500/15 px-3 py-2 text-xs font-semibold text-agri-700 dark:text-agri-200">
                {inq.buyerResponse}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
