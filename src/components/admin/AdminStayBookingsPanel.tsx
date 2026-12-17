'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, CalendarDays, ExternalLink, Loader2, MessageSquare, Phone } from 'lucide-react';
import { formatMinorMoney } from '@/core/money/money';

export default function AdminStayBookingsPanel() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/stays/bookings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setBookings(d.stayBookings || []);
          setEnquiries(d.enquiries || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: string, kind: 'booking' | 'enquiry' = 'booking') => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/admin/stays/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, kind }),
      });
      if (res.ok) {
        if (kind === 'booking') {
          setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
        } else {
          setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
        }
      }
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-[#00E5FF]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-lg font-black text-white">Stay Bookings ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-10 text-center text-sm text-slate-400">
            <Building2 className="mx-auto h-8 w-8 text-slate-500 mb-2" />
            No stay bookings yet.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-[#FFD700]">{b.bookingReference}</span>
                    <span className="text-sm font-bold text-white">{b.stayTitle}</span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                      {b.unitName}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>{b.customerName}</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {b.customerPhone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3 text-[#00E5FF]" />
                      {b.checkInDate.slice(0, 10)} → {b.checkOutDate.slice(0, 10)} ({b.nightsCount}n)
                    </span>
                    <span className="font-bold text-[#00E5FF]">
                      {formatMinorMoney(BigInt(b.totalAmountMinor), b.currency)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <select
                    value={b.status}
                    disabled={updatingId === b.id}
                    onChange={(e) => updateStatus(b.id, e.target.value, 'booking')}
                    className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                  <Link
                    href={`/stays/voucher/${b.accessToken}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 hover:text-[#00E5FF]"
                  >
                    Voucher <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-black text-white">Property Sale Enquiries ({enquiries.length})</h2>
        {enquiries.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0B1528] p-10 text-center text-sm text-slate-400">
            <MessageSquare className="mx-auto h-8 w-8 text-slate-500 mb-2" />
            No property sale enquiries yet.
          </div>
        ) : (
          <div className="space-y-3">
            {enquiries.map((e) => (
              <div
                key={e.id}
                className="rounded-2xl border border-white/10 bg-[#0B1528] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-[#FFD700]">{e.enquiryReference}</span>
                    <span className="text-sm font-bold text-white">{e.stayTitle}</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {e.customerName} · {e.customerPhone} {e.customerEmail ? `· ${e.customerEmail}` : ''}
                  </p>
                  <p className="text-xs text-slate-300">{e.message}</p>
                </div>
                <select
                  value={e.status}
                  disabled={updatingId === e.id}
                  onChange={(ev) => updateStatus(e.id, ev.target.value, 'enquiry')}
                  className="rounded-xl border border-white/10 bg-[#070F1E] px-3 py-2 text-xs font-bold text-white shrink-0"
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="VIEWING_SCHEDULED">VIEWING SCHEDULED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
