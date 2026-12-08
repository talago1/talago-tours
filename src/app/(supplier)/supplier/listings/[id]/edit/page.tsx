'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ChevronLeft, Image as ImageIcon, Loader2, Send, Trash2, UploadCloud } from 'lucide-react';
import {
  getVerticalLabels,
  STAY_AMENITY_GROUPS,
  STAY_PROPERTY_TYPES,
  TRANSFER_VEHICLE_CLASSES,
  TRANSFER_PERKS,
  SERVICE_CATEGORIES,
} from '@/lib/verticalConfig';

export default function EditSupplierListingPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [destinations, setDestinations] = useState<{ id: string; name: string; countryCode: string }[]>([]);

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

  useEffect(() => {
    fetch(`/api/supplier/listings/${id}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.listing) {
          setError('Listing not found or access denied.');
          return;
        }
        const l = data.listing;
        const en = l.translations?.en || {};
        setDestinations(data.destinations || []);
        setVertical(l.vertical || 'EXPERIENCE');
        setType(l.type || 'SHARED');
        setTitle(en.title || '');
        setDescription(en.description || '');
        setCategory(l.category || '');
        setDestinationId(l.destinationId || '');
        setBasePriceUSD(String(l.basePriceUSD || ''));
        setDurationHours(String(l.durationHours || 4));
        setMaxCapacity(String(l.maxCapacity || 10));
        setCoverImage(l.coverImage || '');
        setGalleryImages(Array.isArray(l.galleryImages) ? l.galleryImages : []);
        setHighlightsText(Array.isArray(l.highlights) ? l.highlights.join('\n') : '');
        setInclusionsText(Array.isArray(l.inclusions) ? l.inclusions.join('\n') : '');
        setExclusionsText(Array.isArray(l.exclusions) ? l.exclusions.join('\n') : '');
        setHotelPickupIncluded(Boolean(l.hotelPickupIncluded));
        setAllowPayAtLocation(Boolean(l.allowPayAtLocation));
        setVerticalSpecs((l.verticalSpecs as Record<string, any>) || {});
      })
      .finally(() => setLoading(false));
  }, [id]);

  const labels = getVerticalLabels(vertical);
  const splitLines = (txt: string) => txt.split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean);

  const handleFileUpload = async (files: FileList | null, target: 'cover' | 'gallery') => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append('files', f));
      const res = await fetch('/api/supplier/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (res.ok && Array.isArray(data.urls) && data.urls.length > 0) {
        if (target === 'cover') setCoverImage(data.urls[0]);
        else setGalleryImages((prev) => [...prev, ...data.urls]);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/supplier/listings/${id}`, {
        method: 'PATCH',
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
      if (!res.ok) setError(data.error || 'Failed to update');
      else router.push('/supplier?updated=1');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#070F1E]">
        <Loader2 className="h-8 w-8 animate-spin text-[#00E5FF]" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-5 py-10 text-[#F8FAFC] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/supplier" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-[#00E5FF]">
          <ChevronLeft className="h-4 w-4" /> Back to Supplier Dashboard
        </Link>
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">Edit Listing (Re-submits for Review)</p>
          <h1 className="mt-2 text-3xl font-black text-white">Edit {labels.entityNoun}</h1>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" /> <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6 rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 shadow-2xl">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['EXPERIENCE', 'STAY', 'TRANSFER', 'SERVICE'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVertical(v)}
                className={`rounded-xl border px-3 py-3 text-xs font-black transition ${
                  vertical === v ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]' : 'border-white/10 bg-[#070F1E] text-slate-400'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select required value={destinationId} onChange={(e) => setDestinationId(e.target.value)} className="rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white">
              <option value="">Select Destination...</option>
              {destinations.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.countryCode})</option>)}
            </select>
            <select value={type} onChange={(e) => setType(e.target.value as 'SHARED' | 'PRIVATE')} className="rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white">
              <option value="SHARED">Shared / Standard</option>
              <option value="PRIVATE">Private / Exclusive</option>
            </select>
            <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="English Title" className="sm:col-span-2 rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white" />
          </div>

          {vertical === 'STAY' && (
            <div className="space-y-3 rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <select value={verticalSpecs.propertyType || 'Villa'} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, propertyType: e.target.value })} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white">
                  {STAY_PROPERTY_TYPES.map((pt) => <option key={pt} value={pt}>{pt}</option>)}
                </select>
                <input type="number" min={0} value={verticalSpecs.bedrooms ?? 1} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, bedrooms: Number(e.target.value) || 0 })} placeholder="Bedrooms" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                <input type="number" min={1} step={0.5} value={verticalSpecs.bathrooms ?? 1} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, bathrooms: Number(e.target.value) || 1 })} placeholder="Bathrooms" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                <input type="number" min={0} value={verticalSpecs.cleaningFee ?? 0} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, cleaningFee: Number(e.target.value) || 0 })} placeholder="Cleaning Fee" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STAY_AMENITY_GROUPS.flatMap((g) => g.items).map((item) => {
                  const checked = Array.isArray(verticalSpecs.amenities) && verticalSpecs.amenities.includes(item.id);
                  return (
                    <label key={item.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070F1E] px-2.5 py-1.5 text-[11px] text-slate-200 cursor-pointer">
                      <input type="checkbox" checked={checked} onChange={(e) => {
                        const cur: string[] = Array.isArray(verticalSpecs.amenities) ? verticalSpecs.amenities : [];
                        setVerticalSpecs({ ...verticalSpecs, amenities: e.target.checked ? [...cur, item.id] : cur.filter((x) => x !== item.id) });
                      }} className="h-3.5 w-3.5 accent-[#00E5FF]" />
                      <span className="truncate">{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {vertical === 'TRANSFER' && (
            <div className="space-y-3 rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select value={verticalSpecs.vehicleClass || TRANSFER_VEHICLE_CLASSES[0]} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, vehicleClass: e.target.value })} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white">
                  {TRANSFER_VEHICLE_CLASSES.map((vc) => <option key={vc} value={vc}>{vc}</option>)}
                </select>
                <input type="text" value={verticalSpecs.routeFrom || ''} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, routeFrom: e.target.value })} placeholder="Route From" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
                <input type="text" value={verticalSpecs.routeTo || ''} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, routeTo: e.target.value })} placeholder="Route To" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TRANSFER_PERKS.map((perk) => {
                  const checked = Array.isArray(verticalSpecs.perks) && verticalSpecs.perks.includes(perk.id);
                  return (
                    <label key={perk.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#070F1E] px-2.5 py-1.5 text-[11px] text-slate-200 cursor-pointer">
                      <input type="checkbox" checked={checked} onChange={(e) => {
                        const cur: string[] = Array.isArray(verticalSpecs.perks) ? verticalSpecs.perks : [];
                        setVerticalSpecs({ ...verticalSpecs, perks: e.target.checked ? [...cur, perk.id] : cur.filter((x) => x !== perk.id) });
                      }} className="h-3.5 w-3.5 accent-[#00E5FF]" />
                      <span className="truncate">{perk.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {vertical === 'SERVICE' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/5 p-4">
              <select value={verticalSpecs.serviceType || SERVICE_CATEGORIES[0]} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, serviceType: e.target.value })} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white">
                {SERVICE_CATEGORIES.map((sc) => <option key={sc} value={sc}>{sc}</option>)}
              </select>
              <select value={verticalSpecs.billingBasis || 'Per Session'} onChange={(e) => setVerticalSpecs({ ...verticalSpecs, billingBasis: e.target.value })} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white">
                <option value="Per Hour">Per Hour</option>
                <option value="Per Session">Per Session</option>
                <option value="Per Day">Per Day</option>
                <option value="Flat Package">Flat Package</option>
              </select>
            </div>
          )}

          <textarea required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white" />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1">{labels.priceLabel}</label>
              <input required type="number" min={1} step="0.01" value={basePriceUSD} onChange={(e) => setBasePriceUSD(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1">{labels.durationLabel}</label>
              <input type="number" min={1} value={durationHours} onChange={(e) => setDurationHours(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1">{labels.capacityLabel}</label>
              <input type="number" min={1} value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-white/10 pt-5">
            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#00E5FF]/40 bg-[#070F1E] p-4 cursor-pointer">
              <UploadCloud className="h-5 w-5 text-[#00E5FF]" />
              <span className="text-xs font-bold text-white">{uploading ? 'Uploading...' : 'Replace Cover Photo'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleFileUpload(e.target.files, 'cover')} className="hidden" />
            </label>
            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-[#070F1E] p-4 cursor-pointer">
              <ImageIcon className="h-5 w-5 text-slate-300" />
              <span className="text-xs font-bold text-white">Add Gallery Photos</span>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => handleFileUpload(e.target.files, 'gallery')} className="hidden" />
            </label>
          </div>

          {coverImage && (
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#070F1E] p-2.5 text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4 */}
              <img src={coverImage} alt="Cover" className="h-12 w-16 rounded-lg object-cover" />
              <span className="flex-1 truncate text-slate-300">{coverImage}</span>
              <button type="button" onClick={() => setCoverImage('')} className="text-red-400 p-1"><Trash2 className="h-4 w-4" /></button>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
            <Link href="/supplier" className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-bold text-slate-300">Cancel</Link>
            <button type="submit" disabled={saving || uploading} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#E65200] px-7 py-3 text-xs font-black uppercase text-white">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Save &amp; Re-submit for Review
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
