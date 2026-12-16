'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Compass,
  Car,
  Waves,
  Sun,
  Building2,
  Home,
  KeyRound,
  Landmark,
  ArrowLeft,
  Sparkles,
  Loader2,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import UnifiedTourEditor from '@/components/admin/UnifiedTourEditor';

interface ZoneOption {
  id: string;
  name: string;
}

interface DestinationOption {
  id: string;
  name: string;
  countryCode?: string | null;
}

interface ProductStudioShellProps {
  zones: ZoneOption[];
  destinations: DestinationOption[];
  staysEnabled?: boolean;
}

type StudioSelection =
  | { kind: 'picker' }
  | { kind: 'experience'; category: string; label: string }
  | {
      kind: 'stay';
      purpose: 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
      propertyType: 'HOTEL' | 'VILLA' | 'APARTMENT' | 'STUDIO' | 'CHALET' | 'ROOM' | 'HOLIDAY_HOME';
      label: string;
    };

const EXPERIENCE_TYPES = [
  {
    id: 'Tour',
    category: 'Cultural',
    title: 'Tour & Excursion',
    desc: 'Guided day trips, historical tours, city walks & cultural experiences.',
    icon: Compass,
    accent: 'text-[#00E5FF] bg-[#00E5FF]/10 border-[#00E5FF]/30',
  },
  {
    id: 'Transfer',
    category: 'Transfer',
    title: 'Transfer & Chauffeur',
    desc: 'Airport pickups, intercity private cars, VIP vans & scheduled routes.',
    icon: Car,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  },
  {
    id: 'Sea',
    category: 'Sea',
    title: 'Water & Sea Activity',
    desc: 'Yacht charters, snorkeling, diving, boat trips & Red Sea adventures.',
    icon: Waves,
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
  },
  {
    id: 'Safari',
    category: 'Safari',
    title: 'Desert & Safari',
    desc: 'Quad bikes, buggies, stargazing dinners & Bedouin expeditions.',
    icon: Sun,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  },
];

const STAY_TYPES: Array<{
  id: string;
  purpose: 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
  propertyType: 'HOTEL' | 'VILLA' | 'APARTMENT' | 'STUDIO' | 'CHALET' | 'ROOM' | 'HOLIDAY_HOME';
  title: string;
  desc: string;
  icon: typeof Building2;
  accent: string;
}> = [
  {
    id: 'Hotel',
    purpose: 'SHORT_TERM_STAY',
    propertyType: 'HOTEL',
    title: 'Hotel / Resort',
    desc: 'Nightly stays with room categories, capacity & instant or request booking.',
    icon: Building2,
    accent: 'text-[#FFD700] bg-[#FFD700]/10 border-[#FFD700]/30',
  },
  {
    id: 'Villa',
    purpose: 'SHORT_TERM_STAY',
    propertyType: 'VILLA',
    title: 'Villa / Chalet',
    desc: 'Entire luxury villas, holiday homes & beachfront chalets.',
    icon: Home,
    accent: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
  },
  {
    id: 'LongTerm',
    purpose: 'LONG_TERM_RENTAL',
    propertyType: 'APARTMENT',
    title: 'Apartment / Long-Term',
    desc: 'Monthly furnished or unfurnished rentals with lease terms.',
    icon: KeyRound,
    accent: 'text-teal-400 bg-teal-500/10 border-teal-500/30',
  },
  {
    id: 'Sale',
    purpose: 'PROPERTY_FOR_SALE',
    propertyType: 'APARTMENT',
    title: 'Property for Sale',
    desc: 'Real estate listings with sale price & buyer enquiry workflow.',
    icon: Landmark,
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
  },
];

