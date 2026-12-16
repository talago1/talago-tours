'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Compass,
  Car,
  Waves,
  Building2,
  Home,
  KeyRound,
  ArrowLeft,
  Sparkles,
  Loader2,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import UnifiedTourEditor from './UnifiedTourEditor';

interface OptionItem {
  id: string;
  name: string;
}

type StudioStep = 'PICKER' | 'EXPERIENCE_EDITOR' | 'STAY_EDITOR';
type StayPurpose = 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
type StayType = 'APARTMENT' | 'STUDIO' | 'ROOM' | 'HOTEL' | 'VILLA' | 'CHALET' | 'HOLIDAY_HOME';

export default function ProductStudioShell({
  zones,
  destinations,
}: {
  zones: OptionItem[];
  destinations: OptionItem[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<StudioStep>('PICKER');
  const [selectedExpLabel, setSelectedExpLabel] = useState<string>('Tour / Excursion');

  // Rich Stay Editor state
  const [stayPurpose, setStayPurpose] = useState<StayPurpose>('SHORT_TERM_STAY');
  const [stayType, setStayType] = useState<StayType>('VILLA');
  const [stayTitle, setStayTitle] = useState('');
  const [staySlug, setStaySlug] = useState('');
  const [stayDestinationId, setStayDestinationId] = useState(destinations[0]?.id || '');
  const [stayAddress, setStayAddress] = useState('');
  const [stayAddressVisibility, setStayAddressVisibility] = useState('CITY_ONLY');
  const [stayBedrooms, setStayBedrooms] = useState(2);
  const [stayBathrooms, setStayBathrooms] = useState(2);
  const [stayBeds, setStayBeds] = useState(2);
  const [stayMaxGuests, setStayMaxGuests] = useState(4);
  const [stayMinNights, setStayMinNights] = useState(1);
  const [stayPrice, setStayPrice] = useState('150');
  const [stayCoverImage, setStayCoverImage] = useState('');
  const [stayAmenities, setStayAmenities] = useState('WiFi, Air Conditioning, Private Pool, Sea View, Kitchen');
  const [stayHouseRules, setStayHouseRules] = useState('No smoking indoors\nCheck-in after 15:00\nQuiet hours after 23:00');
  const [stayCancellation, setStayCancellation] = useState('Free cancellation up to 48 hours before check-in.');
  const [stayDescription, setStayDescription] = useState('');
  const [staySummary, setStaySummary] = useState('');
  const [staySeoTitle, setStaySeoTitle] = useState('');
  const [staySeoDescription, setStaySeoDescription] = useState('');
  const [stayUnits, setStayUnits] = useState<Array<{ name: string; maxGuests: number; price: string }>>([
    { name: 'Main Unit', maxGuests: 4, price: '150' },
  ]);
  const [publishNow, setPublishNow] = useState(true);
  const [aiNotes, setAiNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const autoSlug = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  if (step === 'EXPERIENCE_EDITOR') {
    return (
      <div>
        <div className="border-b border-white/10 bg-[#0B1528] px-6 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep('PICKER')}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#00E5FF] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Change Product Type ({selectedExpLabel})
          </button>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Full Experience Creation Studio
          </span>
        </div>
        <UnifiedTourEditor zones={zones} destinations={destinations} />
      </div>
    );
  }

  if (step === 'STAY_EDITOR') {
    const handleAiStay = async () => {
      setAiLoading(true);
      setFeedback(null);
      try {
        const destName = destinations.find((d) => d.id === stayDestinationId)?.name;
        const res = await fetch('/api/ai/assist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assistant: 'STAY',
            purpose: stayPurpose,
            propertyType: stayType,
            destination: destName,
            rawNotes: aiNotes || stayDescription || stayTitle,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFeedback({ type: 'err', text: json.error || 'AI Stay Assistant failed' });
          return;
        }
        const d = json.draft || {};
        if (d.title && !stayTitle) {
          setStayTitle(d.title);
          if (!staySlug) setStaySlug(autoSlug(d.title));
        }
        if (d.summary) setStaySummary(d.summary);
        if (d.description) setStayDescription(d.description);
        if (Array.isArray(d.amenities)) setStayAmenities(d.amenities.join(', '));
        if (Array.isArray(d.houseRules)) setStayHouseRules(d.houseRules.join('\n'));
        if (d.seoTitle) setStaySeoTitle(d.seoTitle);
        if (d.seoDescription) setStaySeoDescription(d.seoDescription);
        setFeedback({ type: 'ok', text: `AI Stay draft generated via ${json.providerUsed} (${json.modelUsed}).` });
      } catch {
        setFeedback({ type: 'err', text: 'Failed to reach AI Stay Assistant' });
      } finally {
        setAiLoading(false);
      }
    };

    const handleSaveStay = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      setFeedback(null);
      try {
        const res = await fetch('/api/admin/stays', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            purpose: stayPurpose,
            propertyType: stayType,
            title: stayTitle,
            slug: staySlug || autoSlug(stayTitle),
            destinationId: stayDestinationId || null,
            address: stayAddress || null,
            addressVisibility: stayAddressVisibility,
            bedrooms: stayBedrooms,
            bathrooms: stayBathrooms,
            beds: stayBeds,
            maxGuests: stayMaxGuests,
            minNights: stayMinNights,
            coverImage: stayCoverImage || null,
            nightlyPrice: stayPurpose === 'SHORT_TERM_STAY' ? stayPrice : null,
            monthlyPrice: stayPurpose === 'LONG_TERM_RENTAL' ? stayPrice : null,
            salePrice: stayPurpose === 'PROPERTY_FOR_SALE' ? stayPrice : null,
            amenities: stayAmenities.split(',').map((s) => s.trim()).filter(Boolean),
            houseRules: stayHouseRules.split('\n').map((s) => s.trim()).filter(Boolean),
            cancellationPolicyText: stayCancellation,
            summary: staySummary || null,
            description: stayDescription,
            seoTitle: staySeoTitle || null,
            seoDescription: staySeoDescription || null,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFeedback({ type: 'err', text: json.error || 'Failed to save Stay' });
          return;
        }
        if (publishNow && json.stay?.id) {
          await fetch(`/api/admin/stays/${json.stay.id}/approval`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetStatus: 'PUBLISHED' }),
          });
        }
        router.push('/admin/tours');
        router.refresh();
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="mx-auto max-w-5xl px-4 py-8 text-white">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <button
            type="button"
            onClick={() => setStep('PICKER')}
            className="inline-flex items-center gap-2 text-xs font-bold text-[#00E5FF] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Change Product Type
          </button>
          <span className="rounded-full bg-[#EAB308]/15 px-3 py-1 text-xs font-black text-[#EAB308]">
            {stayPurpose.replaceAll('_', ' ')} · {stayType}
          </span>
        </div>

        <div className="mb-6 rounded-2xl border border-[#00E5FF]/25 bg-[#0B1528] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#00E5FF]" />
              <span className="text-sm font-black">AI Stay &amp; Property Creation Assistant</span>
            </div>
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAiStay}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF]/15 px-4 py-2 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF]/25 disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Property Content &amp; SEO
            </button>
          </div>
          <textarea
            rows={2}
            value={aiNotes}
            onChange={(e) => setAiNotes(e.target.value)}
            placeholder="Paste property highlights, room setup, location notes, and house rules for AI Stay Creation..."
            className="mt-3 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white"
          />
        </div>

        {feedback && (
          <div
            className={`mb-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSaveStay} className="space-y-6 rounded-3xl border border-white/10 bg-[#0B1528] p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-300">Commercial Purpose</label>
              <select
                value={stayPurpose}
                onChange={(e) => setStayPurpose(e.target.value as StayPurpose)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              >
                <option value="SHORT_TERM_STAY">Short-Term Stay (Nightly)</option>
                <option value="LONG_TERM_RENTAL">Long-Term Rental (Monthly)</option>
                <option value="PROPERTY_FOR_SALE">Property for Sale (Enquiry Only)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Property Type</label>
              <select
                value={stayType}
                onChange={(e) => setStayType(e.target.value as StayType)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              >
                <option value="VILLA">Villa</option>
                <option value="HOTEL">Hotel</option>
                <option value="APARTMENT">Apartment</option>
                <option value="STUDIO">Studio</option>
                <option value="ROOM">Room</option>
                <option value="CHALET">Chalet</option>
                <option value="HOLIDAY_HOME">Holiday Home</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-300">Property Title *</label>
              <input
                required
                value={stayTitle}
                onChange={(e) => {
                  setStayTitle(e.target.value);
                  if (!staySlug) setStaySlug(autoSlug(e.target.value));
                }}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">URL Slug *</label>
              <input
                required
                value={staySlug}
                onChange={(e) => setStaySlug(autoSlug(e.target.value))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-300">Destination</label>
              <select
                value={stayDestinationId}
                onChange={(e) => setStayDestinationId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              >
                <option value="">Global / Any</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Street / Area Address</label>
              <input
                value={stayAddress}
                onChange={(e) => setStayAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Address Visibility</label>
              <select
                value={stayAddressVisibility}
                onChange={(e) => setStayAddressVisibility(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              >
                <option value="CITY_ONLY">City Only (Before Booking)</option>
                <option value="AREA">Neighborhood / Area</option>
                <option value="EXACT">Exact Location</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-5">
            <div>
              <label className="block text-xs font-bold text-slate-300">
                {stayType === 'HOTEL' ? 'Room Types' : 'Bedrooms'}
              </label>
              <input type="number" min={0} value={stayBedrooms} onChange={(e) => setStayBedrooms(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Bathrooms</label>
              <input type="number" min={1} value={stayBathrooms} onChange={(e) => setStayBathrooms(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Beds</label>
              <input type="number" min={1} value={stayBeds} onChange={(e) => setStayBeds(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Max Guests</label>
              <input type="number" min={1} value={stayMaxGuests} onChange={(e) => setStayMaxGuests(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">
                {stayPurpose === 'PROPERTY_FOR_SALE'
                  ? 'Sale Price (USD) *'
                  : stayPurpose === 'LONG_TERM_RENTAL'
                    ? 'Monthly Price (USD) *'
                    : 'Nightly Price (USD) *'}
              </label>
              <input required value={stayPrice} onChange={(e) => setStayPrice(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
          </div>

          {stayPurpose !== 'PROPERTY_FOR_SALE' && (
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-[#00E5FF]">
                  Rooms / Units Configuration (Double-Booking Protected)
                </span>
                <button
                  type="button"
                  onClick={() => setStayUnits((u) => [...u, { name: `Unit ${u.length + 1}`, maxGuests: stayMaxGuests, price: stayPrice }])}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold"
                >
                  <Plus className="h-3 w-3" /> Add Unit
                </button>
              </div>
              {stayUnits.map((u, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 items-center">
                  <input
                    value={u.name}
                    onChange={(e) => {
                      const next = [...stayUnits];
                      next[idx].name = e.target.value;
                      setStayUnits(next);
                    }}
                    placeholder="Unit / Room Name"
                    className="rounded-lg border border-white/10 bg-[#0B1528] px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={u.maxGuests}
                    onChange={(e) => {
                      const next = [...stayUnits];
                      next[idx].maxGuests = Number(e.target.value);
                      setStayUnits(next);
                    }}
                    placeholder="Max Guests"
                    className="rounded-lg border border-white/10 bg-[#0B1528] px-3 py-1.5 text-xs text-white"
                  />
                  <div className="flex gap-2">
                    <input
                      value={u.price}
                      onChange={(e) => {
                        const next = [...stayUnits];
                        next[idx].price = e.target.value;
                        setStayUnits(next);
                      }}
                      placeholder="Price (USD)"
                      className="flex-1 rounded-lg border border-white/10 bg-[#0B1528] px-3 py-1.5 text-xs text-white"
                    />
                    {stayUnits.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setStayUnits((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg bg-rose-500/20 p-1.5 text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-300">Cover Image URL</label>
              <input value={stayCoverImage} onChange={(e) => setStayCoverImage(e.target.value)} placeholder="/uploads/... or https://..." className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Amenities (comma separated)</label>
              <input value={stayAmenities} onChange={(e) => setStayAmenities(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300">Description *</label>
            <textarea required rows={4} value={stayDescription} onChange={(e) => setStayDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-300">House Rules (one per line)</label>
              <textarea rows={3} value={stayHouseRules} onChange={(e) => setStayHouseRules(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Cancellation &amp; Policy</label>
              <textarea rows={3} value={stayCancellation} onChange={(e) => setStayCancellation(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
              Publish immediately (Admin)
            </label>
            <button type="submit" disabled={saving} className="rounded-xl bg-[#EAB308] px-6 py-2.5 text-sm font-black text-[#070F1E] disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Stay / Property'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Beautiful Product Type Picker
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 text-white">
      <div className="mb-10 text-center">
        <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00E5FF]">
          TALAGO Product Studio
        </p>
        <h1 className="mt-2 text-3xl font-black">What would you like to create?</h1>
        <p className="mt-2 text-sm text-slate-400">
          Select a product category below to open its full creation studio with AI assistance, media, pricing, and translations.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Domain A: Experiences */}
        <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
            Domain A · Experiences
          </p>
          <h2 className="mt-1 text-xl font-black">Tours, Transfers &amp; Activities</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Tour / Excursion', desc: 'Guided day trips, cultural & historical tours', icon: Compass },
              { label: 'Airport & Private Transfer', desc: 'Point-to-point pickup & vehicle transfers', icon: Car },
              { label: 'Water & Sea Activity', desc: 'Diving, snorkeling, boat charters & reefs', icon: Waves },
              { label: 'Safari & Adventure', desc: 'Desert quad, camel, or private expeditions', icon: Sparkles },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setSelectedExpLabel(item.label);
                    setStep('EXPERIENCE_EDITOR');
                  }}
                  className="flex flex-col items-start rounded-2xl border border-white/10 bg-[#070F1E] p-4 text-left transition hover:border-[#00E5FF] hover:bg-[#00E5FF]/5"
                >
                  <Icon className="h-5 w-5 text-[#00E5FF]" />
                  <span className="mt-3 text-sm font-bold text-white">{item.label}</span>
                  <span className="mt-1 text-xs text-slate-400">{item.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Domain B: Stays & Properties */}
        <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#EAB308]">
            Domain B · Stays &amp; Property Marketplace
          </p>
          <h2 className="mt-1 text-xl font-black">Accommodation, Rentals &amp; Sales</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Hotel / Resort', purpose: 'SHORT_TERM_STAY' as StayPurpose, type: 'HOTEL' as StayType, desc: 'Multi-room inventory & nightly bookings', icon: Building2 },
              { label: 'Villa / Holiday Home', purpose: 'SHORT_TERM_STAY' as StayPurpose, type: 'VILLA' as StayType, desc: 'Short-term nightly villa or chalet stay', icon: Home },
              { label: 'Long-Term Rental', purpose: 'LONG_TERM_RENTAL' as StayPurpose, type: 'APARTMENT' as StayType, desc: 'Monthly apartment or studio rentals', icon: KeyRound },
              { label: 'Property for Sale', purpose: 'PROPERTY_FOR_SALE' as StayPurpose, type: 'VILLA' as StayType, desc: 'Sale listing with viewing enquiries only', icon: Building2 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setStayPurpose(item.purpose);
                    setStayType(item.type);
                    setStep('STAY_EDITOR');
                  }}
                  className="flex flex-col items-start rounded-2xl border border-white/10 bg-[#070F1E] p-4 text-left transition hover:border-[#EAB308] hover:bg-[#EAB308]/5"
                >
                  <Icon className="h-5 w-5 text-[#EAB308]" />
                  <span className="mt-3 text-sm font-bold text-white">{item.label}</span>
                  <span className="mt-1 text-xs text-slate-400">{item.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
