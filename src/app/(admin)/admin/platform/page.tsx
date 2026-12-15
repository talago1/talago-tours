'use client';

import React, { useEffect, useState } from 'react';

export default function AdminPlatformPage() {
  const [tab, setTab] = useState<'flags' | 'approvals' | 'partners' | 'audit'>('flags');
  const [flags, setFlags] = useState<any[]>([]);
  const [experiences, setExperiences] = useState<any[]>([]);
  const [stays, setStays] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [affiliates, setAffiliates] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [flagsRes, expRes, stayRes, partRes, auditRes] = await Promise.all([
        fetch('/api/admin/feature-flags'),
        fetch('/api/admin/experiences'),
        fetch('/api/admin/stays'),
        fetch('/api/admin/partners/manage'),
        fetch('/api/admin/audit-logs?limit=40'),
      ]);
      if (flagsRes.ok) setFlags((await flagsRes.json()).flags || []);
      if (expRes.ok) setExperiences((await expRes.json()).experiences || []);
      if (stayRes.ok) setStays((await stayRes.json()).stays || []);
      if (partRes.ok) {
        const p = await partRes.json();
        setSuppliers(p.suppliers || []);
        setAffiliates(p.affiliates || []);
      }
      if (auditRes.ok) setAuditLogs((await auditRes.json()).logs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleFlag = async (key: string, enabled: boolean) => {
    const res = await fetch('/api/admin/feature-flags', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, enabled }),
    });
    if (res.ok) {
      setMsg(`Updated ${key} = ${enabled}`);
      loadAll();
    }
  };

  const transitionListing = async (domain: 'experiences' | 'stays', id: string, targetStatus: string) => {
    const res = await fetch(`/api/admin/${domain}/${id}/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetStatus }),
    });
    if (res.ok) {
      setMsg(`Listing ${id} -> ${targetStatus}`);
      loadAll();
    }
  };

  const updatePartner = async (type: 'SUPPLIER' | 'AFFILIATE', id: string, status: string) => {
    const res = await fetch('/api/admin/partners/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, status }),
    });
    if (res.ok) {
      setMsg(`${type} ${id} -> ${status}`);
      loadAll();
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            TALAGO Platform Control
          </h1>
          <p className="text-sm text-slate-500">
            Central feature switches, Experience/Stay approvals, Partner approvals, and Audit Logs.
          </p>
        </div>
        <div className="flex gap-2">
          {(['flags', 'approvals', 'partners', 'audit'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                tab === t
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-900">
          {msg}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading platform controls...</p>
      ) : (
        <>
          {tab === 'flags' && (
            <div className="grid gap-3 md:grid-cols-2">
              {flags.map((flag) => (
                <div
                  key={flag.key}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {flag.key}
                    </p>
                    <p className="text-xs text-slate-500">{flag.description || flag.scope}</p>
                  </div>
                  <button
                    onClick={() => toggleFlag(flag.key, !flag.enabled)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      flag.enabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {flag.enabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'approvals' && (
            <div className="grid gap-6 md:grid-cols-2">
              <section className="space-y-3">
                <h2 className="text-base font-bold">Experiences ({experiences.length})</h2>
                {experiences.map((e) => (
                  <div key={e.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{e.translations?.[0]?.title || e.slug}</p>
                        <p className="text-xs text-slate-500">{e.approvalStatus}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => transitionListing('experiences', e.id, 'PUBLISHED')}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Publish
                        </button>
                        <button
                          onClick={() => transitionListing('experiences', e.id, 'REJECTED')}
                          className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold">Stays & Properties ({stays.length})</h2>
                {stays.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{s.translations?.[0]?.title || s.slug}</p>
                        <p className="text-xs text-slate-500">
                          {s.purpose} · {s.approvalStatus}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => transitionListing('stays', s.id, 'PUBLISHED')}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Publish
                        </button>
                        <button
                          onClick={() => transitionListing('stays', s.id, 'REJECTED')}
                          className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {tab === 'partners' && (
            <div className="grid gap-6 md:grid-cols-2">
              <section className="space-y-3">
                <h2 className="text-base font-bold">Suppliers ({suppliers.length})</h2>
                {suppliers.map((sup) => (
                  <div key={sup.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <p className="font-semibold">{sup.businessName}</p>
                      <p className="text-xs text-slate-500">{sup.status}</p>
                    </div>
                    <button
                      onClick={() => updatePartner('SUPPLIER', sup.id, 'APPROVED')}
                      className="rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Approve
                    </button>
                  </div>
                ))}
              </section>
              <section className="space-y-3">
                <h2 className="text-base font-bold">Affiliates ({affiliates.length})</h2>
                {affiliates.map((aff) => (
                  <div key={aff.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                      <p className="font-semibold">{aff.displayName} ({aff.referralCode})</p>
                      <p className="text-xs text-slate-500">{aff.status}</p>
                    </div>
                    <button
                      onClick={() => updatePartner('AFFILIATE', aff.id, 'APPROVED')}
                      className="rounded bg-sky-600 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Approve
                    </button>
                  </div>
                ))}
              </section>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <span>
                    <strong>{log.action}</strong> · {log.entityType} {log.entityId || ''}
                  </span>
                  <span className="text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
