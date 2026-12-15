'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Compass, ShieldCheck, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';

export default function SupplierPortalPage() {
  const [loading, setLoading] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'create-experience' | 'create-stay'>('overview');
  const [msg, setMsg] = useState<string | null>(null);

  // Supplier Onboarding
  const [businessName, setBusinessName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  // Experience Creator State (Independent)
  const [expCategory, setExpCategory] = useState('TOURS');
  const [expTitle, setExpTitle] = useState('');
  const [expSlug, setExpSlug] = useState('');
  const [expPrice, setExpPrice] = useState('50');
  const [expPricingModel, setExpPricingModel] = useState('PER_PERSON');
  const [expAvailMode, setExpAvailMode] = useState('CAPACITY_TRACKED');
  const [expDesc, setExpDesc] = useState('');

  // Stay Creator State (Independent)
  const [stayPurpose, setStayPurpose] = useState<'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE'>('SHORT_TERM_STAY');
  const [stayType, setStayType] = useState('APARTMENT');
  const [stayTitle, setStayTitle] = useState('');
  const [staySlug, setStaySlug] = useState('');
  const [stayPrice, setStayPrice] = useState('120');
  const [stayBedrooms, setStayBedrooms] = useState(1);
  const [stayGuests, setStayGuests] = useState(2);
  const [stayDesc, setStayDesc] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/supplier/dashboard');
      if (res.status === 403) {
        setDisabled(true);
        return;
      }
      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#070F1E] px-4 py-20 text-center text-sm text-slate-400">
        Loading TALAGO Supplier Portal...
      </main>
    );
  }

  if (disabled) {
    return (
      <main className="min-h-[70vh] bg-[#070F1E] px-4 py-24 text-center text-white">
        <h1 className="text-3xl font-black">Supplier Portal Disabled</h1>
        <p className="mt-2 text-sm text-slate-400">
          This portal is currently closed by platform administration.
        </p>
      </main>
    );
  }

  if (unauth) {
    return (
      <main className="min-h-[80vh] bg-[#070F1E] px-4 py-16 text-white">
        <div className="mx-auto max-w-4xl rounded-[2rem] border border-white/10 bg-[#0B1528] p-8 sm:p-12 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00E5FF]">
            TALAGO Partner Ecosystem
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black">Supplier Portal</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
            Manage your business profile, publish curated Experiences or Stays &amp; Properties, control unit availability, and track payouts in one dedicated workspace.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4">
              <Compass className="h-5 w-5 text-[#00E5FF]" />
              <h2 className="mt-2 text-sm font-bold">Experience Creator</h2>
              <p className="mt-1 text-xs text-slate-400">Tours, transfers, water sports &amp; private charters.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4">
              <Building2 className="h-5 w-5 text-[#EAB308]" />
              <h2 className="mt-2 text-sm font-bold">Stay &amp; Property Creator</h2>
              <p className="mt-1 text-xs text-slate-400">Hotels, villas, short/long-term rentals &amp; sales.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <h2 className="mt-2 text-sm font-bold">Admin Verified Publishing</h2>
              <p className="mt-1 text-xs text-slate-400">Submit drafts for fast review and quality approval.</p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/auth?next=/supplier&mode=register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-6 py-3 text-sm font-black text-[#070F1E] transition hover:bg-[#33ECFF]"
            >
              <span>Register as a Supplier</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/auth?next=/supplier"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <span>Sign In to Existing Account</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!data?.supplier) {
    return (
      <main className="min-h-[80vh] bg-[#070F1E] px-4 py-16 text-white">
        <div className="mx-auto max-w-xl rounded-[2rem] border border-white/10 bg-[#0B1528] p-8 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
            Supplier Onboarding
          </p>
          <h1 className="mt-1 text-2xl font-black">Complete Your Supplier Profile</h1>
          <p className="mt-2 text-sm text-slate-400">
            Submit your operator or property agency details. Once approved by TALAGO Admin, you can submit Experiences and Stays.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch('/api/supplier/dashboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'registerSupplier',
                  businessName,
                  contactEmail,
                  contactPhone,
                }),
              });
              load();
            }}
          >
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Business / Operator / Property Agency Name *"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Business Contact Email"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Business Phone / WhatsApp"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#00E5FF] px-5 py-3 text-sm font-black text-[#070F1E] hover:bg-[#33ECFF]"
            >
              Submit Supplier Application
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
              TALAGO Supplier Portal · {data.supplier.status}
            </p>
            <h1 className="mt-1 text-3xl font-black">{data.supplier.businessName}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTab('overview')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                tab === 'overview'
                  ? 'bg-[#00E5FF] text-[#070F1E]'
                  : 'border border-white/15 bg-white/5 text-slate-200'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setTab('create-experience')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                tab === 'create-experience'
                  ? 'bg-[#00E5FF] text-[#070F1E]'
                  : 'border border-white/15 bg-white/5 text-slate-200'
              }`}
            >
              + Experience Creator
            </button>
            <button
              onClick={() => setTab('create-stay')}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                tab === 'create-stay'
                  ? 'bg-[#EAB308] text-[#070F1E]'
                  : 'border border-white/15 bg-white/5 text-slate-200'
              }`}
            >
              + Stay Creator
            </button>
          </div>
        </header>

        {msg && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 p-3 text-sm text-[#00E5FF]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
              <h2 className="text-lg font-black">
                My Experiences ({data.experiences?.length || 0})
              </h2>
              <div className="mt-4 space-y-3">
                {(data.experiences || []).map((exp: any) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070F1E] p-4"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {exp.translations?.[0]?.title || exp.slug}
                      </p>
                      <p className="text-xs text-slate-400">
                        {exp.category} · {exp.approvalStatus}
                      </p>
                    </div>
                    {(exp.approvalStatus === 'DRAFT' || exp.approvalStatus === 'CHANGES_REQUESTED') && (
                      <button
                        onClick={async () => {
                          await fetch(`/api/supplier/listings/${exp.id}/submit`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ domain: 'EXPERIENCE' }),
                          });
                          setMsg('Experience submitted for Admin approval.');
                          load();
                        }}
                        className="rounded-xl bg-[#00E5FF] px-3.5 py-1.5 text-xs font-black text-[#070F1E]"
                      >
                        Submit for Approval
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
              <h2 className="text-lg font-black">
                My Stays &amp; Properties ({data.stays?.length || 0})
              </h2>
              <div className="mt-4 space-y-3">
                {(data.stays || []).map((stay: any) => (
                  <div
                    key={stay.id}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#070F1E] p-4"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {stay.translations?.[0]?.title || stay.slug}
                      </p>
                      <p className="text-xs text-slate-400">
                        {stay.purpose} · {stay.propertyType} · {stay.approvalStatus}
                      </p>
                    </div>
                    {(stay.approvalStatus === 'DRAFT' || stay.approvalStatus === 'CHANGES_REQUESTED') && (
                      <button
                        onClick={async () => {
                          await fetch(`/api/supplier/listings/${stay.id}/submit`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ domain: 'STAY' }),
                          });
                          setMsg('Stay property submitted for Admin approval.');
                          load();
                        }}
                        className="rounded-xl bg-[#EAB308] px-3.5 py-1.5 text-xs font-black text-[#070F1E]"
                      >
                        Submit for Approval
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === 'create-experience' && (
          <form
            className="max-w-2xl space-y-4 rounded-3xl border border-white/10 bg-[#0B1528] p-6"
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/supplier/dashboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'createExperienceDraft',
                  category: expCategory,
                  title: expTitle,
                  slug: expSlug,
                  basePrice: expPrice,
                  pricingModel: expPricingModel,
                  availabilityMode: expAvailMode,
                  description: expDesc,
                }),
              });
              const json = await res.json();
              if (res.ok) {
                setMsg('Experience draft created. Submit it for Admin approval from Overview.');
                setTab('overview');
                load();
              } else {
                setMsg(json.error || 'Failed to create draft');
              }
            }}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#00E5FF]" />
              <h2 className="text-lg font-black">Experience Creator (Draft)</h2>
            </div>
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white"
            >
              <option value="TOURS">Tour / Excursion</option>
              <option value="TRANSFERS">Transfer</option>
              <option value="WATER_ACTIVITIES">Water Activity</option>
              <option value="PRIVATE_CHARTER">Private Charter</option>
            </select>
            <input required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Experience Title" className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            <input required value={expSlug} onChange={(e) => setExpSlug(e.target.value)} placeholder="url-slug" className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-3 gap-3">
              <select value={expPricingModel} onChange={(e) => setExpPricingModel(e.target.value)} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white">
                <option value="PER_PERSON">Per Person</option>
                <option value="PER_GROUP">Per Group</option>
                <option value="PRIVATE_BOOKING">Private Booking</option>
              </select>
              <select value={expAvailMode} onChange={(e) => setExpAvailMode(e.target.value)} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white">
                <option value="CAPACITY_TRACKED">Capacity Tracked</option>
                <option value="MANUAL_CONTROL">Manual Control</option>
              </select>
              <input required value={expPrice} onChange={(e) => setExpPrice(e.target.value)} placeholder="Base Price (USD)" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            </div>
            <textarea required rows={4} value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="Experience description..." className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            <button type="submit" className="rounded-xl bg-[#00E5FF] px-6 py-2.5 text-sm font-black text-[#070F1E]">
              Save Experience Draft
            </button>
          </form>
        )}

        {tab === 'create-stay' && (
          <form
            className="max-w-2xl space-y-4 rounded-3xl border border-white/10 bg-[#0B1528] p-6"
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/supplier/dashboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'createStayDraft',
                  purpose: stayPurpose,
                  propertyType: stayType,
                  title: stayTitle,
                  slug: staySlug,
                  bedrooms: stayBedrooms,
                  maxGuests: stayGuests,
                  nightlyPrice: stayPurpose === 'SHORT_TERM_STAY' ? stayPrice : undefined,
                  monthlyPrice: stayPurpose === 'LONG_TERM_RENTAL' ? stayPrice : undefined,
                  salePrice: stayPurpose === 'PROPERTY_FOR_SALE' ? stayPrice : undefined,
                  description: stayDesc,
                }),
              });
              const json = await res.json();
              if (res.ok) {
                setMsg('Stay property draft created. Submit it for Admin approval from Overview.');
                setTab('overview');
                load();
              } else {
                setMsg(json.error || 'Failed to create stay draft');
              }
            }}
          >
            <h2 className="text-lg font-black">Stay &amp; Property Creator (Draft)</h2>
            <div className="grid grid-cols-2 gap-3">
              <select value={stayPurpose} onChange={(e) => setStayPurpose(e.target.value as typeof stayPurpose)} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white">
                <option value="SHORT_TERM_STAY">Short-Term Stay</option>
                <option value="LONG_TERM_RENTAL">Long-Term Rental</option>
                <option value="PROPERTY_FOR_SALE">Property for Sale</option>
              </select>
              <select value={stayType} onChange={(e) => setStayType(e.target.value)} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white">
                <option value="APARTMENT">Apartment</option>
                <option value="STUDIO">Studio</option>
                <option value="ROOM">Room</option>
                <option value="HOTEL">Hotel</option>
                <option value="VILLA">Villa</option>
                <option value="CHALET">Chalet</option>
                <option value="HOLIDAY_HOME">Holiday Home</option>
              </select>
            </div>
            <input required value={stayTitle} onChange={(e) => setStayTitle(e.target.value)} placeholder="Property Title" className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            <input required value={staySlug} onChange={(e) => setStaySlug(e.target.value)} placeholder="property-slug" className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-3 gap-3">
              <input type="number" min={0} value={stayBedrooms} onChange={(e) => setStayBedrooms(Number(e.target.value))} placeholder="Bedrooms" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
              <input type="number" min={1} value={stayGuests} onChange={(e) => setStayGuests(Number(e.target.value))} placeholder="Max Guests" className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
              <input required value={stayPrice} onChange={(e) => setStayPrice(e.target.value)} placeholder={stayPurpose === 'PROPERTY_FOR_SALE' ? 'Sale Price (USD)' : stayPurpose === 'LONG_TERM_RENTAL' ? 'Monthly Price' : 'Nightly Price'} className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            </div>
            <textarea required rows={4} value={stayDesc} onChange={(e) => setStayDesc(e.target.value)} placeholder="Property description..." className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5 text-sm text-white" />
            <button type="submit" className="rounded-xl bg-[#EAB308] px-6 py-2.5 text-sm font-black text-[#070F1E]">
              Save Property Draft
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
