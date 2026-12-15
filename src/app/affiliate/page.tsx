'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatMinorMoney } from '@/core/money/money';

export default function AffiliatePortalPage() {
  const [loading, setLoading] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [data, setData] = useState<any>(null);
  const [displayName, setDisplayName] = useState('');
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
    return <main className="mx-auto max-w-5xl px-4 py-16 text-sm text-slate-500">Loading Affiliate Portal...</main>;
  }

  if (disabled) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Affiliate Program Disabled</h1>
      </main>
    );
  }

  if (unauth) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to Affiliate Portal</h1>
        <Link href="/auth?next=/affiliate" className="mt-4 inline-flex rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </main>
    );
  }

  if (!data?.affiliate) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Join the TALAGO Affiliate Program</h1>
        <form
          className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch('/api/affiliate/dashboard', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'registerAffiliate', displayName }),
            });
            load();
          }}
        >
          <input
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Agency or Partner Display Name"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button type="submit" className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white">
            Apply for Affiliate Account
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
          TALAGO Affiliate Portal · {data.affiliate.status}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          {data.affiliate.displayName}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Referral Code: <code className="rounded bg-slate-100 px-2 py-0.5 font-mono dark:bg-slate-800">{data.affiliate.referralCode}</code>
        </p>
      </header>

      {msg && (
        <div className="mb-6 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          {msg}
        </div>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Tracked Visits</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{data.clicksCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Conversions</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{data.conversions?.length || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Available Balance</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {formatMinorMoney(BigInt(data.availableBalanceMinor || '0'), 'USD')}
          </p>
        </div>
      </div>

      <form
        className="flex max-w-md gap-2"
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
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white">
          Request Payout
        </button>
      </form>
    </main>
  );
}
