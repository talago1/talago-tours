'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, CalendarDays, ExternalLink, Loader2, MapPin, MessageSquare } from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';

interface StayBookingSummary {
  id: string;
  bookingReference: string;
  accessToken: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  checkInDate: string;
  checkOutDate: string;
  nightsCount: number;
  guestsCount: number;
  currency: string;
  totalAmountMinor: string;
  stayTitle: string;
  staySlug: string;
  city: string | null;
  countryCode: string;
  unitName: string;
}

interface PropertyEnquirySummary {
  id: string;
  enquiryReference: string;
  status: string;
  requestViewing: boolean;
  preferredViewingDate: string | null;
  message: string;
  stayTitle: string;
  staySlug: string;
  createdAt: string;
}

export default function AccountStaysTab() {
  const [stayBookings, setStayBookings] = useState<StayBookingSummary[]>([]);
  const [enquiries, setEnquiries] = useState<PropertyEnquirySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/public/my-stays')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setStayBookings(d.stayBookings || []);
          setEnquiries(d.enquiries || []);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-white">Stay Bookings ({stayBookings.length})</h2>
          <Link
            href="/stays"
            className="text-xs font-bold text-[#00E5FF] hover:underline"
          >
            Browse Stays →
          </Link>
        </div>

        {stayBookings.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-10 text-center">
            <Building2 className="mx-auto h-9 w-9 text-slate-500 mb-2" />
            <p className="text-sm font-bold text-white">No stay bookings yet</p>
            <p className="text-xs text-slate-400 mt-1">Your hotel, villa, and rental reservations will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {stayBookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-white/10 bg-[#0B1528] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-[#FFD700]">{b.bookingReference}</span>
                    <span className="rounded-full bg-[#00E5FF]/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#00E5FF]">
                      {b.status}
                    </span>
                    <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
                      {b.paymentStatus}
                    </span>
                  </div>
                  <Link href={`/stays/${b.staySlug}`} className="block text-base font-black text-white hover:text-[#00E5FF]">
                    {b.stayTitle}
                  </Link>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5 text-[#00E5FF]" />
                      {b.checkInDate.slice(0, 10)} → {b.checkOutDate.slice(0, 10)} ({b.nightsCount} nights)
                    </span>
                    <span>· {b.unitName}</span>
                    {b.city && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {b.city}, {b.countryCode}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-sm font-black text-white">
                      {formatMinorMoney(BigInt(b.totalAmountMinor), b.currency)}
                    </div>
                    <div className="text-[11px] text-slate-400">{b.guestsCount} guests</div>
                  </div>
                  <Link
                    href={`/stays/voucher/${b.accessToken}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E5FF] px-3.5 py-2 text-xs font-black text-[#070F1E]"
                  >
                    Voucher <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {enquiries.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black text-white">Property Sale Enquiries ({enquiries.length})</h2>
          <div className="space-y-3">
            {enquiries.map((e) => (
              <div key={e.id} className="rounded-2xl border border-white/10 bg-[#0B1528] p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[#FFD700]" />
                    <span className="font-mono text-xs font-black text-[#FFD700]">{e.enquiryReference}</span>
                    <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
                      {e.status}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{e.createdAt.slice(0, 10)}</span>
                </div>
                <Link href={`/stays/${e.staySlug}`} className="block text-sm font-bold text-white hover:text-[#00E5FF]">
                  {e.stayTitle}
                </Link>
                <p className="text-xs text-slate-300">{e.message}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
