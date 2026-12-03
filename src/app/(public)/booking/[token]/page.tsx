'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseClient } from '@/lib/supabase/client';
import { ChevronLeft, Ticket, ArrowRight, MessageSquare, Pencil, Check, Copy, CalendarPlus, Clock } from 'lucide-react';
import { downloadBookingIcs } from '@/utils/calendarExport';
import { useLanguage } from '@/context/LanguageContext';
import CancellationModal from '@/components/modals/CancellationModal';
import { XCircle } from 'lucide-react';

interface BookingDetail {
  id: string;
  bookingReference: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  hotelName: string;
  roomNumber: string | null;
  travelDate: string;
  guestCount: number;
  currency: string;
  paymentScheme: string | null;
  amountPaidOnline: number | null;
  amountDueOnArrival: number | null;
  selectedPickupTime: string | null;
  collectionDue: boolean;
  transaction: {
    id: string;
    status: string;
    provider: string;
    gatewayReference: string | null;
    amountPaidOnline: number;
    amountDueOnArrival: number;
    scheme: string;
  } | null;
}

type PageState = 'loading' | 'found' | 'notfound' | 'error';

export default function BookingConfirmationPage() {
  const params = useParams();
  const router = useRouter();
  const { dict } = useLanguage();
  // The route segment is [token], so useParams() keys it as "token", not "id".
  // Reading params.id here yields undefined and every lookup 401s.
  const token = params.token as string;

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [pageState, setPageState] = useState<PageState>('loading');
  const [retrying, setRetrying] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [cancellationPending, setCancellationPending] = useState(false);
  const [isEditingPickup, setIsEditingPickup] = useState(false);
  const [editHotel, setEditHotel] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [savingPickup, setSavingPickup] = useState(false);
  const [pickupSavedMsg, setPickupSavedMsg] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    supabaseClient.auth.getSession().then(({ data: { session } }) => {
      if (session?.access_token) {
        setIsAuthenticated(true);
      } else {
        fetch('/api/auth/session')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => { if (d?.authenticated) setIsAuthenticated(true); })
          .catch(() => {});
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    async function loadBooking() {
      try {
        const res = await fetch(`/api/public/bookings?token=${encodeURIComponent(token)}`);
        if (res.status === 404 || res.status === 401) {
          setPageState('notfound');
          return;
        }
        if (!res.ok) throw new Error('Failed to load');
        const data = await res.json();
        setBooking(data);
        setEditHotel(data.hotelName || '');
        setEditRoom(data.roomNumber || '');
        setPageState('found');

        if (data.status === 'CONFIRMED') {
          sessionStorage.removeItem('pendingBookingAccessToken');
        }
      } catch {
        setPageState('error');
      }
    }
    loadBooking();
  }, [token]);

  // Retry re-enters the payment flow. It deliberately no longer POSTs to
  // /api/checkout/initialize with the id: that endpoint creates a booking, so
  // a retry would create a duplicate, and the id is not a credential.
  const handleRetry = useCallback(async () => {
    setRetrying(true);
    try {
      window.location.href = `/tours/checkout/pay?token=${encodeURIComponent(token)}`;
    } catch {
      setRetrying(false);
    }
  }, [token]);

  if (pageState === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070F1E]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-white/10 border-t-[#00E5FF]" />
      </div>
    );
  }

  if (pageState === 'notfound') {
    return (
      <main className="min-h-screen bg-[#070F1E]">
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-white">{dict.bookingPage.notFoundTitle}</h1>
          <p className="mt-2 text-slate-400">{dict.bookingPage.notFoundDesc}</p>
          <a href="/tours" className="mt-4 inline-block text-[#00E5FF] underline">{dict.bookingPage.browseTours}</a>
        </div>
      </main>
    );
  }

  if (pageState === 'error' || !booking) {
    return (
      <main className="min-h-screen bg-[#070F1E]">
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-white">{dict.bookingPage.errorTitle}</h1>
          <p className="mt-2 text-slate-400">{dict.bookingPage.errorDesc}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-block text-[#00E5FF] underline"
          >
            {dict.bookingPage.tryAgain}
          </button>
        </div>
      </main>
    );
  }

  const isConfirmed = booking.status === 'CONFIRMED';
  const isPending = booking.status === 'PENDING';
  const isFailed = booking.status === 'CANCELLED';

  const currencySymbol = booking.currency === 'EGP' ? 'EGP ' : booking.currency === 'EUR' ? '€' : booking.currency === 'GBP' ? '£' : '$';

  return (
    <main className="min-h-screen bg-[#070F1E] py-16">
      <div className="mx-auto max-w-2xl px-4">
        <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-8 shadow-2xl shadow-black/20 backdrop-blur-xl">
          <div className="mb-6 flex items-center gap-4">
            {isConfirmed && (
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20">
                <svg className="h-7 w-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            )}
            {isPending && (
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-yellow-500/20">
                <svg className="h-7 w-7 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            )}
            {isFailed && (
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-500/20">
                <svg className="h-7 w-7 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-white">
                {isConfirmed && dict.bookingPage.bookingConfirmed}
                {isPending && dict.bookingPage.paymentPending}
                {isFailed && dict.bookingPage.paymentFailed}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                <span>
                  {dict.bookingPage.reference}{' '}
                  <strong className="font-mono text-slate-200">{booking.bookingReference}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(booking.bookingReference).catch(() => {});
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-300 transition hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                  title="Copy booking reference"
                >
                  {copiedRef ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                </button>
                {booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED' && (() => {
                  const tripDay = new Date(`${booking.travelDate.slice(0, 10)}T00:00:00Z`).getTime();
                  const todayDay = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime();
                  const diffDays = Math.round((tripDay - todayDay) / 86_400_000);
                  if (isNaN(diffDays) || diffDays < 0) return null;
                  const label = diffDays === 0 ? 'Departing Today' : diffDays === 1 ? 'Departing Tomorrow' : `In ${diffDays} Days`;
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#00E5FF]">
                      <Clock className="h-3 w-3" />
                      {label}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6 text-sm">
            <div>
              <p className="text-slate-500">{dict.bookingPage.leadTraveler}</p>
              <p className="font-medium text-white">{booking.customerName}</p>
            </div>
            <div>
              <p className="text-slate-500">{dict.bookingPage.email}</p>
              <p className="font-medium text-white">{booking.customerEmail}</p>
            </div>
            <div>
              <p className="text-slate-500">{dict.bookingPage.phone}</p>
              <p className="font-medium text-white">{booking.customerPhone}</p>
            </div>
            <div>
              <p className="text-slate-500">{dict.bookingPage.guests}</p>
              <p className="font-medium text-white">{booking.guestCount}</p>
            </div>
            <div id="edit-hotel">
              <div className="flex items-center justify-between gap-2">
                <p className="text-slate-500">{dict.bookingPage.hotel}</p>
                {booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED' && !isEditingPickup && (
                  <button
                    type="button"
                    onClick={() => {
                      setPickupSavedMsg(null);
                      setIsEditingPickup(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#00E5FF] hover:underline"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                )}
              </div>
              {isEditingPickup ? (
                <div className="mt-1.5 space-y-2">
                  <input
                    type="text"
                    value={editHotel}
                    onChange={(e) => setEditHotel(e.target.value)}
                    placeholder="Hotel or meeting point"
                    maxLength={120}
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editRoom}
                    onChange={(e) => setEditRoom(e.target.value)}
                    placeholder="Room # (optional)"
                    maxLength={30}
                    className="w-full rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingPickup}
                      onClick={async () => {
                        setSavingPickup(true);
                        try {
                          const res = await fetch('/api/public/bookings', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              token,
                              hotelName: editHotel,
                              roomNumber: editRoom,
                            }),
                          });
                          if (res.ok) {
                            const updated = await res.json();
                            setBooking((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    hotelName: updated.hotelName,
                                    roomNumber: updated.roomNumber,
                                  }
                                : prev
                            );
                            setIsEditingPickup(false);
                            setPickupSavedMsg('Updated');
                          }
                        } finally {
                          setSavingPickup(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#00E5FF] px-3 py-1 text-xs font-bold text-[#070F1E] hover:bg-[#00D4F0] disabled:opacity-50"
                    >
                      <Check className="h-3 w-3" />
                      {savingPickup ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditHotel(booking.hotelName || '');
                        setEditRoom(booking.roomNumber || '');
                        setIsEditingPickup(false);
                      }}
                      className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/5"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="font-medium text-white">
                  {booking.hotelName || '—'}
                  {booking.roomNumber ? ` (${dict.bookingPage.room} ${booking.roomNumber})` : ''}
                  {pickupSavedMsg && (
                    <span className="ml-2 text-xs text-emerald-400">✓ {pickupSavedMsg}</span>
                  )}
                </p>
              )}
            </div>
            <div>
              <p className="text-slate-500">{dict.bookingPage.travelDate}</p>
              <p className="font-medium text-white">{new Date(booking.travelDate).toLocaleDateString()}</p>
            </div>
            {booking.selectedPickupTime && (
              <div>
                <p className="text-slate-500">{dict.bookingPage.pickupTime}</p>
                <p className="font-medium text-white">{booking.selectedPickupTime}</p>
              </div>
            )}
          </div>

          {booking.paymentScheme && (
            <div className="mt-6 border-t border-white/10 pt-6">
              <h2 className="text-sm font-medium text-slate-300">{dict.bookingPage.paymentDetails}</h2>
              <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">{dict.bookingPage.paymentScheme}</p>
                  <p className="font-medium text-white">{booking.paymentScheme.replace(/_/g, ' ')}</p>
                </div>
                <div>
                  <p className="text-slate-500">{dict.bookingPage.status}</p>
                  <p className={`font-medium ${isConfirmed ? 'text-emerald-400' : isPending ? 'text-yellow-400' : 'text-red-400'}`}>
                    {booking.status}
                  </p>
                </div>
                {booking.amountPaidOnline != null && Number(booking.amountPaidOnline) > 0 && (
                  <div>
                    <p className="text-slate-500">{dict.bookingPage.amountPaidOnline}</p>
                    <p className="font-medium text-white">{currencySymbol}{Number(booking.amountPaidOnline).toFixed(2)}</p>
                  </div>
                )}
                {booking.amountDueOnArrival != null && Number(booking.amountDueOnArrival) > 0 && (
                  <div>
                    <p className="text-slate-500">{dict.bookingPage.dueOnArrival}</p>
                    <p className="font-bold text-[#00E5FF]">{currencySymbol}{Number(booking.amountDueOnArrival).toFixed(2)}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {booking.transaction?.gatewayReference && (
            <div className="mt-4 text-xs text-slate-500">
              {dict.bookingPage.gatewayRef} {booking.transaction.gatewayReference}
            </div>
          )}

          {isPending && (
            <div className="mt-6 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4">
              <p className="text-sm text-yellow-300">
                {dict.bookingPage.processingPayment}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="mt-3 rounded-lg bg-[#00E5FF] px-4 py-2 text-sm font-medium text-[#070F1E] hover:bg-[#00D4F0] disabled:opacity-50"
              >
                {retrying ? dict.bookingPage.redirecting : dict.bookingPage.retryPayment}
              </button>
            </div>
          )}

          {isFailed && (
            <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <p className="text-sm text-red-300">
                {dict.bookingPage.paymentFailedMsg}
              </p>
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={retrying}
                  className="rounded-lg bg-[#00E5FF] px-4 py-2 text-sm font-medium text-[#070F1E] hover:bg-[#00D4F0] disabled:opacity-50"
                >
                  {retrying ? dict.bookingPage.redirecting : dict.bookingPage.retryPayment}
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/tours')}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5"
                >
                  {dict.bookingPage.browseTours}
                </button>
              </div>
            </div>
          )}

          {isConfirmed && (
            <div className="mt-6 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
              <p className="text-sm text-emerald-300">
                {dict.bookingPage.confirmedMsg}
              </p>
              {Number(booking.amountDueOnArrival ?? 0) > 0 && (
                <p className="mt-2 text-sm font-medium text-[#00E5FF]">
                  {dict.bookingPage.bringCash} {currencySymbol}{Number(booking.amountDueOnArrival).toFixed(2)} {dict.bookingPage.inCash}
                </p>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6">
            {booking.status !== 'CANCELLED' && (
              cancellationPending ? (
                <div className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-300">
                  <span>⏳ Cancellation Pending Review</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsCancelOpen(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-300 hover:bg-red-500/20 transition-all"
                >
                  <XCircle className="h-4 w-4 text-red-400" />
                  <span>Request Cancellation</span>
                </button>
              )
            )}
            {booking.status !== 'CANCELLED' && (
              <button
                type="button"
                onClick={() =>
                  downloadBookingIcs({
                    bookingReference: booking.bookingReference,
                    tourTitle: (booking as any).tourTitleSnapshot || 'Talago Tours Experience',
                    travelDate: booking.travelDate,
                    pickupTime: booking.selectedPickupTime,
                    hotelName: booking.hotelName,
                    guestCount: booking.guestCount,
                    boardingPassUrl: typeof window !== 'undefined' ? `${window.location.origin}/tours/voucher/${token}` : undefined,
                  })
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-bold text-white hover:bg-white/10 transition-all"
              >
                <CalendarPlus className="h-4 w-4 text-[#00E5FF]" />
                <span>Add to Calendar</span>
              </button>
            )}
            <Link
              href={isAuthenticated ? '/account?tab=bookings' : '/my-bookings'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-6 py-3 text-sm font-bold text-[#00E5FF] transition-all hover:bg-[#00E5FF]/20"
            >
              Go to My Bookings
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/tours/voucher/${token}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:brightness-110"
            >
              <Ticket className="h-4 w-4" />
              {dict.checkoutSuccessPage?.viewVoucher || 'View Boarding Voucher'}
            </Link>
          </div>
        </div>
      </div>

      {isCancelOpen && booking && (
        <CancellationModal
          isOpen={isCancelOpen}
          onClose={() => setIsCancelOpen(false)}
          booking={{
            id: booking.bookingReference,
            bookingReference: booking.bookingReference,
            accessToken: token,
            travelDate: booking.travelDate,
            tourTitle: booking.bookingReference,
            freeCancellationHours: 24,
          }}
          onSuccess={() => {
            setCancellationPending(true);
          }}
        />
      )}
    </main>
  );
}
