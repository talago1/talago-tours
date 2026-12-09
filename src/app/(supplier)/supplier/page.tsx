'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  Globe2,
  Loader2,
  Plus,
  ShieldCheck,
  Ship,
  Sparkles,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface SupplierSummary {
  totalListings: number;
  totalBookings: number;
  grossRevenueUSD: number;
  netEarningsUSD: number;
  availablePayoutUSD: number;
  platformFeePercent: number;
}

export default function SupplierPortalPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'listings' | 'bookings' | 'inquiries' | 'kyc' | 'payouts'>('overview');

  const [profile, setProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [summary, setSummary] = useState<SupplierSummary | null>(null);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);
  const [kycDocs, setKycDocs] = useState<string[]>([]);
  const [kycNotes, setKycNotes] = useState('');
  const [uploadingKyc, setUploadingKyc] = useState(false);
  const [savingKyc, setSavingKyc] = useState(false);

  const [form, setForm] = useState({
    companyName: '',
    businessType: 'TOUR_OPERATOR',
    countryCode: 'EG',
    city: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
    payoutMethod: 'BANK_TRANSFER',
    bio: '',
  });

  const loadSupplier = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/supplier/profile', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setBookings(data.bookings || []);
        setSummary(data.summary);
        if (data.profile) {
          setKycDocs(Array.isArray(data.profile.verificationDocs) ? data.profile.verificationDocs : []);
          setKycNotes(data.profile.verificationNotes || '');
          fetch('/api/supplier/inquiries', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d?.threads) setInquiries(d.threads);
            })
            .catch(() => {});
          setForm({
            companyName: data.profile.companyName || '',
            businessType: data.profile.businessType || 'TOUR_OPERATOR',
            countryCode: data.profile.countryCode || 'EG',
            city: data.profile.city || '',
            contactEmail: data.profile.contactEmail || '',
            contactPhone: data.profile.contactPhone || '',
            website: data.profile.website || '',
            payoutMethod: data.profile.payoutMethod || 'BANK_TRANSFER',
            bio: data.profile.bio || '',
          });
        }
      }
    } catch {
      setError('Failed to load supplier portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadSupplier();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, loadSupplier]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/supplier/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save supplier profile');
      } else {
        setSuccessMsg('Supplier profile saved!');
        await loadSupplier();
      }
    } catch {
      setError('Network error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestPayout = async () => {
    if (!summary || summary.availablePayoutUSD <= 0) return;
    setRequestingPayout(true);
    setError(null);
    try {
      const res = await fetch('/api/supplier/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountUSD: summary.availablePayoutUSD }),
      });
      if (res.ok) {
        setSuccessMsg('Payout request submitted to Talago Finance.');
        await loadSupplier();
      } else {
        const d = await res.json();
        setError(d.error || 'Could not request payout');
      }
    } finally {
      setRequestingPayout(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#070F1E]">
        <Loader2 className="h-8 w-8 animate-spin text-[#00E5FF]" />
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-[80vh] bg-[#070F1E] px-5 py-20 text-center text-white">
        <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-[#0B1528] p-10 shadow-2xl">
          <Building2 className="mx-auto h-12 w-12 text-[#00E5FF]" />
          <p className="mt-4 text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">
            Supplier &amp; Host Portal
          </p>
          <h1 className="mt-3 text-3xl font-black">Partner with TALAGO Globally</h1>
          <p className="mt-3 text-sm text-slate-400">
            List your tours, boutique stays, airport transfers, or concierge services to travelers in 8 languages.
          </p>
          <Link
            href="/auth?returnTo=/supplier"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#E65200] px-7 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-white shadow-lg shadow-[#FF5B00]/25"
          >
            Sign In to Continue
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-5 py-10 text-[#F8FAFC] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">
              Supplier &amp; Host Studio
            </p>
            <h1 className="mt-2 text-3xl font-black text-white">
              {profile ? profile.companyName : 'Register as a Global Supplier'}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage multi-vertical listings, reservations, and automated payouts.
            </p>
          </div>
          {profile && (
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  profile.verificationStatus === 'VERIFIED'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : profile.verificationStatus === 'SUSPENDED'
                    ? 'border-red-500/30 bg-red-500/10 text-red-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                }`}
              >
                {profile.verificationStatus === 'VERIFIED' ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {profile.verificationStatus}
              </span>
              <Link
                href="/supplier/calendar"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:border-[#00E5FF]/40"
              >
                <Clock className="h-3.5 w-3.5 text-[#00E5FF]" />
                Availability Calendar
              </Link>
              <Link
                href="/supplier/listings/new"
                className="inline-flex items-center gap-2 rounded-full border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-4 py-2 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF]/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Submit New Listing
              </Link>
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {!profile ? (
          /* Onboarding Form */
          <form
            onSubmit={handleSaveProfile}
            className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <h2 className="text-xl font-black text-white">Supplier Business Profile</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Company / Host Name *</label>
                <input
                  required
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  placeholder="e.g. Mediterranean Yachts Ltd"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Primary Vertical *</label>
                <select
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                >
                  <option value="TOUR_OPERATOR">Experiences &amp; Tour Operator</option>
                  <option value="HOTEL">Hotel / Villa / Stay Host</option>
                  <option value="TRANSFER_FLEET">Transfers &amp; Private Fleet</option>
                  <option value="SERVICE_PROVIDER">Local Concierge &amp; Services</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Country Code *</label>
                <input
                  required
                  type="text"
                  maxLength={4}
                  value={form.countryCode}
                  onChange={(e) => setForm({ ...form, countryCode: e.target.value.toUpperCase() })}
                  placeholder="EG, AE, IT, TH..."
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Destination City, Dubai, Bali"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Business Email *</label>
                <input
                  required
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Preferred Payout Method</label>
                <select
                  value={form.payoutMethod}
                  onChange={(e) => setForm({ ...form, payoutMethod: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                >
                  <option value="BANK_TRANSFER">Bank Wire Transfer</option>
                  <option value="WISE">Wise</option>
                  <option value="PAYPAL">PayPal</option>
                  <option value="PAYONEER">Payoneer</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#E65200] px-7 py-3 text-xs font-black uppercase tracking-[0.18em] text-white shadow-lg shadow-[#FF5B00]/25 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Supplier Account
            </button>
          </form>
        ) : (
          <>
            {/* Adaptive Host / Operator Mode Banner */}
            {(() => {
              const modeMap: Record<string, { badge: string; title: string; subtitle: string; listingsLabel: string; bookingsLabel: string; ctaLabel: string }> = {
                HOTEL: {
                  badge: 'Property Host OS',
                  title: 'Stays, Villas & Nightly Occupancy Workspace',
                  subtitle: 'Manage nightly rates, check-in/check-out windows, house rules, and guest reservations.',
                  listingsLabel: 'Properties & Units',
                  bookingsLabel: 'Guest Reservations',
                  ctaLabel: 'Add Property / Villa',
                },
                TRANSFER_FLEET: {
                  badge: 'Fleet & Transfer OS',
                  title: 'Airport Pickups, Routes & Fleet Dispatch',
                  subtitle: 'Manage vehicle pricing, route coverage, and scheduled airport/hotel pickups.',
                  listingsLabel: 'Routes & Vehicles',
                  bookingsLabel: 'Pickup Schedule',
                  ctaLabel: 'Add Transfer Route',
                },
                SERVICE_PROVIDER: {
                  badge: 'Service Concierge OS',
                  title: 'Private Guides, Photographers & Local Services',
                  subtitle: 'Manage service packages, availability slots, and client requests.',
                  listingsLabel: 'Service Packages',
                  bookingsLabel: 'Client Orders',
                  ctaLabel: 'Add Service',
                },
                TOUR_OPERATOR: {
                  badge: 'Tour Operator OS',
                  title: 'Experiences, Excursions & Departure Manifests',
                  subtitle: 'Manage daily departures, guide capacity, pickup zones, and traveler bookings.',
                  listingsLabel: 'Experiences',
                  bookingsLabel: 'Departure Manifests',
                  ctaLabel: 'Create Experience',
                },
              };
              const mode = modeMap[profile.businessType] || modeMap.TOUR_OPERATOR;
              return (
                <div className="rounded-3xl border border-[#00E5FF]/20 bg-gradient-to-r from-[#00E5FF]/10 via-[#0B1528] to-[#0B1528] p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00E5FF]/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#00E5FF]">
                      <Sparkles className="h-3 w-3" /> {mode.badge}
                    </span>
                    <h2 className="mt-2 text-lg font-black text-white">{mode.title}</h2>
                    <p className="text-xs text-slate-400">{mode.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/supplier/calendar"
                      className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:border-[#00E5FF]/40"
                    >
                      Rates &amp; Availability
                    </Link>
                    <Link
                      href="/supplier/listings/new"
                      className="rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black text-[#070F1E]"
                    >
                      {mode.ctaLabel}
                    </Link>
                  </div>
                </div>
              );
            })()}

            {/* KPI Summary */}
            {summary && (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Listings</p>
                  <p className="mt-2 text-2xl font-black text-white">{summary.totalListings}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#00E5FF]">Total Bookings</p>
                  <p className="mt-2 text-2xl font-black text-[#00E5FF]">{summary.totalBookings}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Net Earnings</p>
                  <p className="mt-2 text-2xl font-black text-emerald-400">${summary.netEarningsUSD.toFixed(2)}</p>
                  <p className="mt-1 text-[11px] text-slate-500">After {summary.platformFeePercent}% platform fee</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD700]">Available Payout</p>
                  <p className="mt-2 text-2xl font-black text-[#FFD700]">${summary.availablePayoutUSD.toFixed(2)}</p>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
              {([
                { id: 'overview', label: 'Overview' },
                {
                  id: 'listings',
                  label:
                    profile.businessType === 'HOTEL'
                      ? 'Properties & Units'
                      : profile.businessType === 'TRANSFER_FLEET'
                      ? 'Routes & Fleet'
                      : 'Listings',
                },
                {
                  id: 'bookings',
                  label:
                    profile.businessType === 'HOTEL'
                      ? 'Guest Reservations'
                      : profile.businessType === 'TOUR_OPERATOR'
                      ? 'Manifests & Bookings'
                      : 'Bookings',
                },
                { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
                { id: 'kyc', label: 'Verification & KYC' },
                { id: 'payouts', label: 'Payouts' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    activeTab === t.id
                      ? 'bg-[#00E5FF] text-[#070F1E]'
                      : 'border border-white/10 bg-[#0B1528] text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-4">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-[#00E5FF]" />
                    Business Summary
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div><span className="text-slate-400">Business Type:</span> <p className="font-bold text-white">{profile.businessType}</p></div>
                    <div><span className="text-slate-400">Location:</span> <p className="font-bold text-white">{profile.city || '—'}, {profile.countryCode}</p></div>
                    <div><span className="text-slate-400">Payout Method:</span> <p className="font-bold text-white">{profile.payoutMethod || 'BANK_TRANSFER'}</p></div>
                    <div><span className="text-slate-400">Contact:</span> <p className="font-bold text-white">{profile.contactEmail}</p></div>
                  </div>
                </div>
                <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-black text-white flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-[#FFD700]" />
                      Request Earnings Payout
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Available net earnings ready for withdrawal via {profile.payoutMethod || 'BANK_TRANSFER'}.
                    </p>
                  </div>
                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-2xl font-black text-[#FFD700]">
                      ${(summary?.availablePayoutUSD ?? 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      disabled={requestingPayout || !summary || summary.availablePayoutUSD <= 0}
                      onClick={handleRequestPayout}
                      className="rounded-full bg-[#00E5FF] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#070F1E] disabled:opacity-40"
                    >
                      {requestingPayout ? 'Submitting...' : 'Request Payout'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'listings' && (
              <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
                {profile.tours.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    <Ship className="mx-auto mb-3 h-8 w-8 text-[#00E5FF]/50" />
                    No listings linked to your supplier account yet.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {profile.tours.map((t: any) => (
                      <div key={t.id} className="flex items-center justify-between py-3.5 text-sm">
                        <div>
                          <p className="font-bold text-white">{t.translations?.en?.title || t.slug}</p>
                          <p className="text-xs text-slate-400">
                            {t.vertical} · {t.destination?.name || 'Global'} · ${t.adultPrice ?? t.basePriceUSD}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/supplier/listings/${t.id}/edit`}
                            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-white hover:border-[#00E5FF]/40"
                          >
                            Edit
                          </Link>
                          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-bold text-[#00E5FF]">
                            {t.status || 'ACTIVE'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'bookings' && (
              <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
                {bookings.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">No bookings yet.</div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {bookings.map((b: any) => (
                      <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs">
                        <div>
                          <p className="font-mono font-bold text-[#00E5FF]">{b.bookingReference}</p>
                          <p className="font-semibold text-white">{b.tourTitleSnapshot || 'Listing'} — {b.customerName}</p>
                          <p className="text-slate-400">{new Date(b.travelDate).toISOString().split('T')[0]} · {b.guestCount} Pax</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-white">${b.totalPriceUSD}</p>
                          <span className="text-[11px] font-bold text-emerald-400">{b.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'inquiries' && (
              <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-4">
                {inquiries.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    No pre-booking traveler inquiries yet.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {inquiries.map((thread: any) => (
                      <div key={thread.id} className="rounded-2xl border border-white/10 bg-[#070F1E] p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white">{thread.travelerName}</span>
                          <span className="text-slate-500">{new Date(thread.lastMessageAt).toLocaleString()}</span>
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {(thread.messages || []).map((m: any) => (
                            <div
                              key={m.id}
                              className={`rounded-xl px-3 py-2 text-xs max-w-[85%] ${
                                m.sender === 'HOST'
                                  ? 'ml-auto bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/25'
                                  : 'mr-auto bg-white/5 text-slate-200'
                              }`}
                            >
                              {m.body}
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[thread.id] || ''}
                            onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))}
                            placeholder="Reply to traveler..."
                            className="flex-1 rounded-xl border border-white/10 bg-[#0B1528] px-3 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
                          />
                          <button
                            type="button"
                            disabled={sendingReplyId === thread.id || !(replyDrafts[thread.id] || '').trim()}
                            onClick={async () => {
                              setSendingReplyId(thread.id);
                              try {
                                const res = await fetch('/api/supplier/inquiries', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ threadId: thread.id, message: replyDrafts[thread.id] }),
                                });
                                if (res.ok) {
                                  const d = await res.json();
                                  setInquiries((prev) => prev.map((t) => (t.id === thread.id ? d.thread : t)));
                                  setReplyDrafts((prev) => ({ ...prev, [thread.id]: '' }));
                                }
                              } finally {
                                setSendingReplyId(null);
                              }
                            }}
                            className="rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black text-[#070F1E] disabled:opacity-50"
                          >
                            Send Reply
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'kyc' && (
              <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-white">Partner Identity &amp; Business Verification (KYC)</h3>
                    <p className="text-xs text-slate-400">
                      Upload business registration, tourism license, or host ID to earn the Verified Partner badge.
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-bold text-[#00E5FF]">
                    Status: {profile.verificationStatus}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer rounded-xl border border-dashed border-[#00E5FF]/40 bg-[#00E5FF]/10 px-4 py-2.5 text-xs font-bold text-[#00E5FF] hover:bg-[#00E5FF]/20">
                    {uploadingKyc ? 'Uploading...' : '+ Upload Document (Image / PDF)'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      disabled={uploadingKyc}
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingKyc(true);
                        try {
                          const signRes = await fetch('/api/media/sign-upload', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ filename: file.name, contentType: file.type || 'image/jpeg' }),
                          });
                          if (signRes.ok) {
                            const { signedUrl, publicUrl } = await signRes.json();
                            if (signedUrl && publicUrl) {
                              const putRes = await fetch(signedUrl, {
                                method: 'PUT',
                                headers: { 'Content-Type': file.type || 'image/jpeg' },
                                body: file,
                              });
                              if (putRes.ok) setKycDocs((prev) => [...prev, publicUrl].slice(0, 5));
                            }
                          }
                        } finally {
                          setUploadingKyc(false);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                </div>

                {kycDocs.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {kycDocs.map((url, idx) => (
                      <div key={idx} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs">
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-[#00E5FF] hover:underline">
                          Document #{idx + 1}
                        </a>
                        <button
                          type="button"
                          onClick={() => setKycDocs((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-400 hover:text-rose-300 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <textarea
                  rows={2}
                  value={kycNotes}
                  onChange={(e) => setKycNotes(e.target.value)}
                  placeholder="License number, registration notes for Talago Trust & Safety team..."
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#00E5FF]"
                />

                <button
                  type="button"
                  disabled={savingKyc}
                  onClick={async () => {
                    setSavingKyc(true);
                    setSuccessMsg(null);
                    try {
                      const res = await fetch('/api/supplier/kyc', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ verificationDocs: kycDocs, verificationNotes: kycNotes }),
                      });
                      if (res.ok) setSuccessMsg('Verification documents submitted for Admin review.');
                    } finally {
                      setSavingKyc(false);
                    }
                  }}
                  className="rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black text-[#070F1E] disabled:opacity-50"
                >
                  {savingKyc ? 'Saving...' : 'Submit KYC Documents'}
                </button>
              </div>
            )}

            {activeTab === 'payouts' && (
              <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
                {profile.payouts.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-400">
                    <DollarSign className="mx-auto mb-3 h-8 w-8 text-[#FFD700]/50" />
                    No payout requests yet.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {profile.payouts.map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between py-3.5 text-xs">
                        <div>
                          <p className="font-bold text-white">${p.amountUSD.toFixed(2)} via {p.method}</p>
                          <p className="text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</p>
                        </div>
                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-bold text-[#FFD700]">
                          {p.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