export default function ProductStudioShell({
  zones,
  destinations,
  staysEnabled = true,
}: ProductStudioShellProps) {
  const router = useRouter();
  const [selection, setSelection] = useState<StudioSelection>({ kind: 'picker' });

  // Stay editor state
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [destinationId, setDestinationId] = useState(destinations[0]?.id || '');
  const [countryCode, setCountryCode] = useState('EG');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [addressVisibility, setAddressVisibility] = useState<'EXACT' | 'APPROXIMATE' | 'HIDDEN'>('APPROXIMATE');
  const [bedrooms, setBedrooms] = useState(2);
  const [bathrooms, setBathrooms] = useState(1);
  const [beds, setBeds] = useState(2);
  const [maxGuests, setMaxGuests] = useState(4);
  const [price, setPrice] = useState('120');
  const [currency, setCurrency] = useState('USD');
  const [amenitiesText, setAmenitiesText] = useState('WiFi, Air Conditioning, Pool, Parking');
  const [houseRules, setHouseRules] = useState('Check-in from 14:00, Check-out by 12:00. No smoking indoors.');
  const [cancellationPolicyText, setCancellationPolicyText] = useState('Free cancellation up to 48 hours before check-in.');
  const [coverImage, setCoverImage] = useState('/talago-hero-red-sea-desert.png');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');
  const [units, setUnits] = useState<Array<{ name: string; maxGuests: number; nightlyPrice: string }>>([
    { name: 'Standard Unit', maxGuests: 4, nightlyPrice: '120' },
  ]);
  const [aiNotes, setAiNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (selection.kind === 'experience') {
    return (
      <div>
        <div className="border-b border-white/10 bg-[#0B1528] px-6 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelection({ kind: 'picker' })}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-[#00E5FF] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Change Product Type ({selection.label})
          </button>
          <span className="text-xs font-bold uppercase tracking-widest text-[#00E5FF]">
            Experience Studio
          </span>
        </div>
        <UnifiedTourEditor
          zones={zones}
          destinations={destinations}
          initialData={{ category: selection.category }}
        />
      </div>
    );
  }

  if (selection.kind === 'stay') {
    const handleDestinationChange = (id: string) => {
      setDestinationId(id);
      const found = destinations.find((d) => d.id === id);
      if (found) {
        setCity(found.name);
        if (found.countryCode) setCountryCode(found.countryCode);
      }
    };

    const handleAiDraft = async () => {
      setAiLoading(true);
      setErrorMsg(null);
      try {
        const destName = destinations.find((d) => d.id === destinationId)?.name || city || 'Hurghada';
        const res = await fetch('/api/ai/stay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            purpose: selection.purpose,
            propertyType: selection.propertyType,
            destination: destName,
            rawNotes: aiNotes || `${selection.label} in ${destName}, ${bedrooms} bedrooms, up to ${maxGuests} guests.`,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI draft failed');
        if (data.draft) {
          if (data.draft.title) setTitle(data.draft.title);
          if (data.draft.summary) setSummary(data.draft.summary);
          if (data.draft.description) setDescription(data.draft.description);
          if (Array.isArray(data.draft.amenities)) setAmenitiesText(data.draft.amenities.join(', '));
          if (data.draft.houseRules) setHouseRules(data.draft.houseRules);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'AI generation failed');
      } finally {
        setAiLoading(false);
      }
    };

    const handleSaveStay = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      try {
        const slugBase = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'stay-property';
        const slug = `${slugBase}-${Date.now().toString(36)}`;
        const destName = destinations.find((d) => d.id === destinationId)?.name || city || 'Hurghada';

        const payload = {
          slug,
          purpose: selection.purpose,
          propertyType: selection.propertyType,
          destinationId: destinationId || undefined,
          countryCode,
          city: city || destName,
          address,
          addressVisibility,
          bedrooms: Number(bedrooms),
          bathrooms: Number(bathrooms),
          beds: Number(beds),
          maxGuests: Number(maxGuests),
          amenities: amenitiesText.split(',').map((s) => s.trim()).filter(Boolean),
          houseRules,
          cancellationPolicyText,
          currency,
          nightlyPrice: selection.purpose === 'SHORT_TERM_STAY' ? Number(price) : undefined,
          monthlyPrice: selection.purpose === 'LONG_TERM_RENTAL' ? Number(price) : undefined,
          salePrice: selection.purpose === 'PROPERTY_FOR_SALE' ? Number(price) : undefined,
          coverImage,
          galleryImages: [coverImage],
          status,
          translations: {
            en: {
              title,
              summary,
              description,
            },
          },
          units:
            selection.purpose === 'PROPERTY_FOR_SALE'
              ? []
              : units.map((u) => ({
                  name: u.name,
                  maxGuests: Number(u.maxGuests),
                  nightlyPrice: selection.purpose === 'SHORT_TERM_STAY' ? Number(u.nightlyPrice || price) : undefined,
                  monthlyPrice: selection.purpose === 'LONG_TERM_RENTAL' ? Number(u.nightlyPrice || price) : undefined,
                })),
        };

        const res = await fetch('/api/admin/stays', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create stay');
        setSuccessMsg('Property created successfully.');
        setTimeout(() => router.push('/admin/tours'), 800);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Save failed');
      } finally {
        setSaving(false);
      }
    };

    const priceLabel =
      selection.purpose === 'PROPERTY_FOR_SALE'
        ? 'Sale Price'
        : selection.purpose === 'LONG_TERM_RENTAL'
          ? 'Monthly Rent'
          : 'Nightly Rate';

    return (
      <div className="min-h-screen bg-[#070F1E] text-white pb-16">
        <div className="border-b border-white/10 bg-[#0B1528] px-6 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelection({ kind: 'picker' })}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-[#FFD700] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Change Product Type ({selection.label})
          </button>
          <span className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
            Stay & Property Studio
          </span>
        </div>

        <form onSubmit={handleSaveStay} className="mx-auto max-w-5xl px-6 pt-8 space-y-6">
          {/* AI Assistant Bar */}
          <div className="rounded-2xl border border-[#FFD700]/30 bg-[#0B1528] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#FFD700]">
                <Sparkles className="h-4 w-4" />
                AI Stay & Property Assistant
              </div>
              <span className="text-xs text-slate-400">{selection.purpose.replace(/_/g, ' ')}</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={aiNotes}
                onChange={(e) => setAiNotes(e.target.value)}
                placeholder="Describe the property briefly (e.g. beachfront 3BR villa in Hurghada with private pool)..."
                className="flex-1 rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#FFD700] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAiDraft}
                disabled={aiLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFD700] px-5 py-2.5 text-xs font-extrabold text-[#070F1E] hover:bg-[#FFD700]/90 disabled:opacity-60"
              >
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Generate Draft
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {successMsg}
            </div>
          )}

          {/* Core Details */}
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">Property Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Property Title *
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Red Sea Marina Luxury Villa"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Destination
                </label>
                <select
                  value={destinationId}
                  onChange={(e) => handleDestinationChange(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} {d.countryCode ? `(${d.countryCode})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Country Code
                  </label>
                  <input
                    type="text"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                    maxLength={2}
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Hurghada"
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Marina Boulevard, District 2"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Address Visibility
                </label>
                <select
                  value={addressVisibility}
                  onChange={(e) => setAddressVisibility(e.target.value as 'EXACT' | 'APPROXIMATE' | 'HIDDEN')}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  <option value="APPROXIMATE">Approximate Area</option>
                  <option value="EXACT">Exact Address</option>
                  <option value="HIDDEN">Hidden Until Confirmed</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Short Summary
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="One-line highlight shown on property cards"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Full Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed description of rooms, surroundings, and guest experience..."
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Specs & Pricing */}
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
            <h2 className="text-lg font-bold text-white">Capacity, Pricing & Policies</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Bedrooms</label>
                <input
                  type="number"
                  min={0}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Bathrooms</label>
                <input
                  type="number"
                  min={1}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Beds</label>
                <input
                  type="number"
                  min={1}
                  value={beds}
                  onChange={(e) => setBeds(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Max Guests</label>
                <input
                  type="number"
                  min={1}
                  value={maxGuests}
                  onChange={(e) => setMaxGuests(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  {priceLabel} *
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="EGP">EGP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                >
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  value={amenitiesText}
                  onChange={(e) => setAmenitiesText(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Cover Image Path
                </label>
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  House Rules
                </label>
                <textarea
                  rows={2}
                  value={houseRules}
                  onChange={(e) => setHouseRules(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Cancellation Policy
                </label>
                <textarea
                  rows={2}
                  value={cancellationPolicyText}
                  onChange={(e) => setCancellationPolicyText(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>
          </div>

          {/* Room / Unit Management (for rentals/stays, not sale) */}
          {selection.purpose !== 'PROPERTY_FOR_SALE' && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Units & Room Categories</h2>
                <button
                  type="button"
                  onClick={() =>
                    setUnits((prev) => [...prev, { name: `Unit ${prev.length + 1}`, maxGuests, nightlyPrice: price }])
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-3 py-1.5 text-xs font-bold text-[#00E5FF]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Unit
                </button>
              </div>
              <div className="space-y-3">
                {units.map((unit, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center rounded-xl border border-white/10 bg-[#070F1E] p-3">
                    <input
                      type="text"
                      value={unit.name}
                      onChange={(e) =>
                        setUnits((prev) => prev.map((u, i) => (i === idx ? { ...u, name: e.target.value } : u)))
                      }
                      placeholder="Unit name"
                      className="sm:col-span-2 rounded-lg border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={unit.maxGuests}
                      onChange={(e) =>
                        setUnits((prev) =>
                          prev.map((u, i) => (i === idx ? { ...u, maxGuests: Number(e.target.value) } : u))
                        )
                      }
                      placeholder="Guests"
                      className="rounded-lg border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={unit.nightlyPrice}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((u, i) => (i === idx ? { ...u, nightlyPrice: e.target.value } : u))
                          )
                        }
                        placeholder="Rate"
                        className="w-full rounded-lg border border-white/10 bg-[#0B1528] px-3 py-2 text-sm text-white"
                      />
                      {units.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setUnits((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-red-400 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <Link
              href="/admin/tours"
              className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0099FF] px-6 py-2.5 text-sm font-extrabold text-[#070F1E] hover:opacity-95 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Property
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070F1E] text-white px-6 py-10">
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <Link
              href="/admin/tours"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Catalog
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Create Product
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Choose the product type to open its dedicated creation studio.
            </p>
          </div>
        </div>

        {/* Experiences */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
              Experiences Domain
            </h2>
            <span className="text-xs text-slate-500">Opens Full Experience Studio</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EXPERIENCE_TYPES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setSelection({
                      kind: 'experience',
                      category: item.category,
                      label: item.title,
                    })
                  }
                  className="group text-left rounded-2xl border border-white/10 bg-[#0B1528] p-5 hover:border-[#00E5FF]/50 hover:bg-[#0D1A31] transition-all"
                >
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border mb-4 ${item.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-white group-hover:text-[#00E5FF] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Stays */}
        {staysEnabled && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#FFD700]">
                Stays & Property Marketplace
              </h2>
              <span className="text-xs text-slate-500">Opens Dedicated Property Studio</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {STAY_TYPES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelection({
                        kind: 'stay',
                        purpose: item.purpose,
                        propertyType: item.propertyType,
                        label: item.title,
                      })
                    }
                    className="group text-left rounded-2xl border border-white/10 bg-[#0B1528] p-5 hover:border-[#FFD700]/50 hover:bg-[#0D1A31] transition-all"
                  >
                    <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border mb-4 ${item.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-white group-hover:text-[#FFD700] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
