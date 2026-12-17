'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, MapPin, Plus, ExternalLink, Loader2, Search, Edit3 } from 'lucide-react';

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
  const [purposeFilter, setPurposeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewMode, setReviewMode] = useState<'CHANGES_REQUESTED' | 'REJECTED' | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  const filtered = stays.filter((s) => {
    if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
    if (purposeFilter !== 'ALL' && s.purpose !== purposeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q) ||
        s.propertyType.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusChange = async (
    id: string,
    nextStatus: string,
    extra?: { reviewDecision?: string; reviewNote?: string }
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/admin/stays', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus, ...extra }),
      });
      if (res.ok) {
        setStays((prev) => prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s)));
        setReviewingId(null);
        setReviewMode(null);
        setReviewNote('');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const publishedCount = stays.filter((s) => s.status === 'PUBLISHED').length;

  return (
    <div className="space-y-6">
      {/* Header Toolbar matching AdminToursClient */}
      <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stays by title, city, or property type..."
              className="w-full rounded-xl border border-white/10 bg-[#070F1E] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs font-bold text-slate-300">
              {publishedCount} Published / {stays.length} Total
            </span>
            <Link
              href="/admin/stays/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FFD700] to-amber-500 px-4 py-2.5 text-xs font-extrabold text-[#070F1E] hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              New Stay / Property
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5">
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'PUBLISHED', 'DRAFT', 'PAUSED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  statusFilter === st
                    ? 'bg-[#FFD700] text-[#070F1E]'
                    : 'bg-[#070F1E] text-slate-300 border border-white/10 hover:border-white/25'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Purposes' },
              { id: 'SHORT_TERM_STAY', label: 'Short-Term' },
              { id: 'LONG_TERM_RENTAL', label: 'Long-Term' },
              { id: 'PROPERTY_FOR_SALE', label: 'For Sale' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPurposeFilter(p.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  purposeFilter === p.id
                    ? 'bg-[#00E5FF] text-[#070F1E]'
                    : 'bg-[#070F1E] text-slate-300 border border-white/10 hover:border-white/25'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-500 mb-3" />
          <p className="text-sm font-semibold text-white">No stays match this filter.</p>
          <p className="text-xs text-slate-400 mt-1">Create a new hotel, villa, rental, or property for sale.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((stay) => (
            <div
              key={stay.id}
              className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-white/20 transition-colors"
            >
              <div className="flex items-center gap-4">
                {stay.coverImage && stay.coverImage !== '/talago-hero-red-sea-desert.png' ? (
                  <img
                    src={stay.coverImage}
                    alt={stay.title}
                    className="h-20 w-28 shrink-0 rounded-xl object-cover bg-[#070F1E] border border-white/10"
                  />
                ) : (
                  <div className="h-20 w-28 shrink-0 rounded-xl bg-gradient-to-br from-[#0D213F] to-[#070F1E] border border-white/10 flex items-center justify-center">
                    <Building2 className="h-6 w-6 text-[#00E5FF]/40" />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#FFD700]/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFD700]">
                      {stay.purpose.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                      {stay.propertyType}
                    </span>
                  </div>
                  <h3 className="font-bold text-white text-base">{stay.title}</h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
                      {stay.city || 'Destination'} · {stay.countryCode}
                    </span>
                    <span>{stay.bedrooms} Bedrooms · Up to {stay.maxGuests} Guests</span>
                    <span className="font-extrabold text-[#00E5FF]">{stay.priceDisplay}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  {stay.status === 'DRAFT' && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === stay.id}
                        onClick={() => handleStatusChange(stay.id, 'PUBLISHED', { reviewDecision: 'APPROVED' })}
                        className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-2 text-xs font-black text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Approve &amp; Publish
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === stay.id}
                        onClick={() => {
                          setReviewingId(stay.id);
                          setReviewMode('CHANGES_REQUESTED');
                          setReviewNote('');
                        }}
                        className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                      >
                        Request Changes
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === stay.id}
                        onClick={() => {
                          setReviewingId(stay.id);
                          setReviewMode('REJECTED');
                          setReviewNote('');
                        }}
                        className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  <select
                    value={stay.status}
                    disabled={updatingId === stay.id}
                    onChange={(e) => handleStatusChange(stay.id, e.target.value)}
                    className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-bold text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PAUSED">Paused</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                  {updatingId === stay.id && <Loader2 className="h-4 w-4 animate-spin text-[#00E5FF]" />}
                </div>

                <Link
                  href={`/admin/stays/${stay.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD700]/40 bg-[#FFD700]/10 px-3.5 py-2 text-xs font-bold text-[#FFD700] hover:bg-[#FFD700]/20"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Studio
                </Link>

                <Link
                  href={`/stays/${stay.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-[#00E5FF]"
                >
                  View <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
              {reviewingId === stay.id && reviewMode && (
                <div className="w-full basis-full mt-2 rounded-xl border border-white/10 bg-[#070F1E] p-3 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder={
                      reviewMode === 'CHANGES_REQUESTED'
                        ? 'Enter requested changes for supplier...'
                        : 'Enter rejection reason...'
                    }
                    className="flex-1 rounded-lg border border-white/10 bg-[#0B1528] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={updatingId === stay.id}
                    onClick={() =>
                      handleStatusChange(
                        stay.id,
                        reviewMode === 'REJECTED' ? 'ARCHIVED' : 'DRAFT',
                        { reviewDecision: reviewMode, reviewNote }
                      )
                    }
                    className="rounded-lg bg-[#00E5FF] px-3 py-2 text-xs font-black text-[#070F1E]"
                  >
                    Confirm {reviewMode === 'REJECTED' ? 'Reject' : 'Request Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setReviewingId(null); setReviewMode(null); }}
                    className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
