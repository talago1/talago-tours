'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ChevronLeft,
  Image as ImageIcon,
  Loader2,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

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
  const [galleryInput, setGalleryInput] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [highlightsText, setHighlightsText] = useState('');
  const [inclusionsText, setInclusionsText] = useState('');
  const [exclusionsText, setExclusionsText] = useState('');
  const [hotelPickupIncluded, setHotelPickupIncluded] = useState(true);
  const [allowPayAtLocation, setAllowPayAtLocation] = useState(true);
  const [verticalSpecs, setVerticalSpecs] = useState<Record<string, any>>({});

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

  const handleAddGalleryUrl = () => {
    const trimmed = galleryInput.trim();
    if (!trimmed) return;
    setGalleryImages((prev) => [...prev, trimmed]);
    setGalleryInput('');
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
          <h1 className="mt-2 text-3xl font-black text-white">Submit New Listing for Review</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create an Experience, Stay, Transfer, or Local Service in English. Our Admin team reviews and publishes approved listings globally.
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 shadow-2xl">
          {/* Vertical & Basic Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Marketplace Vertical *</label>
              <select
                value={vertical}
                onChange={(e) => {
                  setVertical(e.target.value as any);
                  setVerticalSpecs({});
                }}
                className="w-full rounded-xl border border-[#00E5FF]/30 bg-[#070F1E] px-4 py-3 text-sm font-bold text-[#00E5FF] outline-none focus:border-[#00E5FF]"
              >
                <option value="EXPERIENCE">Experience / Tour / Activity</option>
                <option value="STAY">Stay / Hotel / Villa / Apartment</option>
                <option value="TRANSFER">Transfer / Airport &amp; Private Ride</option>
                <option value="SERVICE">Local Service / VIP Concierge</option>
              </select>
            </div>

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

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">English Title *</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Private Sunset Yacht Charter with Snorkeling"
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Booking Mode</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'SHARED' | 'PRIVATE')}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              >
                <option value="SHARED">Shared Group</option>
                <option value="PRIVATE">Private / Exclusive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Boat Trip, Villa, Airport Transfer"
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* Adaptive Vertical Specs */}
          {vertical === 'STAY' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-[#00E5FF]/20 bg-[#00E5FF]/5 p-4">
              <input
                type="text"
                value={verticalSpecs.propertyType || ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, propertyType: e.target.value })}
                placeholder="Property Type (Villa, Hotel)"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                min={0}
                value={verticalSpecs.bedrooms ?? ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, bedrooms: Number(e.target.value) || 0 })}
                placeholder="Bedrooms"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={verticalSpecs.checkInOut || ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, checkInOut: e.target.value })}
                placeholder="Check-in / Check-out (15:00 / 11:00)"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
            </div>
          )}

          {vertical === 'TRANSFER' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-[#00E5FF]/20 bg-[#00E5FF]/5 p-4">
              <input
                type="text"
                value={verticalSpecs.routeFrom || ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, routeFrom: e.target.value })}
                placeholder="Pickup Airport / Area"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={verticalSpecs.routeTo || ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, routeTo: e.target.value })}
                placeholder="Drop-off Zone / City"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                min={0}
                value={verticalSpecs.maxLuggage ?? ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, maxLuggage: Number(e.target.value) || 0 })}
                placeholder="Max Luggage Bags"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
            </div>
          )}

          {vertical === 'SERVICE' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#00E5FF]/20 bg-[#00E5FF]/5 p-4">
              <input
                type="text"
                value={verticalSpecs.serviceType || ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, serviceType: e.target.value })}
                placeholder="Service Type (e.g. Photographer, VIP Concierge)"
                className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={verticalSpecs.billingBasis || ''}
                onChange={(e) => setVerticalSpecs({ ...verticalSpecs, billingBasis: e.target.value })}
                placeholder="Billing Basis (Per Session / Per Hour)"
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
              placeholder="Describe the full experience, stay amenities, or transfer service..."
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
            />
          </div>

          {/* Pricing & Capacity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Price (USD) *</label>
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
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Duration (Hours)</label>
              <input
                type="number"
                min={1}
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">Max Capacity</label>
              <input
                type="number"
                min={1}
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* Photos */}
          <div className="space-y-3 border-t border-white/10 pt-5">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[#00E5FF]" />
              Photos &amp; Media
            </h2>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Cover Image URL</label>
              <input
                type="url"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Gallery Image URLs</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={galleryInput}
                  onChange={(e) => setGalleryInput(e.target.value)}
                  placeholder="https://... (add additional photos)"
                  className="flex-1 rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                />
                <button
                  type="button"
                  onClick={handleAddGalleryUrl}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-4 py-2 text-xs font-bold text-[#00E5FF]"
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
              {galleryImages.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {galleryImages.map((url, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#070F1E] px-2.5 py-1 text-xs text-slate-300"
                    >
                      <span className="max-w-[180px] truncate">{url}</span>
                      <button
                        type="button"
                        onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Highlights / Inclusions / Exclusions */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-white/10 pt-5">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Highlights (one per line)</label>
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="Sunset views&#10;Small group"
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Included (one per line)</label>
              <textarea
                rows={3}
                value={inclusionsText}
                onChange={(e) => setInclusionsText(e.target.value)}
                placeholder="Hotel pickup&#10;Lunch & drinks"
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Excluded (one per line)</label>
              <textarea
                rows={3}
                value={exclusionsText}
                onChange={(e) => setExclusionsText(e.target.value)}
                placeholder="Personal expenses&#10;Gratuities"
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {/* Logistics Toggles */}
          <div className="flex flex-wrap gap-6 border-t border-white/10 pt-5 text-xs font-bold text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hotelPickupIncluded}
                onChange={(e) => setHotelPickupIncluded(e.target.checked)}
                className="h-4 w-4 accent-[#00E5FF]"
              />
              Hotel / Doorstep Pickup Included
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPayAtLocation}
                onChange={(e) => setAllowPayAtLocation(e.target.checked)}
                className="h-4 w-4 accent-[#00E5FF]"
              />
              Allow Pay on Arrival
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-5">
            <Link
              href="/supplier"
              className="rounded-full border border-white/15 px-5 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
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
