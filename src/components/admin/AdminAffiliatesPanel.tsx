'use client';

import { useEffect, useState } from 'react';
import { DollarSign, Loader2, MousePointerClick, TrendingUp, Users } from 'lucide-react';

export default function AdminAffiliatesPanel() {
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/affiliates')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAffiliates(d.affiliates || []);
          setPayouts(d.payouts || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const updateAffiliate = async (id: string, status: string) => {
    const res = await fetch('/api/admin/affiliates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'affiliate', id, status }),
    });
    if (res.ok) {
      setAffiliates((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    }
  };

  const updatePayout = async (id: string, status: string) => {
    const res = await fetch('/api/admin/affiliates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'payout', id, status }),
    });
    if (res.ok) {
      setPayouts((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-lg font-black text-white">Registered Affiliates ({affiliates.length})</h2>
        {affiliates.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-10 text-center text-sm text-slate-400">
            <Users className="mx-auto h-8 w-8 text-slate-500 mb-2" />
            No affiliates registered yet.
          </div>
        ) : (
          <div className="space-y-3">
            {affiliates.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-[#00E5FF]">{a.code}</span>
                    <span className="font-bold text-white">{a.name}</span>
                    <span className="text-xs text-slate-400">({a.email})</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MousePointerClick className="h-3.5 w-3.5 text-[#00E5FF]" /> {a.clicks} clicks
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-400" /> {a.conversions} conversions
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#FFD700]">
                      <DollarSign className="h-3.5 w-3.5" /> ${(a.earningsMinor / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                <select
                  value={a.status}
                  onChange={(e) => updateAffiliate(a.id, e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-bold text-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PAUSED">PAUSED</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </section>

      {payouts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-black text-white">Affiliate Payout Requests ({payouts.length})</h2>
          <div className="space-y-3">
            {payouts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <span className="font-mono text-xs font-black text-[#FFD700]">{p.code}</span>
                  <span className="ml-2 text-sm font-bold text-white">${(p.amountMinor / 100).toFixed(2)}</span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {p.method} · {p.destination}
                  </p>
                </div>
                <select
                  value={p.status}
                  onChange={(e) => updatePayout(p.id, e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-bold text-white"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="PAID">PAID</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
