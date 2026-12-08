'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, MapPin, Plus, Search, Send, ShoppingBag, Trash2 } from 'lucide-react';
import { DEMO_COMMODITIES, DEMO_STATES } from '@/lib/data/seed';
import { useApp } from '@/components/providers/AppProvider';
import { CardSkeleton } from '@/components/shared/Skeletons';
import type { CropListing, MarketplaceInquiry } from '@/types';

export function MarketplaceStudio() {
  const { user } = useApp();
  const [listings, setListings] = useState<CropListing[]>([]);
  const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Filters
  const [commodityFilter, setCommodityFilter] = useState('All');
  const [stateFilter, setStateFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Create Listing modal/drawer state
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [commodity, setCommodity] = useState<string>('Onion');
  const [variety, setVariety] = useState('Red Nashik 55mm+');
  const [grade, setGrade] = useState('Grade A');
  const [quantityQuintals, setQuantityQuintals] = useState('35');
  const [expectedPrice, setExpectedPrice] = useState('2560');
  const [stateName, setStateName] = useState<string>(user?.state || DEMO_STATES[0]);
  const [district, setDistrict] = useState(user?.district || 'Nashik');
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState('Cleaned & graded farm-gate lot ready for dispatch.');

  // Inquiry Modal state
  const [selectedListing, setSelectedListing] = useState<CropListing | null>(null);
  const [offerQty, setOfferQty] = useState('25');
  const [offerPrice, setOfferPrice] = useState('2520');
  const [offerMsg, setOfferMsg] = useState(
    'Ready to inspect sample & settle via digital weighment + RTGS.',
  );

  const loadListings = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams();
      if (commodityFilter !== 'All') qs.set('commodity', commodityFilter);
      if (stateFilter !== 'All') qs.set('state', stateFilter);
      if (searchQuery.trim()) qs.set('search', searchQuery.trim());
      if (maxPrice && Number(maxPrice) > 0) qs.set('maxPrice', maxPrice);

      const res = await fetch(`/api/listings?${qs.toString()}`);
      if (!res.ok) throw new Error('Could not load marketplace listings.');
      const data = (await res.json()) as {
        listings: CropListing[];
        inquiries: MarketplaceInquiry[];
      };
      setListings(data.listings || []);
      setInquiries(data.inquiries || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error loading marketplace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commodityFilter, stateFilter]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 250_000) {
      setErrorMsg('Please select a crop photo under 250 KB for fast rural upload.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const qty = Number(quantityQuintals);
    const price = Number(expectedPrice);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
      setErrorMsg('Quantity and expected price must be positive numbers.');
      return;
    }

    setSubmitting(true);
    try {
      const readyDate = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity,
          variety: variety.trim() || 'FAQ Standard',
          grade: grade.trim() || 'FAQ',
          quantityQuintals: qty,
          expectedPricePerQuintal: price,
          state: stateName,
          district: district.trim() || 'Nashik',
          harvestReadyDate: readyDate,
          photoUrl: photoPreview,
          notes: notes.trim(),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(body.error?.message || 'Failed to publish crop listing.');
      }
      const data = (await res.json()) as { listing: CropListing };
      setListings((prev) => [data.listing, ...prev]);
      setShowCreate(false);
      setPhotoPreview(undefined);
      setStatusMsg(`Published listing ${data.listing.id}: ${data.listing.commodity} (${qty} Q).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error publishing listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteListing = async (id: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(body.error?.message || 'Cannot delete listing.');
      }
      setListings((prev) => prev.filter((l) => l.id !== id));
      setStatusMsg(`Removed listing ${id}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error deleting listing.');
    }
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing || submitting) return;
    setErrorMsg(null);

    const qty = Number(offerQty);
    const price = Number(offerPrice);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
      setErrorMsg('Enter valid positive offer quantity & price.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/listings/${selectedListing.id}/inquire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantityQuintals: qty,
          offeredPricePerQuintal: price,
          message: offerMsg.trim(),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        throw new Error(body.error?.message || 'Failed to send purchase inquiry.');
      }
      const data = (await res.json()) as { inquiry: MarketplaceInquiry };
      setInquiries((prev) => [data.inquiry, ...prev]);
      setListings((prev) =>
        prev.map((l) =>
          l.id === selectedListing.id ? { ...l, inquiryCount: l.inquiryCount + 1 } : l,
        ),
      );
      setStatusMsg(
        `Purchase inquiry ${data.inquiry.id} sent to ${selectedListing.sellerName} (Pending Seller Acceptance — not yet a confirmed order).`,
      );
      setSelectedListing(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error submitting inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="marketplace-studio">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            Direct Farmer &amp; Buyer Produce Marketplace
          </h1>
          <p className="text-sm opacity-75">
            Farmers list graded lots with photos; verified buyers search by state/price &amp; submit
            transparent purchase inquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          data-testid="toggle-create-listing-btn"
          className="touch-target inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-agri-600 to-harvest-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showCreate ? 'Close Listing Form' : 'List My Produce'}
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

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-agri-500/40 bg-agri-500/15 px-4 py-3 text-xs font-semibold text-agri-700 dark:text-agri-300"
        >
          {statusMsg}
        </div>
      )}

      {/* Create Listing Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateListing}
          data-testid="create-listing-form"
          className="glass-card space-y-4 rounded-3xl border border-harvest-500/40 p-6"
        >
          <h2 className="font-display text-lg font-bold">Publish Farmer Crop Listing</h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold">
              Commodity
              <select
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                data-testid="listing-commodity-select"
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              >
                {DEMO_COMMODITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold">
              Variety
              <input
                required
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              />
            </label>

            <label className="text-xs font-semibold">
              Quantity (Quintals)
              <input
                type="number"
                required
                min={1}
                value={quantityQuintals}
                onChange={(e) => setQuantityQuintals(e.target.value)}
                data-testid="listing-qty-input"
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              />
            </label>

            <label className="text-xs font-semibold">
              Expected Price (₹ / Quintal)
              <input
                type="number"
                required
                min={100}
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                data-testid="listing-price-input"
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              />
            </label>

            <label className="text-xs font-semibold">
              Grade
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              >
                <option value="Grade A">Grade A</option>
                <option value="FAQ">FAQ (Fair Average Quality)</option>
                <option value="Export Grade">Export Grade</option>
              </select>
            </label>

            <label className="text-xs font-semibold">
              State
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              >
                {DEMO_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-semibold">
              District / Taluka
              <input
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
              />
            </label>

            <label className="text-xs font-semibold">
              Crop Photo (optional, &lt;250 KB)
              <span className="mt-1 flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-agri-500/40 px-3 text-xs">
                <ImagePlus className="h-4 w-4 text-agri-500" aria-hidden="true" />
                <span>{photoPreview ? 'Photo Attached' : 'Upload JPEG/PNG'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </span>
            </label>
          </div>

          <label className="block text-xs font-semibold">
            Lot Notes (moisture, packing, weighment)
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            data-testid="publish-listing-btn"
            className="touch-target rounded-2xl bg-agri-600 px-6 py-3 text-sm font-extrabold text-white shadow disabled:opacity-60"
          >
            {submitting ? 'Publishing…' : 'Publish Crop Lot to Marketplace'}
          </button>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="glass-card grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs font-semibold lg:col-span-2">
          Search Crop / Variety / District
          <div className="relative mt-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. Nashik, Sharbati, JS-9560…"
              className="h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] pl-9 pr-3 text-sm"
            />
          </div>
        </label>

        <label className="text-xs font-semibold">
          Commodity
          <select
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="All">All Commodities</option>
            {DEMO_COMMODITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-semibold">
          State
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
          >
            <option value="All">All States</option>
            {DEMO_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-end gap-2">
          <label className="flex-1 text-xs font-semibold">
            Max ₹/Q
            <input
              type="number"
              min={0}
              placeholder="Any"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => void loadListings()}
            className="touch-target rounded-xl bg-agri-600 px-4 py-2.5 text-xs font-bold text-white"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton rows={4} />
          <CardSkeleton rows={4} />
        </div>
      ) : listings.length === 0 ? (
        <div className="glass-card rounded-3xl p-8 text-center text-sm opacity-80">
          No crop listings match your current filter. Click{' '}
          <button
            type="button"
            onClick={() => {
              setCommodityFilter('All');
              setStateFilter('All');
              setSearchQuery('');
              setMaxPrice('');
            }}
            className="font-bold text-agri-600 underline dark:text-agri-300"
          >
            Reset Filters
          </button>
          .
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {listings.map((item) => {
            const canDelete =
              item.sellerUid === user?.uid || user?.role === 'admin' || user?.role === 'fpo';
            return (
              <article
                key={item.id}
                data-testid={`listing-card-${item.id}`}
                className="glass-card flex flex-col justify-between overflow-hidden rounded-3xl"
              >
                {item.photoUrl && (
                  <Image
                    src={item.photoUrl}
                    alt={`${item.commodity} by ${item.sellerName}`}
                    width={640}
                    height={320}
                    unoptimized
                    className="h-44 w-full object-cover"
                  />
                )}
                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-agri-500/15 px-2.5 py-0.5 text-[11px] font-bold text-agri-700 dark:text-agri-300">
                        <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                        {item.id} • {item.grade}
                      </span>
                      <span className="text-xs opacity-75">
                        {item.inquiryCount} buyer inquir{item.inquiryCount === 1 ? 'y' : 'ies'}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-xl font-extrabold">
                      {item.commodity} — {item.variety}
                    </h2>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs opacity-80">
                      <MapPin className="h-3.5 w-3.5 text-harvest-500" aria-hidden="true" />
                      {item.sellerName} • {item.district}, {item.state}
                    </p>
                    <p className="mt-2 text-xs opacity-80">{item.notes}</p>
                  </div>

                  <div className="space-y-3 border-t border-agri-500/15 pt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold">
                        Lot: <strong>{item.quantityQuintals} Quintals</strong>
                      </span>
                      <span className="font-display text-lg font-extrabold text-harvest-600 dark:text-harvest-400">
                        ₹{item.expectedPricePerQuintal.toLocaleString('en-IN')}/Q
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedListing(item);
                          setOfferQty(String(Math.min(25, item.quantityQuintals)));
                          setOfferPrice(String(item.expectedPricePerQuintal));
                        }}
                        data-testid={`inquire-listing-${item.id}`}
                        className="touch-target inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-harvest-500 to-saffron-500 px-4 py-2 text-xs font-extrabold text-agri-950 shadow"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Submit Purchase Inquiry
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteListing(item.id)}
                          aria-label={`Delete listing ${item.id}`}
                          data-testid={`delete-listing-${item.id}`}
                          className="touch-target rounded-xl border border-rose-500/35 px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recent Marketplace Inquiries (Explicitly Distinct from Confirmed Purchases) */}
      <div className="glass-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-bold">
          Recent Marketplace Inquiries (Pending Negotiation — Distinct from Confirmed Orders)
        </h2>
        <div className="mt-3 space-y-2">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-agri-500/10 px-4 py-3 text-xs"
            >
              <div>
                <p className="font-bold">
                  {inq.buyerName} &rarr; {inq.sellerName} ({inq.commodity}, {inq.quantityQuintals}{' '}
                  Q)
                </p>
                <p className="opacity-75">{inq.message}</p>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-harvest-500/20 px-2.5 py-0.5 text-[11px] font-bold text-harvest-700 dark:text-harvest-300">
                  {inq.status}
                </span>
                <p className="mt-1 font-bold">
                  Offer ₹{inq.offeredPricePerQuintal.toLocaleString('en-IN')}/Q
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Purchase Inquiry Modal */}
      {selectedListing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSendInquiry}
            data-testid="listing-inquiry-modal"
            className="glass-card w-full max-w-md space-y-4 rounded-3xl p-6"
          >
            <h3 className="font-display text-lg font-extrabold">
              Submit Purchase Inquiry — {selectedListing.commodity}
            </h3>
            <p className="text-xs opacity-75">
              Seller: {selectedListing.sellerName} ({selectedListing.district},{' '}
              {selectedListing.state})
            </p>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold">
                Quantity (Quintals)
                <input
                  type="number"
                  required
                  min={1}
                  max={selectedListing.quantityQuintals}
                  value={offerQty}
                  onChange={(e) => setOfferQty(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
                />
              </label>
              <label className="text-xs font-semibold">
                Offered Price (₹/Q)
                <input
                  type="number"
                  required
                  min={100}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] px-3 text-sm"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              Buyer Message / Pickup Terms
              <textarea
                rows={2}
                value={offerMsg}
                onChange={(e) => setOfferMsg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-agri-500/30 bg-[var(--bg-primary)] p-2.5 text-xs"
              />
            </label>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                className="touch-target flex-1 rounded-xl border border-agri-500/30 py-2.5 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                data-testid="submit-listing-inquiry-btn"
                className="touch-target flex-1 rounded-xl bg-harvest-500 py-2.5 text-xs font-extrabold text-agri-950"
              >
                {submitting ? 'Sending…' : 'Send Purchase Inquiry'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
