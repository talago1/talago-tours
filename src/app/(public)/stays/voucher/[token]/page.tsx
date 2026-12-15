import { notFound } from 'next/navigation';
import { getStayBookingByToken } from '@/domains/stays/bookingService';
import { formatMinorMoney } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export default async function StayVoucherPage({
  params,
}: {
  params: { token: string };
}) {
  const booking = await getStayBookingByToken(params.token);
  if (!booking) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
          TALAGO Stay Voucher
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          {booking.stayTitleSnapshot}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Reference: <span className="font-semibold text-slate-900 dark:text-white">{booking.bookingReference}</span>
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 text-sm dark:border-slate-800">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Unit</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">{booking.unitNameSnapshot}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Status</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">{booking.status}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Check-in</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {new Date(booking.checkInDate).toISOString().slice(0, 10)} ({booking.stay.checkInTime})
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Check-out</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {new Date(booking.checkOutDate).toISOString().slice(0, 10)} ({booking.stay.checkOutTime})
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Guests / Nights</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {booking.guestsCount} Guests · {booking.nights} Nights
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Total Amount</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {formatMinorMoney(BigInt(booking.totalAmountMinor), booking.currency)}
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
