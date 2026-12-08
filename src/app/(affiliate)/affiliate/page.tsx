'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  DollarSign,
  Link2,
  Loader2,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AffiliatePortalPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [profile, setProfile] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [quoteClient, setQuoteClient] = useState('');
  const [quotePath, setQuotePath] = useState('/tours?vertical=EXPERIENCE');
  const [quoteNote, setQuoteNote] = useState('Curated experiences & private stays with instant confirmation on Talago.');
  const [form, setForm] = useState({
    agencyName: '',
    referralCode: '',
    payoutMethod: 'BANK_TRANSFER',
  });

  const loadAffiliate = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/affiliate/profile', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setSummary(data.summary);
      }
    } catch {
      setError('Failed to load affiliate portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadAffiliate();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, loadAffiliate]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/affiliate/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed');
      } else {
        setSuccessMsg('Travel Agent / Affiliate account activated!');
        await loadAffiliate();
      }
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestPayout = async () => {
    if (!summary || summary.availablePayoutUSD <= 0) return;
    setRequestingPayout(true);
    try {
      const res = await fetch('/api/affiliate/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountUSD: summary.availablePayoutUSD }),
      });
      if (res.ok) {
        setSuccessMsg('Payout request submitted!');
        await loadAffiliate();
      }
    } finally {
      setRequestingPayout(false);
    }
  };

  const copyLink = (key: string, path: string) => {
    if (!profile?.referralCode || typeof window === 'undefined') return;
    const url = `${window.location.origin}${path}${path.includes('?') ? '&' : '?'}ref=${profile.referralCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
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
          <TrendingUp className="mx-auto h-12 w-12 text-[#FFD700]" />
          <p className="mt-4 text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">
            Travel Agent &amp; Affiliate Program
          </p>
          <h1 className="mt-3 text-3xl font-black">Earn Commissions Worldwide</h1>
          <p className="mt-3 text-sm text-slate-400">
            Share curated experiences, stays, and transfers with your clients and earn recurring commission on every confirmed booking.
          </p>
          <Link
            href="/auth?returnTo=/affiliate"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#E65200] px-7 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-white shadow-lg shadow-[#FF5B00]/25"
          >
            Sign In to Join
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-5 py-10 text-[#F8FAFC] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-[#00E5FF]">
            Travel Agent &amp; Affiliate Hub
          </p>
          <h1 className="mt-2 text-3xl font-black text-white">
            {profile ? `${profile.agencyName} (${profile.referralCode})` : 'Join the Talago Affiliate Network'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            30-day cookie attribution across Experiences, Stays, Transfers, and Services.
          </p>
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
          <form
            onSubmit={handleRegister}
            className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <h2 className="text-xl font-black text-white">Create Your Agent / Affiliate Profile</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Agency or Creator Name *</label>
                <input
                  required
                  type="text"
                  value={form.agencyName}
                  onChange={(e) => setForm({ ...form, agencyName: e.target.value })}
                  placeholder="e.g. Horizon Travel Agency"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Preferred Referral Code</label>
                <input
                  type="text"
                  maxLength={16}
                  value={form.referralCode}
                  onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })}
                  placeholder="e.g. HORIZON10 (auto-generated if blank)"
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm font-mono text-[#00E5FF] outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Payout Method</label>
                <select
                  value={form.payoutMethod}
                  onChange={(e) => setForm({ ...form, payoutMethod: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-2.5 text-sm text-white outline-none focus:border-[#00E5FF]"
                >
                  <option value="BANK_TRANSFER">Bank Wire Transfer</option>
                  <option value="WISE">Wise</option>
                  <option value="PAYPAL">PayPal</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#E65200] px-7 py-3 text-xs font-black uppercase tracking-[0.18em] text-white shadow-lg shadow-[#FF5B00]/25"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Activate Affiliate Account
            </button>
          </form>
        ) : (
          <>
            {/* KPI Row */}
            {summary && (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Commission Rate</p>
                  <p className="mt-2 text-2xl font-black text-[#00E5FF]">{summary.commissionRate}%</p>
                  <p className="mt-1 text-[11px] text-slate-500">Tier: {profile.tier}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Referred Bookings</p>
                  <p className="mt-2 text-2xl font-black text-white">{summary.totalBookings}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Approved Commission</p>
                  <p className="mt-2 text-2xl font-black text-emerald-400">${summary.approvedCommissionUSD.toFixed(2)}</p>
                  <p className="mt-1 text-[11px] text-slate-500">Pending: ${summary.pendingCommissionUSD.toFixed(2)}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD700]">Available Payout</p>
                    <p className="mt-2 text-2xl font-black text-[#FFD700]">${summary.availablePayoutUSD.toFixed(2)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={requestingPayout || summary.availablePayoutUSD <= 0}
                    onClick={handleRequestPayout}
                    className="mt-3 rounded-full bg-[#00E5FF] px-3 py-1.5 text-[11px] font-black uppercase text-[#070F1E] disabled:opacity-40"
                  >
                    {requestingPayout ? 'Requesting...' : 'Request Payout'}
                  </button>
                </div>
              </div>
            )}

            {/* 1-Click Referral Link Generator */}
            <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 space-y-4">
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Link2 className="h-4 w-4 text-[#00E5FF]" />
                1-Click Referral Links
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { key: 'home', label: 'Global Homepage', path: '/' },
                  { key: 'destinations', label: 'Destinations Hub', path: '/destinations' },
                  { key: 'exp', label: 'Experiences & Tours', path: '/tours?vertical=EXPERIENCE' },
                  { key: 'stays', label: 'Stays & Villas', path: '/tours?vertical=STAY' },
                  { key: 'transfers', label: 'Transfers & Rides', path: '/tours?vertical=TRANSFER' },
                  { key: 'services', label: 'Local Services', path: '/tours?vertical=SERVICE' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => copyLink(item.key, item.path)}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-left text-xs transition hover:border-[#00E5FF]/40"
                  >
                    <div>
                      <p className="font-bold text-white">{item.label}</p>
                      <p className="font-mono text-[11px] text-slate-400">?ref={profile.referralCode}</p>
                    </div>
                    {copiedKey === item.key ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                        <Check className="h-4 w-4" /> Copied
                      </span>
                    ) : (
                      <Copy className="h-4 w-4 text-[#00E5FF]" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Client Quote Builder & QR Studio */}
            {(() => {
              const origin = typeof window !== 'undefined' ? window.location.origin : 'https://talago-tours.com';
              const cleanPath = quotePath.startsWith('/') ? quotePath : `/${quotePath}`;
              const trackedUrl = `${origin}${cleanPath}${cleanPath.includes('?') ? '&' : '?'}ref=${profile.referralCode}`;
              const quoteText = `Hi${quoteClient.trim() ? ` ${quoteClient.trim()}` : ''}, here is your curated Talago link: ${trackedUrl}${quoteNote.trim() ? `\n\n${quoteNote.trim()}` : ''}`;
              const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(trackedUrl)}`;
              return (
                <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-center">
                  <div className="space-y-4">
                    <h2 className="text-base font-black text-white flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      Client Quote Builder &amp; QR Studio
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={quoteClient}
                        onChange={(e) => setQuoteClient(e.target.value)}
                        placeholder="Client name (optional)"
                        className="rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                      />
                      <select
                        value={quotePath}
                        onChange={(e) => setQuotePath(e.target.value)}
                        className="rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                      >
                        <option value="/tours?vertical=EXPERIENCE">Experiences &amp; Tours</option>
                        <option value="/tours?vertical=STAY">Stays &amp; Villas</option>
                        <option value="/tours?vertical=TRANSFER">Transfers &amp; Pickups</option>
                        <option value="/tours?vertical=SERVICE">Local Services</option>
                        <option value="/destinations">Destinations Hub</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={quoteNote}
                      onChange={(e) => setQuoteNote(e.target.value)}
                      placeholder="Personal recommendation note..."
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400 resize-none"
                    />
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(quoteText);
                          setCopiedKey('quote');
                          setTimeout(() => setCopiedKey(null), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-[#070F1E]"
                      >
                        {copiedKey === 'quote' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === 'quote' ? 'Quote Copied' : 'Copy Client Quote'}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(quoteText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        Share via WhatsApp
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- legacy preview/avatar img; migrates to next/image in P2-P4 */}
                    <img src={qrSrc} alt="Agent Referral QR" className="h-32 w-32" />
                    <span className="mt-1.5 text-[10px] font-black uppercase tracking-wider text-slate-800">
                      REF: {profile.referralCode}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Referral Ledger */}
            <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
              <h2 className="text-base font-black text-white mb-4 flex items-center gap-2">
                <Users className="h-4 w-4 text-[#FFD700]" />
                Referred Bookings Ledger
              </h2>
              {profile.referrals.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Share any link above to start tracking referred bookings and commissions.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {profile.referrals.map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between py-3 text-xs">
                      <div>
                        <p className="font-mono font-bold text-[#00E5FF]">{r.bookingReference || r.bookingId}</p>
                        <p className="text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-400">+${r.commissionAmountUSD.toFixed(2)}</p>
                        <span className="text-[11px] text-slate-300">{r.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
