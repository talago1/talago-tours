'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Compass, Building2, Loader2, CheckCircle2 } from 'lucide-react';

interface OptionItem {
  id: string;
  name: string;
}

type DomainChoice = 'EXPERIENCE' | 'STAY';
type ExperienceSubType = 'TOURS' | 'TRANSFERS' | 'WATER_ACTIVITIES' | 'SAFARI_ADVENTURE' | 'PRIVATE_CHARTER';
type StayPurposeChoice = 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
type StayTypeChoice = 'APARTMENT' | 'STUDIO' | 'ROOM' | 'HOTEL' | 'VILLA' | 'CHALET' | 'HOLIDAY_HOME';

export default function ProductCreator({
  destinations,
}: {
  destinations: OptionItem[];
}) {
  const router = useRouter();
  const [domain, setDomain] = useState<DomainChoice>('EXPERIENCE');

  // Experience State
  const [expCategory, setExpCategory] = useState<ExperienceSubType>('TOURS');
  const [expTitle, setExpTitle] = useState('');
  const [expSlug, setExpSlug] = useState('');
  const [expDestinationId, setExpDestinationId] = useState(destinations[0]?.id || '');
  const [expPricingModel, setExpPricingModel] = useState<'PER_PERSON' | 'PER_GROUP' | 'PRIVATE_BOOKING'>('PER_PERSON');
  const [expAvailMode, setExpAvailMode] = useState<'CAPACITY_TRACKED' | 'MANUAL_CONTROL'>('CAPACITY_TRACKED');
  const [expDurationMin, setExpDurationMin] = useState(180);
  const [expMaxGuests, setExpMaxGuests] = useState(15);
  const [expBasePrice, setExpBasePrice] = useState('55');
  const [expMeetingPoint, setExpMeetingPoint] = useState('');
  const [expPickupNotes, setExpPickupNotes] = useState('');
  const [expDescription, setExpDescription] = useState('');
  const [expHighlights, setExpHighlights] = useState('');

  // Stay State
  const [stayPurpose, setStayPurpose] = useState<StayPurposeChoice>('SHORT_TERM_STAY');
  const [stayType, setStayType] = useState<StayTypeChoice>('VILLA');
  const [stayTitle, setStayTitle] = useState('');
  const [staySlug, setStaySlug] = useState('');
  const [stayDestinationId, setStayDestinationId] = useState(destinations[0]?.id || '');
  const [stayBedrooms, setStayBedrooms] = useState(2);
  const [stayBathrooms, setStayBathrooms] = useState(2);
  const [stayMaxGuests, setStayMaxGuests] = useState(4);
  const [stayPrice, setStayPrice] = useState('140');
  const [stayAmenities, setStayAmenities] = useState('WiFi, Air Conditioning, Pool');
  const [stayDescription, setStayDescription] = useState('');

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

  const handleAiAssist = async () => {
    setAiLoading(true);
    setFeedback(null);
    try {
      const destName = destinations.find(
        (d) => d.id === (domain === 'EXPERIENCE' ? expDestinationId : stayDestinationId),
      )?.name;

      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          domain === 'EXPERIENCE'
            ? {
                assistant: 'EXPERIENCE',
                title: expTitle,
                category: expCategory,
                destination: destName,
                rawNotes: aiNotes || expDescription || expTitle,
              }
            : {
                assistant: 'STAY',
                purpose: stayPurpose,
                propertyType: stayType,
                destination: destName,
                rawNotes: aiNotes || stayDescription || stayTitle,
              },
        ),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'AI Assistant failed' });
        return;
      }

      const d = json.draft || {};
      if (domain === 'EXPERIENCE') {
        if (d.title && !expTitle) {
          setExpTitle(d.title);
          if (!expSlug) setExpSlug(autoSlug(d.title));
        }
        if (d.description) setExpDescription(d.description);
        if (Array.isArray(d.highlights)) setExpHighlights(d.highlights.join('\n'));
      } else {
        if (d.title && !stayTitle) {
          setStayTitle(d.title);
          if (!staySlug) setStaySlug(autoSlug(d.title));
        }
        if (d.description) setStayDescription(d.description);
        if (Array.isArray(d.amenities)) setStayAmenities(d.amenities.join(', '));
      }
      setFeedback({ type: 'ok', text: `AI draft generated via ${json.providerUsed} (${json.modelUsed}). Review before saving.` });
    } catch {
      setFeedback({ type: 'err', text: 'Network error calling AI Assistant' });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      if (domain === 'EXPERIENCE') {
        const res = await fetch('/api/admin/experiences', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: expTitle,
            slug: expSlug || autoSlug(expTitle),
            destinationId: expDestinationId || null,
            category: expCategory,
            pricingModel: expPricingModel,
            availabilityMode: expAvailMode,
            durationMinutes: expDurationMin,
            maxGuests: expMaxGuests,
            basePrice: expBasePrice,
            meetingPoint: expMeetingPoint || null,
            pickupNotes: expPickupNotes || null,
            description: expDescription,
            highlights: expHighlights
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFeedback({ type: 'err', text: json.error || 'Failed to save Experience' });
          return;
        }
        if (publishNow && json.experience?.id) {
          await fetch(`/api/admin/experiences/${json.experience.id}/approval`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetStatus: 'PUBLISHED' }),
          });
        }
        setFeedback({ type: 'ok', text: `Experience "${expTitle}" saved!` });
        router.push('/admin/tours');
        router.refresh();
      } else {
        const res = await fetch('/api/admin/stays', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            purpose: stayPurpose,
            propertyType: stayType,
            title: stayTitle,
            slug: staySlug || autoSlug(stayTitle),
            destinationId: stayDestinationId || null,
            bedrooms: stayBedrooms,
            bathrooms: stayBathrooms,
            maxGuests: stayMaxGuests,
            nightlyPrice: stayPurpose === 'SHORT_TERM_STAY' ? stayPrice : null,
            monthlyPrice: stayPurpose === 'LONG_TERM_RENTAL' ? stayPrice : null,
            salePrice: stayPurpose === 'PROPERTY_FOR_SALE' ? stayPrice : null,
            amenities: stayAmenities
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            description: stayDescription,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setFeedback({ type: 'err', text: json.error || 'Failed to save Stay / Property' });
          return;
        }
        if (publishNow && json.stay?.id) {
          await fetch(`/api/admin/stays/${json.stay.id}/approval`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetStatus: 'PUBLISHED' }),
          });
        }
        setFeedback({ type: 'ok', text: `Stay/Property "${stayTitle}" saved!` });
        router.push('/admin/tours');
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 text-white">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
            TALAGO Product Studio
          </p>
          <h1 className="mt-1 text-2xl font-black">Create Product</h1>
          <p className="mt-1 text-sm text-slate-400">
            Choose the commercial domain first — Experiences and Stays use completely separate forms and models.
          </p>
        </div>

        <div className="flex gap-2 rounded-2xl border border-white/10 bg-[#0B1528] p-1.5">
          <button
            type="button"
            onClick={() => setDomain('EXPERIENCE')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              domain === 'EXPERIENCE'
                ? 'bg-[#00E5FF] text-[#070F1E]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="h-4 w-4" />
            Experience
          </button>
          <button
            type="button"
            onClick={() => setDomain('STAY')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              domain === 'STAY'
                ? 'bg-[#EAB308] text-[#070F1E]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Stay / Property
          </button>
        </div>
      </div>

      {/* Separated Domain AI Assistant */}
      <div className="mb-6 rounded-2xl border border-[#00E5FF]/20 bg-[#0B1528] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#00E5FF]" />
            <span className="text-sm font-bold">
              {domain === 'EXPERIENCE' ? 'AI Experience Creation Assistant' : 'AI Stay & Property Assistant'}
            </span>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleAiAssist}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF]/15 px-4 py-2 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF]/25 disabled:opacity-50"
          >
            {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Generate Draft from Notes
          </button>
        </div>
        <textarea
          rows={2}
          value={aiNotes}
          onChange={(e) => setAiNotes(e.target.value)}
          placeholder={
            domain === 'EXPERIENCE'
              ? 'Paste raw tour, transfer, or activity notes for the AI Experience Assistant...'
              : 'Paste raw villa, hotel, apartment, or property sale notes for the AI Stay Assistant...'
          }
          className="mt-3 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs text-white placeholder:text-slate-500"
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

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-white/10 bg-[#0B1528] p-6"
      >
        {domain === 'EXPERIENCE' ? (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-300">Experience Category</label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { id: 'TOURS', label: 'Tour / Excursion' },
                  { id: 'TRANSFERS', label: 'Transfer' },
                  { id: 'WATER_ACTIVITIES', label: 'Water Activity' },
                  { id: 'SAFARI_ADVENTURE', label: 'Safari / Adventure' },
                  { id: 'PRIVATE_CHARTER', label: 'Private Charter' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setExpCategory(opt.id as ExperienceSubType)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      expCategory === opt.id
                        ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                        : 'border-white/10 bg-[#070F1E] text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-300">Title *</label>
                <input
                  required
                  value={expTitle}
                  onChange={(e) => {
                    setExpTitle(e.target.value);
                    if (!expSlug) setExpSlug(autoSlug(e.target.value));
                  }}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Slug *</label>
                <input
                  required
                  value={expSlug}
                  onChange={(e) => setExpSlug(autoSlug(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-slate-300">Destination</label>
                <select
                  value={expDestinationId}
                  onChange={(e) => setExpDestinationId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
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
                <label className="block text-xs font-bold text-slate-300">Pricing Model</label>
                <select
                  value={expPricingModel}
                  onChange={(e) => setExpPricingModel(e.target.value as typeof expPricingModel)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                >
                  <option value="PER_PERSON">Per Person</option>
                  <option value="PER_GROUP">Per Group</option>
                  <option value="PRIVATE_BOOKING">Private Booking</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Availability Mode</label>
                <select
                  value={expAvailMode}
                  onChange={(e) => setExpAvailMode(e.target.value as typeof expAvailMode)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                >
                  <option value="CAPACITY_TRACKED">Capacity Tracked</option>
                  <option value="MANUAL_CONTROL">Manual Control</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Base Price (USD) *</label>
                <input
                  required
                  value={expBasePrice}
                  onChange={(e) => setExpBasePrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {expCategory === 'TRANSFERS' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300">Pickup Zone / Airport</label>
                  <input
                    value={expPickupNotes}
                    onChange={(e) => setExpPickupNotes(e.target.value)}
                    placeholder="e.g. Airport Terminal Arrival Gate"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300">Drop-off / Vehicle Info</label>
                  <input
                    value={expMeetingPoint}
                    onChange={(e) => setExpMeetingPoint(e.target.value)}
                    placeholder="e.g. Private Sedan up to 3 passengers"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300">Duration (minutes)</label>
                  <input
                    type="number"
                    min={15}
                    value={expDurationMin}
                    onChange={(e) => setExpDurationMin(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300">Max Guests</label>
                  <input
                    type="number"
                    min={1}
                    value={expMaxGuests}
                    onChange={(e) => setExpMaxGuests(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300">Meeting Point</label>
                  <input
                    value={expMeetingPoint}
                    onChange={(e) => setExpMeetingPoint(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300">Description *</label>
              <textarea
                required
                rows={4}
                value={expDescription}
                onChange={(e) => setExpDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300">Highlights (one per line)</label>
              <textarea
                rows={3}
                value={expHighlights}
                onChange={(e) => setExpHighlights(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-300">Commercial Purpose *</label>
                <select
                  value={stayPurpose}
                  onChange={(e) => setStayPurpose(e.target.value as StayPurposeChoice)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                >
                  <option value="SHORT_TERM_STAY">Short-Term Stay (Nightly)</option>
                  <option value="LONG_TERM_RENTAL">Long-Term Rental (Monthly)</option>
                  <option value="PROPERTY_FOR_SALE">Property for Sale (Enquiry Only)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Property Type *</label>
                <select
                  value={stayType}
                  onChange={(e) => setStayType(e.target.value as StayTypeChoice)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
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
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Slug *</label>
                <input
                  required
                  value={staySlug}
                  onChange={(e) => setStaySlug(autoSlug(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-5">
              <div>
                <label className="block text-xs font-bold text-slate-300">Destination</label>
                <select
                  value={stayDestinationId}
                  onChange={(e) => setStayDestinationId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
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
                <label className="block text-xs font-bold text-slate-300">
                  {stayType === 'HOTEL' ? 'Rooms' : 'Bedrooms'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={stayBedrooms}
                  onChange={(e) => setStayBedrooms(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Bathrooms</label>
                <input
                  type="number"
                  min={1}
                  value={stayBathrooms}
                  onChange={(e) => setStayBathrooms(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">Max Guests</label>
                <input
                  type="number"
                  min={1}
                  value={stayMaxGuests}
                  onChange={(e) => setStayMaxGuests(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300">
                  {stayPurpose === 'PROPERTY_FOR_SALE'
                    ? 'Sale Price (USD) *'
                    : stayPurpose === 'LONG_TERM_RENTAL'
                      ? 'Monthly Price (USD) *'
                      : 'Nightly Price (USD) *'}
                </label>
                <input
                  required
                  value={stayPrice}
                  onChange={(e) => setStayPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300">Amenities (comma separated)</label>
              <input
                value={stayAmenities}
                onChange={(e) => setStayAmenities(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300">Description *</label>
              <textarea
                required
                rows={4}
                value={stayDescription}
                onChange={(e) => setStayDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
              />
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <input
              type="checkbox"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
            />
            Publish immediately (Admin)
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#00E5FF] px-6 py-2.5 text-sm font-black text-[#070F1E] hover:bg-[#33ECFF] disabled:opacity-50"
          >
            {saving ? 'Saving...' : domain === 'EXPERIENCE' ? 'Save Experience' : 'Save Stay / Property'}
          </button>
        </div>
      </form>
    </div>
  );
}
