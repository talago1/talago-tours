import { notFound } from 'next/navigation';
import { getExperienceBookingByToken } from '@/domains/experiences/bookingService';
import { formatMinorMoney } from '@/core/money/money';

export const dynamic = 'force-dynamic';

export default async function ExperienceVoucherPage({
  params,
}: {
  params: { token: string };
}) {
  const booking = await getExperienceBookingByToken(params.token);
  if (!booking) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600 dark:text-sky-400">
          TALAGO Experience Voucher
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
          {booking.experienceTitleSnapshot}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Reference: <span className="font-semibold text-slate-900 dark:text-white">{booking.bookingReference}</span>
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 text-sm dark:border-slate-800">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Status</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">{booking.status}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Date & Time</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {new Date(booking.travelDate).toISOString().slice(0, 10)} · {booking.timeSlot}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Participants</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {booking.adultsCount} Adults
              {booking.childrenCount > 0 ? `, ${booking.childrenCount} Children` : ''}
              {booking.infantsCount > 0 ? `, ${booking.infantsCount} Infants` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Total Amount</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">
              {formatMinorMoney(BigInt(booking.totalAmountMinor), booking.currency)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Lead Guest</dt>
            <dd className="font-semibold text-slate-900 dark:text-white">{booking.customerName}</dd>
          </div>
          {booking.pickupLocation && (
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Pickup</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">{booking.pickupLocation}</dd>
            </div>
          )}
        </dl>
      </div>
    </main>
  );
}
