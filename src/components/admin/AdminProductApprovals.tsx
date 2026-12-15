'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, X, Plus, RefreshCw } from 'lucide-react';

export default function AdminProductApprovals() {
  const [experiences, setExperiences] = useState<any[]>([]);
  const [stays, setStays] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'SUBMITTED'>('ALL');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [eRes, sRes, pRes] = await Promise.all([
        fetch('/api/admin/experiences'),
        fetch('/api/admin/stays'),
        fetch('/api/admin/partners/manage'),
      ]);
      if (eRes.ok) setExperiences((await eRes.json()).experiences || []);
      if (sRes.ok) setStays((await sRes.json()).stays || []);
      if (pRes.ok) {
        const p = await pRes.json();
        setSuppliers(p.suppliers || []);
        setAffiliates(p.affiliates || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateApproval = async (domain: 'experiences' | 'stays', id: string, targetStatus: string) => {
    const res = await fetch(`/api/admin/${domain}/${id}/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetStatus }),
    });
    if (res.ok) {
      setMsg(`Updated listing -> ${targetStatus}`);
      load();
    }
  };

  const updatePartner = async (type: 'SUPPLIER' | 'AFFILIATE', id: string, status: string) => {
    const res = await fetch('/api/admin/partners/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, status }),
    });
    if (res.ok) {
      setMsg(`Updated ${type} -> ${status}`);
      load();
    }
  };

  const filteredExp = filter === 'SUBMITTED' ? experiences.filter((e) => e.approvalStatus === 'SUBMITTED') : experiences;
  const filteredStays = filter === 'SUBMITTED' ? stays.filter((s) => s.approvalStatus === 'SUBMITTED') : stays;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-white/10 bg-[#0B1528] p-6 text-white">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#00E5FF]">
              Products &amp; Supplier Approvals Queue
            </p>
            <h2 className="mt-1 text-xl font-black">
              Experiences ({experiences.length}) · Stays &amp; Properties ({stays.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter(filter === 'ALL' ? 'SUBMITTED' : 'ALL')}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200"
            >
              {filter === 'ALL' ? 'Filter: Pending Review' : 'Show All'}
            </button>
            <button
              type="button"
              onClick={load}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <Link
              href="/admin/tours/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-black text-[#070F1E]"
            >
              <Plus className="h-4 w-4" />
              Create Product
            </Link>
          </div>
        </div>

        {msg && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300">
            {msg}
          </div>
        )}

        {loading ? (
          <p className="text-xs text-slate-400">Loading products and approvals...</p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Experiences ({filteredExp.length})
              </h3>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {filteredExp.slice(0, 20).map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {e.translations?.[0]?.title || e.slug}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {e.category} · {e.approvalStatus}
                        {e.supplier?.businessName ? ` · by ${e.supplier.businessName}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {e.approvalStatus !== 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => updateApproval('experiences', e.id, 'PUBLISHED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
                        >
                          <Check className="h-3 w-3" /> Publish
                        </button>
                      )}
                      {e.approvalStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => updateApproval('experiences', e.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-300"
                        >
                          <X className="h-3 w-3" /> Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Stays &amp; Properties ({filteredStays.length})
              </h3>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {filteredStays.slice(0, 20).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {s.translations?.[0]?.title || s.slug}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {s.purpose} · {s.propertyType} · {s.approvalStatus}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {s.approvalStatus !== 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => updateApproval('stays', s.id, 'PUBLISHED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
                        >
                          <Check className="h-3 w-3" /> Publish
                        </button>
                      )}
                      {s.approvalStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => updateApproval('stays', s.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-300"
                        >
                          <X className="h-3 w-3" /> Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {(suppliers.some((s) => s.status === 'PENDING') || affiliates.some((a) => a.status === 'PENDING')) && (
          <div className="mt-6 border-t border-white/10 pt-4">
            <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-[#EAB308]">
              Pending Supplier &amp; Affiliate Applications
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {suppliers
                .filter((s) => s.status === 'PENDING')
                .map((sup) => (
                  <div key={sup.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs">
                    <span>Supplier: <strong>{sup.businessName}</strong></span>
                    <button
                      type="button"
                      onClick={() => updatePartner('SUPPLIER', sup.id, 'APPROVED')}
                      className="rounded-lg bg-[#00E5FF] px-3 py-1 font-black text-[#070F1E]"
                    >
                      Approve
                    </button>
                  </div>
                ))}
              {affiliates
                .filter((a) => a.status === 'PENDING')
                .map((aff) => (
                  <div key={aff.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs">
                    <span>Affiliate: <strong>{aff.displayName}</strong> ({aff.referralCode})</span>
                    <button
                      type="button"
                      onClick={() => updatePartner('AFFILIATE', aff.id, 'APPROVED')}
                      className="rounded-lg bg-[#00E5FF] px-3 py-1 font-black text-[#070F1E]"
                    >
                      Approve
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
