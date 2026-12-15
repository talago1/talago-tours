'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Link2, TrendingUp, Wallet, ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';

export default function AffiliatePortalPage() {
  const [loading, setLoading] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [data, setData] = useState<any>(null);
  const [displayName, setDisplayName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/affiliate/dashboard');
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
        Loading TALAGO Affiliate Portal...
      </main>
    );
  }

  if (disabled) {
    return (
      <main className="min-h-[70vh] bg-[#070F1E] px-4 py-24 text-center text-white">
        <h1 className="text-3xl font-black">Affiliate Program Disabled</h1>
        <p className="mt-2 text-sm text-slate-400">
          The Affiliate Program is currently paused by platform administration.
        </p>
      </main>
    );
  }

  if (unauth) {
    return (
      <main className="min-h-[80vh] bg-[#070F1E] px-4 py-16 text-white">
        <div className="mx-auto max-w-4xl rounded-[2rem] border border-white/10 bg-[#0B1528] p-8 sm:p-12 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#00E5FF]">
            TALAGO Travel Agent &amp; Creator Program
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-black">Affiliate Portal</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
            Earn verified commissions on both Experiences and Stays bookings. Generate referral links, monitor real-time visits &amp; conversions, and request payouts.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4">
              <Link2 className="h-5 w-5 text-[#00E5FF]" />
              <h2 className="mt-2 text-sm font-bold">Referral Links</h2>
              <p className="mt-1 text-xs text-slate-400">Share tracked links for any Experience or Stay.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4">
              <TrendingUp className="h-5 w-5 text-[#EAB308]" />
              <h2 className="mt-2 text-sm font-bold">Verified Attribution</h2>
              <p className="mt-1 text-xs text-slate-400">Anti-duplication tracking &amp; live conversion status.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#070F1E] p-4">
              <Wallet className="h-5 w-5 text-emerald-400" />
              <h2 className="mt-2 text-sm font-bold">Payout Withdrawals</h2>
              <p className="mt-1 text-xs text-slate-400">Withdraw approved commissions cleanly.</p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/auth?next=/affiliate&mode=register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-6 py-3 text-sm font-black text-[#070F1E] transition hover:bg-[#33ECFF]"
            >
              <span>Join Affiliate Program</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/auth?next=/affiliate"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <span>Sign In to Existing Account</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!data?.affiliate) {
    return (
      <main className="min-h-[80vh] bg-[#070F1E] px-4 py-16 text-white">
        <div className="mx-auto max-w-xl rounded-[2rem] border border-white/10 bg-[#0B1528] p-8 shadow-2xl">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
            Affiliate Registration
          </p>
          <h1 className="mt-1 text-2xl font-black">Apply for TALAGO Affiliate Program</h1>
          <form
            className="mt-6 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch('/api/affiliate/dashboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action: 'registerAffiliate',
                  displayName,
                  websiteUrl,
                }),
              });
              load();
            }}
          >
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Travel Agency, Creator, or Partner Name *"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="Website or Social Profile URL (optional)"
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-4 py-3 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#00E5FF] px-5 py-3 text-sm font-black text-[#070F1E] hover:bg-[#33ECFF]"
            >
              Submit Affiliate Application
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 border-b border-white/10 pb-6">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
            TALAGO Affiliate Portal · {data.affiliate.status}
          </p>
          <h1 className="mt-1 text-3xl font-black">{data.affiliate.displayName}</h1>
          <p className="mt-2 text-sm text-slate-300">
            Referral Code:{' '}
            <code className="rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1 font-mono text-[#00E5FF]">
              {data.affiliate.referralCode}
            </code>
          </p>
        </header>

        {msg && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 p-3 text-sm text-[#00E5FF]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
            <p className="text-xs text-slate-400">Tracked Visits</p>
            <p className="mt-1 text-3xl font-black">{data.clicksCount}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
            <p className="text-xs text-slate-400">Conversions</p>
            <p className="mt-1 text-3xl font-black">{data.conversions?.length || 0}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5">
            <p className="text-xs text-slate-400">Available Balance</p>
            <p className="mt-1 text-3xl font-black text-[#00E5FF]">
              {formatMinorMoney(BigInt(data.availableBalanceMinor || '0'), 'USD')}
            </p>
          </div>
        </div>

        <form
          className="flex max-w-md gap-2 rounded-2xl border border-white/10 bg-[#0B1528] p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/affiliate/dashboard', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'requestWithdrawal', amount: withdrawAmount }),
            });
            const json = await res.json();
            setMsg(res.ok ? 'Withdrawal request submitted.' : json.error || 'Request failed');
            if (res.ok) {
              setWithdrawAmount('');
              load();
            }
          }}
        >
          <input
            required
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            placeholder="Withdrawal amount (USD)"
            className="flex-1 rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#00E5FF] px-5 py-2 text-xs font-black text-[#070F1E]"
          >
            Request Payout
          </button>
        </form>
      </div>
    </main>
  );
}
