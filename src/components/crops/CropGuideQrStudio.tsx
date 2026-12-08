'use client';

import { useEffect, useMemo, useState } from 'react';
import { Printer, QrCode, Search, Sprout } from 'lucide-react';
import {
  buildCropAsciiInfoCard,
  CROP_CATEGORIES,
  CROP_GUIDE_MONTHS,
  generateQrSvgMarkup,
  INDIA_CROPS,
  type CropCategory,
  type CropGuideItem,
} from '@/lib/domain/crop-guide';

function seasonDotColor(season: CropGuideItem['season']): string {
  if (season === 'Kharif') return 'bg-[#4f8f2a]';
  if (season === 'Rabi') return 'bg-[#2c6e8f]';
  if (season === 'Zaid') return 'bg-[#e07a1f]';
  return 'bg-[#c98a0b]';
}

export function CropGuideQrStudio({ compactHeading = false }: { compactHeading?: boolean }) {
  const currentMonth = new Date().getMonth();
  const activeSeason =
    currentMonth >= 5 && currentMonth <= 9
      ? 'Kharif'
      : currentMonth === 3 || currentMonth === 4
        ? 'Zaid'
        : 'Rabi';

  const [activeId, setActiveId] = useState<string>(INDIA_CROPS[0]!.id);
  const [categoryFilter, setCategoryFilter] = useState<CropCategory | 'All'>('All');
  const [inSeasonOnly, setInSeasonOnly] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [qrMode, setQrMode] = useState<'text' | 'link'>('text');
  const [hostedUrl, setHostedUrl] = useState('https://mandisetu.app/crop-guide');
  const [printReady, setPrintReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setHostedUrl(window.location.href.split('#')[0] || 'https://mandisetu.app/crop-guide');

    const syncFromHash = () => {
      const hashId = window.location.hash.replace(/^#/, '').toLowerCase();
      if (INDIA_CROPS.some((c) => c.id === hashId)) {
        setActiveId(hashId);
      }
    };
    const onBeforePrint = () => setPrintReady(true);

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('beforeprint', onBeforePrint);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('beforeprint', onBeforePrint);
    };
  }, []);

  const visibleCrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDIA_CROPS.filter((c) => {
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (
        inSeasonOnly &&
        !c.sowMonths.includes(currentMonth) &&
        !c.harvestMonths.includes(currentMonth)
      ) {
        return false;
      }
      if (
        regionFilter !== 'All' &&
        !c.majorStates.toLowerCase().includes(regionFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.local.toLowerCase().includes(q) ||
        c.majorStates.toLowerCase().includes(q) ||
        c.season.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, inSeasonOnly, currentMonth, regionFilter, searchQuery]);

  const crop = useMemo(
    () => INDIA_CROPS.find((c) => c.id === activeId) ?? INDIA_CROPS[0]!,
    [activeId],
  );

  const selectCrop = (id: string) => {
    setActiveId(id);
    if (typeof window !== 'undefined' && window.location.hash !== `#${id}`) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const qrPayload = useMemo(() => {
    if (qrMode === 'text') return buildCropAsciiInfoCard(crop, 'India');
    const cleanBase = (hostedUrl.trim() || 'https://mandisetu.app/crop-guide').split('#')[0];
    return `${cleanBase}#${crop.id}`;
  }, [crop, qrMode, hostedUrl]);

  const qrSvg = useMemo(() => generateQrSvgMarkup(qrPayload, 4), [qrPayload]);

  const printLabels = useMemo(() => {
    if (!printReady) return [];
    return INDIA_CROPS.map((c) => {
      const payload =
        qrMode === 'text'
          ? buildCropAsciiInfoCard(c, 'India')
          : `${(hostedUrl.trim() || 'https://mandisetu.app/crop-guide').split('#')[0]}#${c.id}`;
      return {
        ...c,
        svg: generateQrSvgMarkup(payload, 3),
      };
    });
  }, [printReady, qrMode, hostedUrl]);

  const handlePrintSheet = () => {
    setPrintReady(true);
    window.setTimeout(() => window.print(), 60);
  };

  return (
    <div className="space-y-6" data-testid="crop-guide-qr-studio">
      {/* Header + Print Sheet Button */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4f8f2a] text-white shadow">
            <Sprout className="h-6 w-6" />
          </span>
          <div>
            {compactHeading ? (
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                All-India Crop Guide ({INDIA_CROPS.length} Crops) &amp; QR Cards
              </h2>
            ) : (
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                All-India Crop Guide ({INDIA_CROPS.length} Crops) &amp; QR Cards
              </h1>
            )}
            <p className="text-sm opacity-80">
              Cereals, millets, pulses, oilseeds, cash crops, vegetables &amp; spices across India —
              scan QR to carry offline.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrintSheet}
          data-testid="print-qr-sheet-btn"
          className="touch-target inline-flex items-center gap-2 rounded-full bg-[#4a3426] px-5 py-2.5 text-sm font-bold text-white shadow hover:brightness-110"
        >
          <Printer className="h-4 w-4" />
          Print QR label sheet ({INDIA_CROPS.length})
        </button>
      </div>

      {/* Search + Category Filter + Season Legend */}
      <div className="print:hidden space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any crop, state, Hindi/Marathi name…"
              aria-label="Search crops of India"
              data-testid="crop-guide-search"
              className="h-11 w-full rounded-full border border-agri-500/30 bg-white/85 pl-10 pr-4 text-sm font-medium text-[#1d1611] dark:bg-agri-950/70 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold opacity-85">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4f8f2a]" /> Kharif
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2c6e8f]" /> Rabi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e07a1f]" /> Zaid
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#c98a0b]" /> Perennial
            </span>
          </div>
        </div>

        {/* Category, Current Month Season & Region Filter Pills */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Crop categories and seasonal filter"
        >
          <button
            type="button"
            onClick={() => setInSeasonOnly(!inSeasonOnly)}
            aria-pressed={inSeasonOnly}
            data-testid="filter-in-season-now"
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              inSeasonOnly
                ? 'border-[#2c6e8f] bg-[#2c6e8f] text-white shadow'
                : 'border-[#2c6e8f]/40 bg-[#2c6e8f]/10 text-[#1d4e68] dark:text-[#7ec6eb]'
            }`}
          >
            In Season Now ({CROP_GUIDE_MONTHS[currentMonth]} • {activeSeason})
          </button>
          <select
            aria-label="Filter crops by state or region"
            data-testid="crop-region-select"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="h-8 rounded-full border border-agri-500/30 bg-white/80 px-3 text-xs font-bold text-[#1d1611] dark:bg-agri-950/70 dark:text-white"
          >
            <option value="All">All Regions</option>
            <option value="Maharashtra">Maharashtra</option>
            <option value="MP">Madhya Pradesh</option>
            <option value="Punjab">Punjab</option>
            <option value="UP">Uttar Pradesh</option>
            <option value="Karnataka">Karnataka</option>
            <option value="Gujarat">Gujarat</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('All');
              setInSeasonOnly(false);
              setRegionFilter('All');
            }}
            aria-pressed={categoryFilter === 'All' && !inSeasonOnly && regionFilter === 'All'}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              categoryFilter === 'All' && !inSeasonOnly && regionFilter === 'All'
                ? 'border-[#4a3426] bg-[#4a3426] text-white'
                : 'border-agri-500/25 bg-white/60 text-[#1d1611] dark:bg-agri-950/60 dark:text-white'
            }`}
          >
            All ({INDIA_CROPS.length})
          </button>
          {CROP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              aria-pressed={categoryFilter === cat}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                categoryFilter === cat
                  ? 'border-[#4a3426] bg-[#4a3426] text-white'
                  : 'border-agri-500/25 bg-white/60 text-[#1d1611] dark:bg-agri-950/60 dark:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Crop Chips */}
        <div className="flex flex-wrap gap-2">
          {visibleCrops.map((item) => {
            const active = item.id === crop.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectCrop(item.id)}
                aria-pressed={active}
                data-testid={`crop-chip-${item.id}`}
                className={`touch-target inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${
                  active
                    ? 'border-[#4f8f2a] bg-[#4f8f2a] text-white shadow'
                    : 'border-agri-500/30 bg-white/80 text-[#1d1611] hover:bg-white dark:bg-agri-950/60 dark:text-white'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${seasonDotColor(item.season)} ${
                    active ? 'ring-2 ring-white' : ''
                  }`}
                />
                <span>{item.name}</span>
              </button>
            );
          })}
          {visibleCrops.length === 0 && (
            <p className="text-sm opacity-75">
              No matching crop found. Clear search to see all 24 crops.
            </p>
          )}
        </div>
      </div>

      {/* Facts Left + Sticky QR Right */}
      <div className="print:hidden grid items-start gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        {/* Facts Card */}
        <article className="glass-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-agri-500/20 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider opacity-90">
                {crop.category} • Major States: {crop.majorStates}
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{crop.name}</h2>
              <p className="text-lg font-bold text-[#2f6b18] dark:text-[#8bd154]">{crop.local}</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-agri-500/15 px-3.5 py-1 text-xs font-bold">
              <span className={`h-2.5 w-2.5 rounded-full ${seasonDotColor(crop.season)}`} />
              {crop.season}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['Sowing Window', crop.sowing],
              ['Duration', crop.duration],
              ['Soil & pH', crop.soil],
              ['Seed Rate & Spacing', crop.seed],
              ['Water Need', crop.water],
              ['Typical Yield', crop.yield],
              ['Harvest Sign', crop.harvestSign],
              ['Common Pests', crop.pests],
            ].map(([label, val]) => (
              <div key={label} className="rounded-2xl bg-agri-500/10 p-3.5">
                <span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">
                  {label}
                </span>
                <span className="mt-1 block text-sm font-semibold">{val}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border-l-4 border-[#4f8f2a] bg-agri-500/10 p-4 text-sm">
            <strong>Grower tip:</strong> {crop.tip}
          </div>

          {/* 12-Month Calendar */}
          <div className="border-t border-agri-500/20 pt-4">
            <p className="text-sm font-bold">12-Month Sowing &amp; Harvest Calendar</p>
            <div className="mt-1 mb-3 flex flex-wrap gap-4 text-xs opacity-80">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-4 rounded bg-[#4f8f2a]" /> Sowing (Solid Green)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-3 w-4 rounded"
                  style={{
                    background:
                      'repeating-linear-gradient(-45deg, #c98a0b, #c98a0b 3px, #f5d27a 3px, #f5d27a 6px)',
                  }}
                />{' '}
                Harvest (Striped Gold)
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {CROP_GUIDE_MONTHS.map((m, idx) => {
                const isSow = crop.sowMonths.includes(idx);
                const isHarvest = crop.harvestMonths.includes(idx);
                return (
                  <div
                    key={m}
                    style={
                      isHarvest && !isSow
                        ? {
                            background:
                              'repeating-linear-gradient(-45deg, #c98a0b, #c98a0b 6px, #e8b84b 6px, #e8b84b 12px)',
                            color: '#1f150f',
                          }
                        : undefined
                    }
                    className={`rounded-xl border p-2 text-center text-xs font-bold ${
                      isSow
                        ? 'border-[#4f8f2a] bg-[#4f8f2a] text-white'
                        : isHarvest
                          ? 'border-[#9e6b05]'
                          : 'border-agri-500/20 bg-agri-500/5'
                    }`}
                  >
                    <div>{m}</div>
                    <div className="mt-0.5 text-[10px]">
                      {isSow ? 'Sow' : isHarvest ? 'Harvest' : '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="rounded-xl border border-dashed border-[#2c6e8f] p-3 text-xs opacity-85">
            Note: Figures above are typical Indian regional ranges only. Confirm local varieties,
            spacing, and pest advice with your nearest <strong>Krishi Vigyan Kendra (KVK)</strong>{' '}
            or agriculture officer.
          </p>
        </article>

        {/* Sticky QR Card */}
        <aside className="glass-card rounded-3xl p-6 space-y-4 lg:sticky lg:top-20">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-[#4f8f2a]" />
            <h2 className="font-display text-xl font-extrabold">Phone QR Card</h2>
          </div>
          <p className="text-xs opacity-80">
            Scan with any phone camera to carry crop facts offline or open this crop directly.
          </p>

          <div className="grid grid-cols-2 gap-2" role="group" aria-label="QR code mode">
            <button
              type="button"
              onClick={() => setQrMode('text')}
              aria-pressed={qrMode === 'text'}
              data-testid="qr-mode-text-btn"
              className={`touch-target rounded-xl border px-3 py-2 text-xs font-bold transition ${
                qrMode === 'text'
                  ? 'border-[#2c6e8f] bg-[#2c6e8f] text-white'
                  : 'border-agri-500/25 bg-agri-500/10'
              }`}
            >
              Info card text
            </button>
            <button
              type="button"
              onClick={() => setQrMode('link')}
              aria-pressed={qrMode === 'link'}
              data-testid="qr-mode-link-btn"
              className={`touch-target rounded-xl border px-3 py-2 text-xs font-bold transition ${
                qrMode === 'link'
                  ? 'border-[#2c6e8f] bg-[#2c6e8f] text-white'
                  : 'border-agri-500/25 bg-agri-500/10'
              }`}
            >
              Link to page
            </button>
          </div>

          {qrMode === 'link' && (
            <label className="block text-xs font-bold">
              Hosted Page URL (encodes URL#cropid)
              <input
                type="url"
                value={hostedUrl}
                onChange={(e) => setHostedUrl(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-agri-500/30 bg-white/80 px-3 text-xs dark:bg-agri-950/70"
              />
            </label>
          )}

          {/* Always white box + dark modules even in dark mode */}
          <div
            role="img"
            aria-label={`Scannable QR code for ${crop.name}`}
            data-testid="qr-code-box"
            className="mx-auto flex w-fit items-center justify-center rounded-2xl bg-white p-4 text-[#111111] shadow-lg"
          >
            <div
              className="[&_svg]:h-52 [&_svg]:w-52"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          </div>

          <div className="flex justify-between text-xs opacity-80">
            <span>
              {qrMode === 'text'
                ? 'Offline ASCII card (no internet needed)'
                : 'Direct link (opens this crop on scan)'}
            </span>
            <strong data-testid="qr-payload-chars">
              {qrMode === 'text' ? `${qrPayload.length} / 400 chars` : `${qrPayload.length} chars`}
            </strong>
          </div>

          <pre
            data-testid="qr-payload-text"
            className="whitespace-pre-wrap break-words rounded-xl bg-agri-500/10 p-3 font-mono text-[11px]"
          >
            {qrPayload}
          </pre>
        </aside>
      </div>

      {/* Printable QR Label Sheet */}
      {printReady && (
        <section className="hidden print:block" aria-label="Printable QR label sheet">
          <h2 className="mb-4 text-xl font-extrabold text-black">
            MANDISETU All-India Crop Guide — QR Label Sheet ({INDIA_CROPS.length} Crops)
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {printLabels.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-black p-3 text-center text-black"
              >
                <div
                  className="mx-auto inline-block bg-white p-2 [&_svg]:h-32 [&_svg]:w-32"
                  dangerouslySetInnerHTML={{ __html: item.svg }}
                />
                <p className="mt-1 font-bold">{item.name}</p>
                <p className="text-sm">{item.local}</p>
                <p className="text-xs">
                  {item.season} • {item.category}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
