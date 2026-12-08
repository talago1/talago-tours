'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import TourDeleteWorkflowModal from '@/components/admin/TourDeleteWorkflowModal';
import {
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
  Clock,
  Eye,
  Star,
  MapPin,
  Image as ImageIcon,
  Check,
  AlertCircle,
  Flame,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Tour {
  id: string;
  slug: string;
  type: string;
  category: string | null;
  adultPrice: number;
  basePriceUSD: number;
  status: string;
  translations: unknown;
  coverImage: string | null;
  destinationId: string;
  zoneId?: string;
  maxCapacity: number;
  durationHours: number;
  destination: { name: string };
  isFeatured?: boolean;
  isBestSeller?: boolean;
  allowDeposit?: boolean;
  depositPercentage?: number;
  allowPayAtLocation?: boolean;
  pickupTime?: string;
  pickupTimes?: string[];
  pickupDescription?: string;
  whatToBring?: string;
  cancellationPolicy?: string;
  hotelPickupIncluded?: boolean;
  childPrice?: number | null;
  childMinAge?: number | null;
  childMaxAge?: number | null;
  infantPrice?: number | null;
  infantMinAge?: number | null;
  infantMaxAge?: number | null;
  ageRestrictionsNotes?: string | null;
  cardExcerpt?: string;
  showExcerptOnCard?: boolean;
  ratingAverage?: number;
  ratingCount?: number;
  tourOptions?: Array<{ id: string; title?: string; name?: string; labels?: Record<string, string>; price: number; priceType?: string }> | null;
  // completeness-relevant extra fields passed from server
  galleryImages?: (string | null)[];
  itinerary?: unknown[];
  highlights?: string[];
  inclusions?: string[];
  safetyGuidelines?: string[];
}

// ---------------------------------------------------------------------------
// Catalog Completeness Scorer (mirrors audit_catalog_completeness.js logic)
// ---------------------------------------------------------------------------

interface CompletenessResult {
  score: number; // 0–100
  missing: string[];
}

function calcCompleteness(tour: Tour): CompletenessResult {
  const trans = (tour.translations as Record<string, Record<string, unknown>> | null) ?? {};
  const en = (trans.en ?? {}) as Record<string, unknown>;

  const gallery = ((tour.galleryImages ?? []) as (string | null)[]).filter(Boolean);
  const itinerary = Array.isArray(tour.itinerary) ? tour.itinerary : [];
  const pickupTimes = Array.isArray(tour.pickupTimes) ? tour.pickupTimes : [];
  const highlights = [
    ...(Array.isArray(tour.highlights) ? tour.highlights : []),
    ...(Array.isArray(en.highlights) ? en.highlights as unknown[] : []),
  ];
  const inclusions = [
    ...(Array.isArray(tour.inclusions) ? tour.inclusions : []),
    ...(Array.isArray(en.inclusions) ? en.inclusions as unknown[] : []),
  ];
  const safetyGuidelines = [
    ...(Array.isArray(tour.safetyGuidelines) ? tour.safetyGuidelines : []),
    ...(Array.isArray(en.safetyGuidelines) ? en.safetyGuidelines as unknown[] : []),
  ];

  const checks: { name: string; complete: boolean; weight: number }[] = [
    { name: 'Title & Slug', complete: Boolean(tour.slug?.trim() && (en.title as string | undefined)?.trim()), weight: 15 },
    { name: 'Destination', complete: Boolean(tour.zoneId || tour.destinationId), weight: 10 },
    { name: 'Cover Image', complete: Boolean(tour.coverImage?.trim()), weight: 15 },
    { name: 'Gallery (2+)', complete: gallery.length >= 2, weight: 5 },
    { name: 'Pricing & Capacity', complete: Boolean((tour.adultPrice > 0 || tour.basePriceUSD > 0) && tour.durationHours > 0 && tour.maxCapacity > 0), weight: 15 },
    { name: 'Highlights & Inclusions', complete: highlights.length >= 3 && inclusions.length >= 3, weight: 10 },
    { name: 'Itinerary / Timeline', complete: itinerary.length >= 2, weight: 10 },
    { name: 'Description', complete: Boolean((en.description as string | undefined)?.trim() && ((en.description as string).length ?? 0) > 80), weight: 10 },
    { name: 'Pickup & Logistics', complete: Boolean((tour.pickupTime?.trim() || pickupTimes.length > 0) && tour.hotelPickupIncluded !== undefined), weight: 5 },
    { name: 'SEO Metadata', complete: Boolean((en.seoTitle as string | undefined)?.trim() || (en.seoDescription as string | undefined)?.trim()), weight: 5 },
    { name: 'Cancellation Policy', complete: Boolean(tour.cancellationPolicy?.trim()), weight: 5 },
    { name: 'Safety Guidelines', complete: safetyGuidelines.length >= 2, weight: 5 },
  ];

  const totalWeight = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.filter(c => c.complete).reduce((s, c) => s + c.weight, 0);
  const score = Math.round((earned / totalWeight) * 100);
  const missing = checks.filter(c => !c.complete).map(c => c.name);

  return { score, missing };
}

interface AdminToursClientProps {
  initialTours: Tour[];
  destinations: { id: string; name: string }[];
  zones: { id: string; name: string }[];
}

// ---------------------------------------------------------------------------
// Carousel Images Component
// ---------------------------------------------------------------------------

function CarouselImages({
  images,
  isHovered,
  tourId,
}: {
  images: string[];
  isHovered: boolean;
  tourId: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!isHovered || images.length <= 1) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % images.length);
    }, 1200);
    return () => clearInterval(interval);
  }, [isHovered, images.length]);

  useEffect(() => {
    setIndex(0);
  }, [tourId]);

  if (images.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0EA5E9]/10 via-[#070F1E] to-[#EAB308]/10">
        <ImageIcon className="h-10 w-10 text-white/20" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {images.map((url, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4
        <img
          key={i}
          src={url}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            i === index ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? 'w-4 bg-[#00E5FF]' : 'w-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Live Preview Modal Component
// ---------------------------------------------------------------------------

function TourPreviewModal({
  tour,
  onClose,
  getTourTitle,
}: {
  tour: Tour;
  onClose: () => void;
  getTourTitle: (t: unknown) => string;
}) {
  const trans = tour.translations as Record<string, { description?: string }> | null;
  const description = trans?.en?.description ?? '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/10 bg-[#070F1E] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full border border-white/10 p-2 text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {tour.coverImage && (
          <div className="mb-6 aspect-video w-full overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4 */}
            <img src={tour.coverImage} alt="" className="h-full w-full object-cover" />
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#00E5FF]/10 px-3 py-1 text-xs font-bold text-[#00E5FF]">
              {tour.destination.name || 'Global'}
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">
              {tour.durationHours}h duration
            </span>
          </div>

          <h2 className="text-2xl font-black text-white">{getTourTitle(tour.translations)}</h2>

          <p className="text-sm leading-relaxed text-slate-300">
            {description || 'No description provided.'}
          </p>

          <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
            <div>
              <span className="text-xs text-slate-500">Category</span>
              <p className="font-bold text-white capitalize">{tour.category || tour.type}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Adult Price</span>
              <p className="font-bold text-[#00E5FF]">${tour.adultPrice.toFixed(0)}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Max Capacity</span>
              <p className="font-bold text-white">{tour.maxCapacity} pax</p>
            </div>
          </div>

          {tour.tourOptions && tour.tourOptions.length > 0 && (
            <div className="border-t border-white/10 pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">
                Tour Options & Upgrades ({tour.tourOptions.length})
              </span>
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {tour.tourOptions.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{opt.labels?.en || opt.title || opt.name || 'Option'}</p>
                      <p className="text-[10px] text-slate-400 capitalize">
                        {opt.priceType === 'per_person' ? 'Per Guest' : 'Per Booking'}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#00E5FF]">
                      {opt.price > 0 ? `+$${opt.price}` : 'Included'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <a
              href={`/admin/tours/${tour.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-5 py-2 text-xs font-black text-[#070F1E] hover:opacity-90 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Open in Unified Editor
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Client Component
// ---------------------------------------------------------------------------

export default function AdminToursClient({ initialTours, destinations }: AdminToursClientProps) {
  const router = useRouter();
  const [tours, setTours] = useState<Tour[]>(initialTours);
  const [search, setSearch] = useState('');
  const [selectedDestination, setSelectedDestination] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedVertical, setSelectedVertical] = useState<string>('ALL');
  const [previewTour, setPreviewTour] = useState<Tour | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null);
  const [deleteWorkflowTour, setDeleteWorkflowTour] = useState<{ id: string; title: string } | null>(null);

  useEffect(() => {
    setTours(initialTours);
  }, [initialTours]);

  function getTourTitle(tourTranslations: unknown): string {
    const value = tourTranslations as Record<string, { title?: string }> | null;
    return value?.en?.title ?? 'Untitled Experience';
  }

  async function handleToggleStatus(tour: Tour) {
    let newStatus: string;
    if (tour.status === 'ARCHIVED') {
      if (!confirm(`Restore "${getTourTitle(tour.translations)}" from ARCHIVED to ACTIVE?`)) return;
      newStatus = 'ACTIVE';
    } else if (tour.status === 'DRAFT') {
      if (!confirm(`Publish DRAFT tour "${getTourTitle(tour.translations)}" to ACTIVE status?`)) return;
      newStatus = 'ACTIVE';
    } else {
      newStatus = tour.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    }

    setTogglingStatusId(tour.id);
    try {
      const res = await fetch(`/api/admin/tours/${tour.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update tour status');
      }
      setTours((prev) =>
        prev.map((t) => (t.id === tour.id ? { ...t, status: newStatus } : t))
      );
    } catch (err: any) {
      alert(err?.message || 'Failed to update tour status');
    } finally {
      setTogglingStatusId(null);
    }
  }

  async function handleToggleFeatured(tour: Tour) {
    const newFeatured = !tour.isFeatured;
    try {
      const res = await fetch(`/api/admin/tours/${tour.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: newFeatured }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update featured state');
      }
      setTours((prev) =>
        prev.map((t) => (t.id === tour.id ? { ...t, isFeatured: newFeatured } : t))
      );
    } catch (err: any) {
      alert(err?.message || 'Failed to update featured state');
    }
  }

  async function handleToggleBestSeller(tour: Tour) {
    const newBestSeller = !tour.isBestSeller;
    try {
      const res = await fetch(`/api/admin/tours/${tour.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBestSeller: newBestSeller }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update best seller state');
      }
      setTours((prev) =>
        prev.map((t) => (t.id === tour.id ? { ...t, isBestSeller: newBestSeller } : t))
      );
    } catch (err: any) {
      alert(err?.message || 'Failed to update best seller state');
    }
  }

  function handleDelete(tourId: string, tourTitle?: string) {
    setDeleteWorkflowTour({
      id: tourId,
      title: tourTitle || 'Experience',
    });
  }

  const statusCounts = {
    ALL: tours.length,
    ACTIVE: tours.filter((t) => t.status === 'ACTIVE').length,
    INACTIVE: tours.filter((t) => t.status === 'INACTIVE').length,
    ARCHIVED: tours.filter((t) => t.status === 'ARCHIVED').length,
    DRAFT: tours.filter((t) => t.status === 'DRAFT').length,
  };

  const filtered = tours.filter((t) => {
    const matchesSearch =
      getTourTitle(t.translations).toLowerCase().includes(search.toLowerCase()) ||
      t.slug.toLowerCase().includes(search.toLowerCase());
    const matchesDest = selectedDestination === 'All' || t.destination.name === selectedDestination;
    const matchesStatus = selectedStatus === 'ALL' || t.status === selectedStatus;
    const matchesVertical =
      selectedVertical === 'ALL' || ((t as any).vertical || 'EXPERIENCE') === selectedVertical;
    return matchesSearch && matchesDest && matchesStatus && matchesVertical;
  });

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 py-5 text-[#F8FAFC] sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.28em] text-[#00E5FF]">Experience Studio</p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-white lg:text-6xl">Tour Command Library</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">
              Manage experiences, destinations, pricing architecture, and global catalog status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/admin/tours/new"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#00E5FF] to-cyan-400 px-6 py-3.5 text-sm font-black text-[#070F1E] transition-all duration-300 ease-in-out hover:opacity-95 hover:scale-[1.02] shadow-xl shadow-[#00E5FF]/20"
            >
              <Plus className="h-4 w-4" />
              Create Experience
            </a>
          </div>
        </div>

        {/* Filters */}
        <section className="mb-6 space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          {/* Vertical Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
            {[
              { id: 'ALL', label: 'All Inventory' },
              { id: 'EXPERIENCE', label: 'Experiences & Tours' },
              { id: 'STAY', label: 'Stays & Villas' },
              { id: 'TRANSFER', label: 'Transfers & Rides' },
              { id: 'SERVICE', label: 'Local Services' },
            ].map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVertical(v.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedVertical === v.id
                    ? 'bg-[#00E5FF] text-[#070F1E]'
                    : 'border border-white/10 bg-[#070F1E]/70 text-slate-300 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px_200px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search experiences by title or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-2xl border border-white/10 bg-[#070F1E]/70 pl-11 pr-4 py-3 text-white placeholder-slate-500 outline-none focus:border-[#00E5FF]"
              />
            </div>
            <select
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
              className="rounded-2xl border border-white/10 bg-[#070F1E]/70 px-4 py-3 text-sm font-bold text-slate-300 outline-none focus:border-[#00E5FF]"
            >
              <option value="All">All destinations</option>
              {destinations.map((dest) => (
                <option key={dest.id} value={dest.name}>
                  {dest.name}
                </option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-2xl border border-white/10 bg-[#070F1E]/70 px-4 py-3 text-sm font-bold text-slate-300 outline-none focus:border-[#00E5FF]"
            >
              <option value="ALL">All Statuses ({statusCounts.ALL})</option>
              <option value="ACTIVE">Active ({statusCounts.ACTIVE})</option>
              <option value="INACTIVE">Inactive ({statusCounts.INACTIVE})</option>
              <option value="ARCHIVED">Archived ({statusCounts.ARCHIVED})</option>
              {statusCounts.DRAFT > 0 && <option value="DRAFT">Draft ({statusCounts.DRAFT})</option>}
            </select>
          </div>

          {/* Quick status pill filters */}
          <div className="flex flex-wrap items-center gap-2 border-t border-white/5 pt-3">
            {(['ALL', 'ACTIVE', 'DRAFT', 'INACTIVE', 'ARCHIVED'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setSelectedStatus(statusKey)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  selectedStatus === statusKey
                    ? statusKey === 'ACTIVE'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : statusKey === 'DRAFT'
                      ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                      : statusKey === 'ARCHIVED'
                      ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
                      : statusKey === 'INACTIVE'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-[#00E5FF] text-slate-950 shadow-md shadow-[#00E5FF]/20'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {statusKey === 'ALL' ? 'All' : statusKey.charAt(0) + statusKey.slice(1).toLowerCase()} ({statusCounts[statusKey]})
              </button>
            ))}
          </div>
        </section>

        {/* Tours Card Grid */}
        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((tour) => {
            const gallery = ((tour.galleryImages ?? []) as (string | null)[]).filter(Boolean) as string[];
            const allImages = [tour.coverImage, ...gallery].filter((x): x is string => typeof x === 'string' && x.length > 0);
            const completeness = calcCompleteness(tour);

            return (
              <div
                key={tour.id}
                className="group relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] shadow-2xl shadow-black/20 transition-all duration-300 hover:-translate-y-1 hover:border-[#00E5FF]/40"
                onMouseEnter={() => setHoveredCardId(tour.id)}
                onMouseLeave={() => setHoveredCardId(null)}
              >
                {/* Image carousel */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/[0.02]">
                  <CarouselImages
                    images={allImages}
                    isHovered={hoveredCardId === tour.id}
                    tourId={tour.id}
                  />

                  {/* Category badge */}
                  <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#070F1E]/80 backdrop-blur-sm px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-300 border border-white/10">
                    <span className="capitalize">{tour.category || tour.type}</span>
                  </div>

                  {/* Status Toggle Badge */}
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(tour)}
                    disabled={togglingStatusId === tour.id}
                    title={
                      tour.status === 'ARCHIVED'
                        ? 'Click to restore archived tour to Active'
                        : tour.status === 'DRAFT'
                        ? 'Click to review and publish Draft to Active'
                        : 'Click to toggle Active / Inactive status'
                    }
                    className={`absolute right-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider transition-all backdrop-blur-sm ${
                      tour.status === 'ACTIVE'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30'
                        : tour.status === 'DRAFT'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30 hover:bg-sky-500/30'
                        : tour.status === 'ARCHIVED'
                        ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        tour.status === 'ACTIVE'
                          ? 'bg-emerald-400'
                          : tour.status === 'DRAFT'
                          ? 'bg-sky-400'
                          : tour.status === 'ARCHIVED'
                          ? 'bg-purple-400'
                          : 'bg-amber-400'
                      }`}
                    />
                    {tour.status}
                  </button>

                  {/* Featured on Homepage Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleFeatured(tour)}
                    title="Toggle Featured on Homepage"
                    className={`absolute left-3 bottom-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition-all backdrop-blur-sm ${
                      tour.isFeatured
                        ? 'bg-[#EAB308] text-[#070F1E] shadow-lg shadow-[#EAB308]/30 font-bold'
                        : 'bg-[#070F1E]/80 text-slate-400 hover:text-white border border-white/10'
                    }`}
                  >
                    <Star className={`h-3 w-3 ${tour.isFeatured ? 'fill-[#070F1E]' : ''}`} />
                    {tour.isFeatured ? 'Featured' : 'Feature'}
                  </button>

                  {/* Best Seller Badge Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleBestSeller(tour)}
                    title="Toggle Best Seller badge"
                    className={`absolute right-3 bottom-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition-all backdrop-blur-sm ${
                      tour.isBestSeller
                        ? 'bg-amber-500 text-[#070F1E] shadow-lg shadow-amber-500/30 font-bold'
                        : 'bg-[#070F1E]/80 text-slate-400 hover:text-white border border-white/10'
                    }`}
                  >
                    <Flame className={`h-3 w-3 ${tour.isBestSeller ? 'fill-[#070F1E]' : ''}`} />
                    {tour.isBestSeller ? 'Best Seller' : 'Badge'}
                  </button>
                </div>

                {/* Content */}
                <div className="p-5 flex flex-col justify-between min-h-[170px]">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                      <MapPin className="h-3 w-3 text-[#00E5FF]" />
                      <span>{tour.destination.name || 'Global Experience'}</span>
                      <span>•</span>
                      <span>{tour.durationHours}h</span>
                    </div>

                    <h3 className="line-clamp-2 text-base font-black text-white group-hover:text-[#00E5FF] transition-colors">
                      {getTourTitle(tour.translations)}
                    </h3>

                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-xs text-slate-400">From</span>
                      <span className="text-xl font-black text-white">${tour.adultPrice.toFixed(0)}</span>
                      <span className="text-xs text-slate-500 font-medium">/ person</span>
                    </div>

                    {/* Completeness badge */}
                    {(() => {
                      const { score, missing } = completeness;
                      const color = score >= 90
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                        : score >= 70
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                        : 'bg-red-500/15 text-red-400 border-red-500/25';
                      const dot = score >= 90 ? 'bg-emerald-400' : score >= 70 ? 'bg-amber-400' : 'bg-red-400';
                      const title = missing.length > 0
                        ? `Missing: ${missing.join(', ')}`
                        : 'Tour content is complete';
                      return (
                        <div
                          className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-black cursor-help ${color}`}
                          title={title}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                          {score}% complete
                          {missing.length > 0 && <span className="opacity-60">· {missing.length} missing</span>}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 border-t border-white/5 pt-4 mt-4">
                    <a
                      href={`/admin/tours/${tour.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/30 px-3.5 py-2.5 text-xs font-black text-[#00E5FF] transition-all hover:bg-[#00E5FF]/20 hover:scale-[1.02]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Experience
                    </a>
                    <button
                      type="button"
                      onClick={() => setPreviewTour(tour)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/10 px-3 py-2.5 text-xs font-black text-slate-300 transition-all hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tour.id, getTourTitle(tour.translations))}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-slate-400 transition-all hover:border-red-400/30 hover:text-red-400"
                      title="Delete experience"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {filtered.length === 0 && (
          <div className="mt-8 text-center py-20 border border-white/10 rounded-3xl bg-[#0B1528] px-6 shadow-2xl">
            <Sparkles className="mx-auto h-10 w-10 text-[#00E5FF] mb-3" />
            <h3 className="text-lg font-black text-white">Catalog Ready For Curation</h3>
            <p className="text-slate-400 text-xs max-w-md mx-auto mt-1 mb-6">
              The tour catalog is completely clean and reset. Use the AI Tour Builder to deliberately create, review, and publish your new verified experiences.
            </p>
            <a
              href="/admin/tours/new"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#00E5FF] to-cyan-400 px-6 py-3 text-xs font-black uppercase tracking-wider text-[#070F1E] shadow-xl shadow-[#00E5FF]/20 hover:scale-[1.02] transition"
            >
              <Plus className="h-4 w-4" />
              Create Experience with AI Builder
            </a>
          </div>
        )}
      </div>

      {/* Live Preview Modal */}
      {previewTour && (
        <TourPreviewModal
          tour={previewTour}
          onClose={() => setPreviewTour(null)}
          getTourTitle={getTourTitle}
        />
      )}

      {/* Delete / Replace Tour Workflow Modal */}
      {deleteWorkflowTour && (
        <TourDeleteWorkflowModal
          isOpen={Boolean(deleteWorkflowTour)}
          tourId={deleteWorkflowTour.id}
          tourTitle={deleteWorkflowTour.title}
          onClose={() => setDeleteWorkflowTour(null)}
          onSuccess={(msg) => {
            setTours((prev) => prev.filter((t) => t.id !== deleteWorkflowTour.id));
            setDeleteWorkflowTour(null);
            alert(msg);
          }}
        />
      )}
    </main>
  );
}
