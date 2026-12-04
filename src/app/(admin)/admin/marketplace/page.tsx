'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Layers,
  Loader2,
  ShieldCheck,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';

export default function AdminMarketplacePage() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'listings' | 'suppliers' | 'affiliates' | 'payouts'>('listings');
  const [supplierListings, setSupplierListings] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/marketplace', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setSupplierListings(data.supplierListings || []);
        setSuppliers(data.suppliers || []);
        setAffiliates(data.affiliates || []);
        setPayouts(data.payouts || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateEntity = async (
    entityType: 'LISTING' | 'SUPPLIER' | 'AFFILIATE' | 'PAYOUT',
    id: string,
    status?: string,
    extra?: Record<string, unknown>,
  ) => {
    setBusyId(id);
    try {
      const res = await fetch('/api/admin/marketplace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType, id, ...(status ? { status } : {}), ...(extra || {}) }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#070F1E] px-5 py-8 text-[#F8FAFC] sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#00E5FF]">
            Super Admin Governance
          </p>
          <h1 className="mt-2 text-2xl font-black text-white">
            Multi-Vendor Suppliers, Affiliates &amp; Payouts
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Verify global suppliers, manage travel agent tiers, and process payout requests.
          </p>
        </div>

        {/* Summary Pills */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setTab('listings')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === 'listings' ? 'bg-[#00E5FF] text-[#070F1E]' : 'border border-white/10 bg-[#0B1528] text-slate-300'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Supplier Listings ({supplierListings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === 'suppliers' ? 'bg-[#00E5FF] text-[#070F1E]' : 'border border-white/10 bg-[#0B1528] text-slate-300'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Suppliers ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('affiliates')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === 'affiliates' ? 'bg-[#00E5FF] text-[#070F1E]' : 'border border-white/10 bg-[#0B1528] text-slate-300'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Travel Agents &amp; Affiliates ({affiliates.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payouts')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === 'payouts' ? 'bg-[#00E5FF] text-[#070F1E]' : 'border border-white/10 bg-[#0B1528] text-slate-300'
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            Payout Requests ({payouts.length})
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[#00E5FF]" />
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6">
            {tab === 'listings' && (
              supplierListings.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No supplier listings submitted yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {supplierListings.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
                      <div>
                        <p className="text-sm font-black text-white">
                          {item.translations?.en?.title || item.slug}
                        </p>
                        <p className="text-slate-400">
                          {item.vertical} · {item.destination?.name || 'Global'} · ${item.basePriceUSD} · By {item.supplier?.companyName || 'Supplier'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-3 py-1 font-bold ${
                          item.status === 'ACTIVE'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : item.status === 'PENDING_REVIEW'
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                            : 'border-white/10 bg-white/5 text-slate-300'
                        }`}>
                          {item.status}
                        </span>
                        <Link
                          href={`/admin/tours/${item.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-bold text-white hover:border-[#00E5FF]/40"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Full Editor
                        </Link>
                        {item.status !== 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => updateEntity('LISTING', item.id, 'ACTIVE')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-[#070F1E]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Publish
                          </button>
                        )}
                        {item.status !== 'HIDDEN' && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => updateEntity('LISTING', item.id, 'HIDDEN')}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-bold text-red-300"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'suppliers' && (
              suppliers.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No supplier accounts registered yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {suppliers.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
                      <div>
                        <p className="text-sm font-black text-white">{s.companyName}</p>
                        <p className="text-slate-400">
                          {s.businessType} · {s.city || '—'}, {s.countryCode} · {s.contactEmail} · {s._count?.tours ?? 0} listings
                        </p>
                        {Array.isArray(s.verificationDocs) && s.verificationDocs.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            {s.verificationDocs.map((docUrl: string, idx: number) => (
                              <a
                                key={idx}
                                href={docUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-md border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2 py-0.5 text-[10px] font-bold text-[#00E5FF] hover:underline"
                              >
                                KYC Doc #{idx + 1}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-bold text-[#00E5FF]">
                          {s.verificationStatus}
                        </span>
                        {s.verificationStatus === 'VERIFIED' && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => updateEntity('SUPPLIER', s.id, undefined, { isSuperhost: !s.isSuperhost })}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold ${
                              s.isSuperhost
                                ? 'bg-amber-400 text-[#070F1E]'
                                : 'border border-amber-400/30 bg-amber-500/10 text-amber-300'
                            }`}
                          >
                            {s.isSuperhost ? 'Superhost ★' : 'Grant Superhost'}
                          </button>
                        )}
                        {s.verificationStatus !== 'VERIFIED' && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => updateEntity('SUPPLIER', s.id, 'VERIFIED')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-[#070F1E]"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Verify
                          </button>
                        )}
                        {s.verificationStatus !== 'SUSPENDED' && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => updateEntity('SUPPLIER', s.id, 'SUSPENDED')}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-bold text-red-300"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'affiliates' && (
              affiliates.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No travel agents or affiliates registered yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {affiliates.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
                      <div>
                        <p className="text-sm font-black text-white">
                          {a.agencyName} <span className="font-mono text-[#00E5FF]">({a.referralCode})</span>
                        </p>
                        <p className="text-slate-400">
                          Tier: {a.tier} · Referrals: {a._count?.referrals ?? 0} · Payout: {a.payoutMethod || 'BANK_TRANSFER'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-bold text-[#FFD700]">
                          {a.status}
                        </span>
                        {a.status !== 'VERIFIED' && (
                          <button
                            type="button"
                            disabled={busyId === a.id}
                            onClick={() => updateEntity('AFFILIATE', a.id, 'VERIFIED')}
                            className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-[#070F1E]"
                          >
                            Approve
                          </button>
                        )}
                        {a.status !== 'SUSPENDED' && (
                          <button
                            type="button"
                            disabled={busyId === a.id}
                            onClick={() => updateEntity('AFFILIATE', a.id, 'SUSPENDED')}
                            className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-bold text-red-300"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'payouts' && (
              payouts.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">No payout requests yet.</p>
              ) : (
                <div className="divide-y divide-white/10">
                  {payouts.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs">
                      <div>
                        <p className="text-sm font-black text-[#FFD700]">
                          ${p.amountUSD.toFixed(2)} — {p.recipientType}
                        </p>
                        <p className="text-slate-400">
                          {p.supplier?.companyName || p.affiliate?.agencyName || 'Partner'} · {p.method} · {new Date(p.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-bold text-white">
                          {p.status}
                        </span>
                        {p.status === 'REQUESTED' && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => updateEntity('PAYOUT', p.id, 'PAID')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-[#070F1E]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => updateEntity('PAYOUT', p.id, 'REJECTED')}
                              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 font-bold text-red-300"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </main>
  );
}
