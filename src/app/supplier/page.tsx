'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function SupplierPortalPage() {
  const [loading, setLoading] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'create-experience' | 'create-stay'>('overview');
  const [msg, setMsg] = useState<string | null>(null);

  // Registration
  const [businessName, setBusinessName] = useState('');

  // Experience Creator State (Independent)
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
    return <main className="mx-auto max-w-6xl px-4 py-16 text-sm text-slate-500">Loading Supplier Portal...</main>;
  }

  if (disabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Supplier Portal Disabled</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This portal is currently closed by platform administration.
        </p>
      </main>
    );
  }

  if (unauth) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to Supplier Portal</h1>
        <Link
          href="/auth?next=/supplier"
          className="mt-4 inline-flex rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Sign In
        </Link>
      </main>
    );
  }

  if (!data?.supplier) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Apply as a TALAGO Supplier</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          List Experiences or Stays & Properties. All listings require Admin approval before publishing.
        </p>
        <form
          className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch('/api/supplier/dashboard', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'registerSupplier', businessName }),
            });
            load();
          }}
        >
          <input
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Business or Operator Name"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Submit Supplier Application
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            TALAGO Supplier Portal · {data.supplier.status}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {data.supplier.businessName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab('overview')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'overview' ? 'bg-sky-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            Overview
          </button>
          <button
            onClick={() => setTab('create-experience')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'create-experience' ? 'bg-sky-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            + Experience Creator
          </button>
          <button
            onClick={() => setTab('create-stay')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${tab === 'create-stay' ? 'bg-sky-600 text-white' : 'border border-slate-300 dark:border-slate-700'}`}
          >
            + Stay Creator
          </button>
        </div>
      </header>

      {msg && (
        <div className="mb-6 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          {msg}
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Experiences ({data.experiences?.length || 0})
            </h2>
            <div className="mt-4 space-y-3">
              {(data.experiences || []).map((exp: any) => (
                <div key={exp.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {exp.translations?.[0]?.title || exp.slug}
                    </p>
                    <p className="text-xs text-slate-500">{exp.approvalStatus}</p>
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
                      className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Submit
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Stays & Properties ({data.stays?.length || 0})
            </h2>
            <div className="mt-4 space-y-3">
              {(data.stays || []).map((stay: any) => (
                <div key={stay.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {stay.translations?.[0]?.title || stay.slug}
                    </p>
                    <p className="text-xs text-slate-500">
                      {stay.purpose} · {stay.approvalStatus}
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
                      className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Submit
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
          className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/supplier/dashboard', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'createExperienceDraft',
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
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Experience Creator (Draft)</h2>
          <input required value={expTitle} onChange={(e) => setExpTitle(e.target.value)} placeholder="Experience Title" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          <input required value={expSlug} onChange={(e) => setExpSlug(e.target.value)} placeholder="url-slug" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          <div className="grid grid-cols-3 gap-3">
            <select value={expPricingModel} onChange={(e) => setExpPricingModel(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              <option value="PER_PERSON">Per Person</option>
              <option value="PER_GROUP">Per Group</option>
              <option value="PRIVATE_BOOKING">Private Booking</option>
            </select>
            <select value={expAvailMode} onChange={(e) => setExpAvailMode(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              <option value="CAPACITY_TRACKED">Capacity Tracked</option>
              <option value="MANUAL_CONTROL">Manual Control</option>
            </select>
            <input required value={expPrice} onChange={(e) => setExpPrice(e.target.value)} placeholder="Base Price (USD)" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <textarea required rows={4} value={expDesc} onChange={(e) => setExpDesc(e.target.value)} placeholder="Experience description..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          <button type="submit" className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white">Save Experience Draft</button>
        </form>
      )}

      {tab === 'create-stay' && (
        <form
          className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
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
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Stay & Property Creator (Draft)</h2>
          <div className="grid grid-cols-2 gap-3">
            <select value={stayPurpose} onChange={(e) => setStayPurpose(e.target.value as typeof stayPurpose)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              <option value="SHORT_TERM_STAY">Short-Term Stay</option>
              <option value="LONG_TERM_RENTAL">Long-Term Rental</option>
              <option value="PROPERTY_FOR_SALE">Property for Sale</option>
            </select>
            <select value={stayType} onChange={(e) => setStayType(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              <option value="APARTMENT">Apartment</option>
              <option value="STUDIO">Studio</option>
              <option value="ROOM">Room</option>
              <option value="HOTEL">Hotel</option>
              <option value="VILLA">Villa</option>
              <option value="CHALET">Chalet</option>
              <option value="HOLIDAY_HOME">Holiday Home</option>
            </select>
          </div>
          <input required value={stayTitle} onChange={(e) => setStayTitle(e.target.value)} placeholder="Property Title" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          <input required value={staySlug} onChange={(e) => setStaySlug(e.target.value)} placeholder="property-slug" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          <div className="grid grid-cols-3 gap-3">
            <input type="number" min={0} value={stayBedrooms} onChange={(e) => setStayBedrooms(Number(e.target.value))} placeholder="Bedrooms" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            <input type="number" min={1} value={stayGuests} onChange={(e) => setStayGuests(Number(e.target.value))} placeholder="Max Guests" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
            <input required value={stayPrice} onChange={(e) => setStayPrice(e.target.value)} placeholder={stayPurpose === 'PROPERTY_FOR_SALE' ? 'Sale Price (USD)' : stayPurpose === 'LONG_TERM_RENTAL' ? 'Monthly Price' : 'Nightly Price'} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          </div>
          <textarea required rows={4} value={stayDesc} onChange={(e) => setStayDesc(e.target.value)} placeholder="Property description..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" />
          <button type="submit" className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white">Save Property Draft</button>
        </form>
      )}
    </main>
  );
}
