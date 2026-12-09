'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ChevronLeft,
  Image as ImageIcon,
  Loader2,
  Send,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getVerticalLabels,
  STAY_AMENITY_GROUPS,
  STAY_PROPERTY_TYPES,
  TRANSFER_VEHICLE_CLASSES,
  TRANSFER_PERKS,
  SERVICE_CATEGORIES,
} from '@/lib/verticalConfig';

interface DestinationOption {
  id: string;
  name: string;
  countryCode: string;
}

export default function NewSupplierListingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [destinations, setDestinations] = useState<DestinationOption[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [vertical, setVertical] = useState<'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE'>('EXPERIENCE');
  const [type, setType] = useState<'SHARED' | 'PRIVATE'>('SHARED');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [description, setDescription] = useState('');
  const [basePriceUSD, setBasePriceUSD] = useState('');
  const [durationHours, setDurationHours] = useState('4');
  const [maxCapacity, setMaxCapacity] = useState('12');
  const [coverImage, setCoverImage] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [highlightsText, setHighlightsText] = useState('');
  const [inclusionsText, setInclusionsText] = useState('');
  const [exclusionsText, setExclusionsText] = useState('');
  const [hotelPickupIncluded, setHotelPickupIncluded] = useState(true);
  const [allowPayAtLocation, setAllowPayAtLocation] = useState(true);
  const [verticalSpecs, setVerticalSpecs] = useState<Record<string, any>>({});

  const labels = getVerticalLabels(vertical);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    fetch('/api/supplier/listings', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setHasProfile(Boolean(data.hasSupplierProfile));
          setDestinations(data.destinations || []);
        }
      })
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated]);

  const splitLines = (txt: string) =>
    txt
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleFileUpload = async (files: FileList | null, target: 'cover' | 'gallery') => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append('files', f));
      const res = await fetch('/api/supplier/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Upload failed.');
      } else if (Array.isArray(data.urls) && data.urls.length > 0) {
        if (target === 'cover') {
          setCoverImage(data.urls[0]);
          if (data.urls.length > 1) {
            setGalleryImages((prev) => [...prev, ...data.urls.slice(1)]);
          }
        } else {
          setGalleryImages((prev) => [...prev, ...data.urls]);
        }
      }
    } catch {
      setError('Image upload network error.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/supplier/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vertical,
          type,
          title,
          category: category || vertical,
          destinationId: destinationId || null,
          description,
          basePriceUSD: Number(basePriceUSD),
          durationHours: Number(durationHours) || 1,
          maxCapacity: Number(maxCapacity) || 10,
          coverImage: coverImage || null,
          galleryImages,
          highlights: splitLines(highlightsText),
          inclusions: splitLines(inclusionsText),
          exclusions: splitLines(exclusionsText),
          hotelPickupIncluded,
          allowPayAtLocation,
          verticalSpecs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit listing.');
      } else {
        router.push('/supplier?submitted=1');
      }
    } catch {
      setError('Network error submitting listing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#070F1E]">
        <Loader2 className="h-8 w-8 animate-spin text-[#00E5FF]" />
      </main>
    );
  }

  if (!isAuthenticated || !hasProfile) {
    return (
      <main className="min-h-[70vh] bg-[#070F1E] px-5 py-20 text-center text-white">
        <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#0B1528] p-8">
          <h1 className="text-2xl font-black">Supplier Account Required</h1>
          <p className="mt-2 text-sm text-slate-400">
            Please sign in and complete your Supplier Profile before submitting listings.
          </p>
          <Link
            href="/supplier"
            className="mt-6 inline-flex rounded-full bg-[#00E5FF] px-6 py-2.5 text-xs font-black uppercase text-[#070F1E]"
          >
            Go to Supplier Portal
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-5 py-10 text-[#F8FAFC] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/supplier"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-[#00E5FF]"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Supplier Dashboard
        </Link>

        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">
            Supplier Creation Studio (English)
          </p>
          <h1 className="mt-2 text-3xl font-black text-white">Submit {labels.entityNoun} for Review</h1>
          <p className="mt-1 text-sm text-slate-400">
            The form adapts automatically to your chosen vertical. Submissions enter Admin Review before publishing.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 shadow-2xl">
          {/* Vertical Switcher */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { key: 'EXPERIENCE', label: 'Experience / Tour' },
                { key: 'STAY', label: 'Stay / Villa / Hotel' },
                { key: 'TRANSFER', label: 'Transfer / Ride' },
                { key: 'SERVICE', label: 'Local Service' },
              ] as const
            ).map((v) => (
              <button
                key={v.key}
                type="button"
                onClick={() => {
                  setVertical(v.key);
                  setVerticalSpecs({});
                }}
                className={`rounded-xl border px-3 py-3 text-xs font-black transition ${
                  vertical === v.key
                    ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                    : 'border-white/10 bg-[#070F1E] text-slate-400 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Destination *</label>
              <select
                required
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              >
                <option value="">Select Destination...</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.countryCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Booking Mode</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'SHARED' | 'PRIVATE')}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              >
                <option value="SHARED">{vertical === 'STAY' ? 'Entire Place / Standard' : 'Shared Group'}</option>
                <option value="PRIVATE">{vertical === 'STAY' ? 'Exclusive VIP Villa' : 'Private / Exclusive'}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">English Title *</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  vertical === 'STAY'
                    ? 'e.g. Beachfront 3BR Pool Villa in Marina Town'
                    : vertical === 'TRANSFER'
                    ? 'e.g. Private VIP Van: International Airport (HRG) to Peninsula Bay'
                    : vertical === 'SERVICE'
                    ? 'e.g. Private Vacation Photographer (2-Hour Sunset Shoot)'
                    : 'e.g. Private Sunset Yacht Charter with Snorkeling'
                }
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* STAY-SPECIFIC STUDIO */}
          {vertical === 'STAY' && (
            <div className="space-y-4 rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-5">
              <p className="text-xs font-black uppercase tracking-wider text-[#00E5FF]">
                Stay Rooms, Fees &amp; Amenities
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Property Type</label>
                  <select
                    value={verticalSpecs.propertyType || 'Villa'}
                    onChange={(e) => setVerticalSpecs({ ...verticalSpecs, propertyType: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
                  >
                    {STAY_PROPERTY_TYPES.map((pt) => <option key={pt} value={pt}>{pt}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Bedrooms</label>
                  <input type="number" min={0} value={verticalSpecs.bedrooms ?? 1} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, bedrooms: Number(e.target.value) || 0 })} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Bathrooms</label>
                  <input type="number" min={1} step={0.5} value={verticalSpecs.bathrooms ?? 1} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, bathrooms: Number(e.target.value) || 1 })} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Cleaning Fee (USD)</label>
                  <input type="number" min={0} value={verticalSpecs.cleaningFee ?? 0} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, cleaningFee: Number(e.target.value) || 0 })} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                {STAY_AMENITY_GROUPS.flatMap((g) => g.items).map((item) => {
                  const checked = Array.isArray(verticalSpecs.amenities) && verticalSpecs.amenities.includes(item.id);
                  return (
                    <label key={item.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070F1E] px-2.5 py-1.5 text-[11px] text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const cur: string[] = Array.isArray(verticalSpecs.amenities) ? verticalSpecs.amenities : [];
                          const next = e.target.checked ? [...cur, item.id] : cur.filter((x) => x !== item.id);
                          setVerticalSpecs({ ...verticalSpecs, amenities: next });
                        }}
                        className="h-3.5 w-3.5 accent-[#00E5FF]"
                      />
                      <span className="truncate">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* TRANSFER-SPECIFIC STUDIO */}
          {vertical === 'TRANSFER' && (
            <div className="space-y-4 rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-5">
              <p className="text-xs font-black uppercase tracking-wider text-[#00E5FF]">
                Transfer Vehicle, Route &amp; Perks
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={verticalSpecs.vehicleClass || TRANSFER_VEHICLE_CLASSES[0]}
                  onChange={(e) => setVerticalSpecs({ ...verticalSpecs, vehicleClass: e.target.value })}
                  className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
                >
                  {TRANSFER_VEHICLE_CLASSES.map((vc) => <option key={vc} value={vc}>{vc}</option>)}
                </select>
                <input type="text" value={verticalSpecs.routeFrom || ''} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, routeFrom: e.target.value })} placeholder="Route From (e.g. HRG Airport)" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                <input type="text" value={verticalSpecs.routeTo || ''} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, routeTo: e.target.value })} placeholder="Route To (e.g. Marina Town)" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                <input type="number" min={0} value={verticalSpecs.maxLuggage ?? 3} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, maxLuggage: Number(e.target.value) || 0 })} placeholder="Max Luggage Bags" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                <input type="number" min={0} value={verticalSpecs.roundTripPrice ?? ''} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, roundTripPrice: Number(e.target.value) || 0 })} placeholder="Round-Trip Price (USD)" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TRANSFER_PERKS.map((perk) => {
                  const checked = Array.isArray(verticalSpecs.perks) && verticalSpecs.perks.includes(perk.id);
                  return (
                    <label key={perk.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070F1E] px-2.5 py-1.5 text-[11px] text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const cur: string[] = Array.isArray(verticalSpecs.perks) ? verticalSpecs.perks : [];
                          const next = e.target.checked ? [...cur, perk.id] : cur.filter((x) => x !== perk.id);
                          setVerticalSpecs({ ...verticalSpecs, perks: next });
                        }}
                        className="h-3.5 w-3.5 accent-[#00E5FF]"
                      />
                      <span className="truncate">{perk.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* SERVICE-SPECIFIC STUDIO */}
          {vertical === 'SERVICE' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-5">
              <select
                value={verticalSpecs.serviceType || SERVICE_CATEGORIES[0]}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, serviceType: e.target.value })}
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              >
                {SERVICE_CATEGORIES.map((sc) => <option key={sc} value={sc}>{sc}</option>)}
              </select>
              <select
                value={verticalSpecs.billingBasis || 'Per Session'}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, billingBasis: e.target.value })}
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              >
                <option value="Per Hour">Per Hour</option>
                <option value="Per Session">Per Session</option>
                <option value="Per Day">Per Day</option>
                <option value="Flat Package">Flat Package</option>
              </select>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Custom Tag (optional)"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">English Description *</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the experience, property, transfer service, or deliverables..."
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
            />
          </div>

          {/* Pricing & Capacity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">{labels.priceLabel}</label>
              <input
                required
                type="number"
                min={1}
                step="0.01"
                value={basePriceUSD}
                onChange={(e) => setBasePriceUSD(e.target.value)}
                placeholder="e.g. 65"
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">{labels.durationLabel}</label>
              <input
                type="number"
                min={1}
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">{labels.capacityLabel}</label>
              <input
                type="number"
                min={1}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* Direct File Upload Photos */}
          <div className="space-y-4 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#00E5FF]" />
                Direct Photo Upload (Supabase Storage)
              </h2>
              {uploading && <span className="text-xs font-bold text-[#00E5FF]">Uploading...</span>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#00E5FF]/40 bg-[#070F1E] p-5 text-center cursor-pointer hover:bg-[#00E5FF]/5 transition">
                <UploadCloud className="h-6 w-6 text-[#00E5FF]" />
                <span className="text-xs font-bold text-white">Upload Cover Photo</span>
                <span className="text-[11px] text-slate-400">JPEG, PNG, WebP up to 8MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleFileUpload(e.target.files, 'cover')}
                  className="hidden"
                />
              </label>

              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-[#070F1E] p-5 text-center cursor-pointer hover:border-[#00E5FF]/40 transition">
                <UploadCloud className="h-6 w-6 text-slate-300" />
                <span className="text-xs font-bold text-white">Upload Gallery Photos</span>
                <span className="text-[11px] text-slate-400">Select multiple images</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleFileUpload(e.target.files, 'gallery')}
                  className="hidden"
                />
              </label>
            </div>

            {coverImage && (
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#070F1E] p-2.5 text-xs">
                {/* eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4 */}
                <img src={coverImage} alt="Cover" className="h-12 w-16 rounded-lg object-cover" />
                <span className="flex-1 truncate text-slate-300">Cover: {coverImage}</span>
                <button type="button" onClick={() => setCoverImage('')} className="text-red-400 p-1"><Trash2 className="h-4 w-4" /></button>
              </div>
            )}

            {galleryImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {galleryImages.map((url, idx) => (
                  <div key={idx} className="relative group">
                    {/* eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4 */}
                    <img src={url} alt="" className="h-16 w-20 rounded-xl object-cover border border-white/10" />
                    <button
                      type="button"
                      onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-1.5 -right-1.5 rounded-full bg-red-600 p-1 text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Highlights / Inclusions / Exclusions */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-white/10 pt-5">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Highlights (one per line)</label>
              <textarea rows={3} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Included (one per line)</label>
              <textarea rows={3} value={inclusionsText} onChange={(e) => setInclusionsText(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Excluded (one per line)</label>
              <textarea rows={3} value={exclusionsText} onChange={(e) => setExclusionsText(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 border-t border-white/10 pt-5 text-xs font-bold text-slate-300">
            {vertical !== 'STAY' && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={hotelPickupIncluded} onChange={(e) => setHotelPickupIncluded(e.target.checked)} className="h-4 w-4 accent-[#00E5FF]" />
                Hotel / Doorstep Pickup Included
              </label>
            )}
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={allowPayAtLocation} onChange={(e) => setAllowPayAtLocation(e.target.checked)} className="h-4 w-4 accent-[#00E5FF]" />
              Allow Pay on Arrival
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-5">
            <Link href="/supplier" className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-bold text-slate-300 hover:text-white">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#E65200] px-7 py-3 text-xs font-black uppercase tracking-[0.18em] text-white shadow-lg shadow-[#FF5B00]/25 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit for Admin Review
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
