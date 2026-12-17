'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Building2, Loader2, CheckCircle2 } from 'lucide-react';

export default function PartnerNewStayPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [purpose, setPurpose] = useState<'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE'>('SHORT_TERM_STAY');
  const [propertyType, setPropertyType] = useState('HOTEL');
  const [city, setCity] = useState('Hurghada');
  const [countryCode, setCountryCode] = useState('EG');
  const [bedrooms, setBedrooms] = useState(2);
  const [maxGuests, setMaxGuests] = useState(4);
  const [price, setPrice] = useState('120');
  const [currency, setCurrency] = useState('USD');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [staysEnabled, setStaysEnabled] = useState(true);

  useEffect(() => {
    fetch('/api/public/modules')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.stays === false) setStaysEnabled(false);
      })
      .catch(() => {});
  }, []);

  if (!staysEnabled) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-[#0B1528] p-8 text-center text-white">
        <h1 className="text-xl font-black">Stays Submissions Paused</h1>
        <p className="mt-2 text-xs text-slate-400">The Stays marketplace is currently disabled by Admin.</p>
        <Link href="/partner/dashboard" className="mt-5 inline-block text-xs font-bold text-[#00E5FF]">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/partner/stays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          purpose,
          propertyType,
          city,
          countryCode,
          bedrooms,
          maxGuests,
          price,
          currency,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setSubmitted(true);
      setTimeout(() => router.push('/partner/dashboard'), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/partner/dashboard"
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Partner Dashboard
      </Link>

      <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 text-white space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFD700]/15 text-[#FFD700]">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black">Submit Stay or Property</h1>
            <p className="text-xs text-slate-400">
              Listings enter Admin review (Draft) before going live on TALAGO Stays.
            </p>
          </div>
        </div>

        {submitted && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Stay submitted for Admin approval! Redirecting...
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Property Title *</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Red Sea Marina Resort"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Commercial Purpose</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as typeof purpose)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              >
                <option value="SHORT_TERM_STAY">Short-Term Stay</option>
                <option value="LONG_TERM_RENTAL">Long-Term Rental</option>
                <option value="PROPERTY_FOR_SALE">Property for Sale</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Property Type</label>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
              >
                <option value="HOTEL">Hotel / Resort</option>
                <option value="VILLA">Villa</option>
                <option value="APARTMENT">Apartment</option>
                <option value="CHALET">Chalet</option>
                <option value="STUDIO">Studio</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Country</label>
              <input type="text" maxLength={2} value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Bedrooms</label>
              <input type="number" min={0} value={bedrooms} onChange={(e) => setBedrooms(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Max Guests</label>
              <input type="number" min={1} value={maxGuests} onChange={(e) => setMaxGuests(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Rate / Price *</label>
              <input required type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white">
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="EGP">EGP</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Description *</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe rooms, amenities, proximity to beach/city..."
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FFD700] px-6 py-3 text-sm font-black text-[#070F1E] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit for Admin Approval
          </button>
        </form>
      </div>
    </div>
  );
}
