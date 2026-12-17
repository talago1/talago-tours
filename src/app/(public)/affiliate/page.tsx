'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Copy, Check, DollarSign, MousePointerClick, TrendingUp, Users, Loader2, Sparkles } from 'lucide-react';

export default function AffiliatePortalPage() {
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [channel, setChannel] = useState('Travel Blog / Instagram');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/affiliate')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setEnabled(Boolean(d.enabled));
          setProfile(d.profile || null);
          setPayouts(d.payouts || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/affiliate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, channel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setProfile(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#070F1E] flex items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#00E5FF]" />
      </main>
    );
  }

  if (!enabled) {
    return (
      <main className="min-h-[70vh] bg-[#070F1E] px-4 py-24 text-center text-white">
        <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#0B1528] p-8">
          <h1 className="text-2xl font-black">Affiliate Program Paused</h1>
          <p className="mt-2 text-sm text-slate-400">
            The TALAGO Affiliate Program is currently disabled by Admin.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black text-[#070F1E]"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://talago-tours.com';
  const referralUrl = profile ? `${origin}/?ref=${profile.code}` : '';

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 py-16 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="rounded-3xl border border-white/10 bg-gradient-to-r from-[#0B1528] to-[#070F1E] p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            TALAGO Partner &amp; Affiliate Program
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-black">
            Earn 10% Commission on Experiences &amp; Stays
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Share curated Red Sea, Nile Valley, and global stays with your audience and track conversions in real time.
          </p>
        </header>

        {!profile ? (
          <form onSubmit={handleRegister} className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 sm:p-8 space-y-4 max-w-xl">
            <h2 className="text-xl font-black">Join as an Affiliate</h2>
            {error && <div className="rounded-xl bg-red-500/15 p-3 text-xs text-red-300">{error}</div>}
            <input
              required
              type="text"
              placeholder="Full Name or Agency *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <input
              required
              type="email"
              placeholder="Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <input
              type="text"
              placeholder="Primary Channel (Blog, YouTube, Travel Agency)"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-6 py-3 text-sm font-black text-[#070F1E] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create My Referral Link
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#00E5FF]/30 bg-[#0B1528] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">Your Referral Link</p>
                <p className="mt-1 font-mono text-sm text-white break-all">{referralUrl}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(referralUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-2.5 text-xs font-black text-[#070F1E] shrink-0"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Referral Clicks</span>
                  <MousePointerClick className="h-4 w-4 text-[#00E5FF]" />
                </div>
                <p className="mt-2 text-2xl font-black">{profile.clicks}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Confirmed Conversions</span>
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-black">{profile.conversions}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Commission Balance</span>
                  <DollarSign className="h-4 w-4 text-[#FFD700]" />
                </div>
                <p className="mt-2 text-2xl font-black text-[#FFD700]">
                  ${(profile.earningsMinor / 100).toFixed(2)}
                </p>
              </div>
            </div>

            {payouts.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
                <h2 className="text-sm font-black uppercase tracking-wider text-slate-300 mb-3">
                  Payout Requests ({payouts.length})
                </h2>
                <div className="space-y-2 text-xs text-slate-300">
                  {payouts.map((p) => (
                    <div key={p.id} className="flex justify-between border-b border-white/5 pb-2">
                      <span>{p.method} · {p.createdAt.slice(0, 10)}</span>
                      <span className="font-bold text-[#FFD700]">${(p.amountMinor / 100).toFixed(2)} ({p.status})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
