'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, MapPin, Plus, ExternalLink, Loader2 } from 'lucide-react';

export interface AdminStaySummary {
  id: string;
  slug: string;
  title: string;
  purpose: string;
  propertyType: string;
  city: string | null;
  countryCode: string;
  currency: string;
  priceDisplay: string;
  status: string;
  coverImage: string | null;
  bedrooms: number;
  maxGuests: number;
}

interface AdminStaysTabProps {
  initialStays: AdminStaySummary[];
}

export default function AdminStaysTab({ initialStays }: AdminStaysTabProps) {
  const [stays, setStays] = useState<AdminStaySummary[]>(initialStays);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = stays.filter((s) => (statusFilter === 'ALL' ? true : s.status === statusFilter));

  const handleStatusChange = async (id: string, nextStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/admin/stays', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (res.ok) {
        setStays((prev) => prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s)));
      }
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1528] p-5">
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'PUBLISHED', 'DRAFT', 'PAUSED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                statusFilter === st
                  ? 'bg-[#FFD700] text-[#070F1E]'
                  : 'bg-[#070F1E] text-slate-300 border border-white/10 hover:border-white/25'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <Link
          href="/admin/stays/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-amber-500 px-4 py-2.5 text-xs font-extrabold text-[#070F1E] hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          New Stay / Property
        </Link>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-500 mb-3" />
          <p className="text-sm font-semibold text-white">No stays match this filter.</p>
          <p className="text-xs text-slate-400 mt-1">Create a new hotel, villa, rental, or property for sale.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((stay) => (
            <div
              key={stay.id}
              className="rounded-2xl border border-white/10 bg-[#0B1528] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 bg-[#070F1E]">
                  <img
                    src={stay.coverImage || '/talago-hero-red-sea-desert.png'}
                    alt={stay.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1528] via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-lg bg-[#070F1E]/85 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFD700]">
                    {stay.purpose.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-white line-clamp-1">{stay.title}</h3>
                    <span className="shrink-0 text-xs font-extrabold text-[#00E5FF]">
                      {stay.priceDisplay}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
                    <span>
                      {stay.city || 'Destination'} · {stay.countryCode} · {stay.propertyType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {stay.bedrooms} Bedrooms · Up to {stay.maxGuests} Guests
                  </p>
                </div>
              </div>

              <div className="border-t border-white/10 px-4 py-3 flex items-center justify-between gap-2 bg-[#070F1E]/60">
                <div className="flex items-center gap-2">
                  <select
                    value={stay.status}
                    disabled={updatingId === stay.id}
                    onChange={(e) => handleStatusChange(stay.id, e.target.value)}
                    className="rounded-lg border border-white/10 bg-[#0B1528] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PAUSED">Paused</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                  {updatingId === stay.id && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00E5FF]" />}
                </div>

                <div className="flex items-center gap-3">
                  <Link
                    href={`/admin/stays/${stay.id}`}
                    className="text-xs font-bold text-[#FFD700] hover:underline"
                  >
                    Edit Studio
                  </Link>
                  <Link
                    href={`/stays/${stay.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-[#00E5FF]"
                  >
                    View <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
