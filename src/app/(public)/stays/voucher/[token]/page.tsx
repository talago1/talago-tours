import { notFound } from 'next/navigation';
import { getStayBookingByToken } from '@/domains/stays/bookingService';
import { formatMinorMoney } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export default async function StayVoucherPage({ params }: { params: { token: string } }) {
  const booking = await getStayBookingByToken(params.token);
  if (!booking) notFound();

  return (
    <main className="min-h-screen bg-[#070F1E] px-4 pt-28 pb-16 text-white">
      <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-[#0B1528] p-8 shadow-2xl">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#00E5FF]">
          TALAGO Stay Voucher
        </p>
        <h1 className="mt-1 text-2xl font-black">{booking.stayTitleSnapshot}</h1>
        <p className="mt-1 text-sm text-slate-400">
          Reference: <span className="font-bold text-white">{booking.bookingReference}</span>
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-6 text-sm">
          <div>
            <dt className="text-slate-400">Unit</dt>
            <dd className="font-bold">{booking.unitNameSnapshot}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Status</dt>
            <dd className="font-bold text-[#00E5FF]">{booking.status}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Check-in</dt>
            <dd className="font-bold">
              {new Date(booking.checkInDate).toISOString().slice(0, 10)} ({booking.stay.checkInTime})
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Check-out</dt>
            <dd className="font-bold">
              {new Date(booking.checkOutDate).toISOString().slice(0, 10)} ({booking.stay.checkOutTime})
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Guests / Nights</dt>
            <dd className="font-bold">{booking.guestsCount} Guests · {booking.nights} Nights</dd>
          </div>
          <div>
            <dt className="text-slate-400">Total Amount</dt>
            <dd className="font-bold">{formatMinorMoney(BigInt(booking.totalAmountMinor), booking.currency)}</dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
