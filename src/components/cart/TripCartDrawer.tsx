'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  X,
  ShoppingBag,
  Trash2,
  CalendarDays,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useTripCart } from '@/context/TripCartContext';
import { useCurrency } from '@/context/CurrencyContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { calculateEarnedPoints } from '@/lib/loyalty';
import { PaymentScheme } from '@/types/checkout';

export default function TripCartDrawer() {
  const {
    items,
    drawerOpen,
    closeCart,
    removeFromCart,
    updateItemState,
    setPendingOnlinePayment,
    clearCart,
  } = useTripCart();
  const { formatPrice, currency } = useCurrency();
  const { user } = useAuth();
  const { language } = useLanguage();

  const [leadName, setLeadName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [scheme, setScheme] = useState<PaymentScheme>(PaymentScheme.PAY_ON_ARRIVAL);
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (!leadName && user.name) setLeadName(user.name);
      if (!phone && user.phone) setPhone(user.phone);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user, leadName, phone, email]);

  const allAllowArrival = items.length > 0 && items.every((i) => i.allowPayAtLocation);
  const allAllowOnline = items.length > 0 && items.every((i) => i.allowFullOnline || i.allowDeposit);

  useEffect(() => {
    if (!allAllowArrival && allAllowOnline) {
      setScheme(PaymentScheme.FULL_ONLINE);
    }
  }, [allAllowArrival, allAllowOnline]);

  if (!drawerOpen) return null;

  const totalEstimatedUSD = items.reduce((sum, i) => sum + (i.estimatedTotalUSD || 0), 0);
  const unpaidItems = items.filter((i) => i.checkoutStatus !== 'CONFIRMED');
  const confirmedItems = items.filter((i) => i.checkoutStatus === 'CONFIRMED');
  const needsHotel = items.some((i) => i.hotelPickupIncluded);

  const handleCheckoutAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    if (!leadName.trim() || !phone.trim()) {
      setGlobalError('Please enter your full name and WhatsApp / phone number.');
      return;
    }
    if (needsHotel && !hotelName.trim()) {
      setGlobalError('Please enter your hotel or pickup address.');
      return;
    }
    if (unpaidItems.length === 0) return;

    setSubmitting(true);
    const batchId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      if (scheme === PaymentScheme.PAY_ON_ARRIVAL && allAllowArrival) {
        for (const item of unpaidItems) {
          const res = await fetch('/api/checkout/initialize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tourId: item.tourId,
              departureDate: item.departureDate,
              checkInDate: item.vertical === 'STAY' ? item.departureDate : undefined,
              checkOutDate: item.checkOutDate,
              roundTrip: item.roundTrip,
              returnDate: item.returnDate,
              serviceUnits: item.serviceUnits,
              adultsCount: item.adultsCount,
              childrenCount: item.childrenCount,
              infantsCount: item.infantsCount,
              selectedAddons: item.selectedAddonIds,
              idempotencyKey: `tlg_cart_${batchId}_${item.cartItemId}`,
              formData: {
                leadName: leadName.trim(),
                phone: phone.trim(),
                email: email.trim() || undefined,
                hotelName: hotelName.trim() || 'Meeting Point',
                pickupType: item.hotelPickupIncluded ? 'HOTEL' : 'MEETING_POINT',
                pickupTime: item.selectedTime || undefined,
                paymentScheme: PaymentScheme.PAY_ON_ARRIVAL,
                currency: currency || 'USD',
                language,
                whatsappOptIn: true,
              },
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            updateItemState(item.cartItemId, {
              checkoutStatus: 'ERROR',
              errorMessage: data?.error || 'Could not confirm this item.',
            });
            setGlobalError(`Item "${item.title}" could not be booked: ${data?.error || 'Error'}`);
            return;
          }
          updateItemState(item.cartItemId, {
            checkoutStatus: 'CONFIRMED',
            bookingReference: data.bookingReference,
            accessToken: data.accessToken,
            confirmationUrl: data.confirmationUrl,
            errorMessage: undefined,
          });
        }
      } else {
        // Sequential online payment queue: initialize ONLY the next unpaid item
        const nextItem = unpaidItems[0];
        const targetScheme =
          nextItem.allowFullOnline
            ? PaymentScheme.FULL_ONLINE
            : nextItem.allowDeposit
            ? PaymentScheme.DEPOSIT_ONLINE
            : PaymentScheme.PAY_ON_ARRIVAL;

        const res = await fetch('/api/checkout/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tourId: nextItem.tourId,
            departureDate: nextItem.departureDate,
            checkInDate: nextItem.vertical === 'STAY' ? nextItem.departureDate : undefined,
            checkOutDate: nextItem.checkOutDate,
            roundTrip: nextItem.roundTrip,
            returnDate: nextItem.returnDate,
            serviceUnits: nextItem.serviceUnits,
            adultsCount: nextItem.adultsCount,
            childrenCount: nextItem.childrenCount,
            infantsCount: nextItem.infantsCount,
            selectedAddons: nextItem.selectedAddonIds,
            idempotencyKey: `tlg_cart_${batchId}_${nextItem.cartItemId}`,
            formData: {
              leadName: leadName.trim(),
              phone: phone.trim(),
              email: email.trim() || undefined,
              hotelName: hotelName.trim() || 'Meeting Point',
              pickupType: nextItem.hotelPickupIncluded ? 'HOTEL' : 'MEETING_POINT',
              pickupTime: nextItem.selectedTime || undefined,
              paymentScheme: targetScheme,
              currency: currency || 'USD',
              language,
              whatsappOptIn: true,
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          updateItemState(nextItem.cartItemId, {
            checkoutStatus: 'ERROR',
            errorMessage: data?.error || 'Could not initialize payment.',
          });
          setGlobalError(data?.error || 'Could not initialize payment.');
          return;
        }

        if (data.gatewayIframeUrl) {
          setPendingOnlinePayment({
            cartItemId: nextItem.cartItemId,
            accessToken: data.accessToken,
            bookingReference: data.bookingReference,
          });
          updateItemState(nextItem.cartItemId, {
            checkoutStatus: 'ONLINE_PAYMENT_STARTED',
            bookingReference: data.bookingReference,
            accessToken: data.accessToken,
            confirmationUrl: data.confirmationUrl,
          });
          window.location.href = data.gatewayIframeUrl;
          return;
        }

        updateItemState(nextItem.cartItemId, {
          checkoutStatus: 'CONFIRMED',
          bookingReference: data.bookingReference,
          accessToken: data.accessToken,
          confirmationUrl: data.confirmationUrl,
        });
      }
    } catch {
      setGlobalError('Network error while confirming your trip cart.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex justify-end bg-black/70 backdrop-blur-sm" onClick={closeCart}>
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0B1528] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#00E5FF]" />
            <h2 className="text-base font-black">Trip Itinerary Cart ({items.length})</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close Trip Cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-slate-400">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-slate-300">Your trip itinerary is empty</p>
              <p className="text-xs text-slate-500">
                Combine tours, stays, and transfers in one unified itinerary.
              </p>
              <Link
                href="/tours"
                onClick={closeCart}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-5 py-2.5 text-xs font-black text-[#070F1E]"
              >
                Explore Marketplace <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div
                  key={item.cartItemId}
                  className={`rounded-2xl border p-3.5 space-y-2.5 ${
                    item.checkoutStatus === 'CONFIRMED'
                      ? 'border-emerald-500/30 bg-emerald-500/10'
                      : item.checkoutStatus === 'ERROR'
                      ? 'border-rose-500/30 bg-rose-500/10'
                      : 'border-white/10 bg-[#070F1E]'
                  }`}
                >
                  <div className="flex gap-3">
                    {item.coverImage && (
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/tours/${item.slug}`}
                          onClick={closeCart}
                          className="text-xs font-black text-white hover:text-[#00E5FF] line-clamp-2"
                        >
                          {item.title}
                        </Link>
                        {item.checkoutStatus !== 'CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartItemId)}
                            className="text-slate-500 hover:text-rose-400"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3 text-[#00E5FF]" />
                          {item.departureDate}
                          {item.checkOutDate ? ` → ${item.checkOutDate}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 text-amber-400" />
                          {item.adultsCount + item.childrenCount + item.infantsCount}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          {item.vertical}
                        </span>
                        <span className="text-xs font-black text-[#FFD700]">
                          {formatPrice(item.estimatedTotalUSD)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {item.checkoutStatus === 'CONFIRMED' && item.bookingReference && (
                    <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed: {item.bookingReference}
                      </span>
                      {item.confirmationUrl && (
                        <Link
                          href={item.confirmationUrl}
                          onClick={closeCart}
                          className="inline-flex items-center gap-1 font-bold text-white hover:underline"
                        >
                          Voucher <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  )}

                  {item.checkoutStatus === 'ERROR' && item.errorMessage && (
                    <p className="text-[11px] font-semibold text-rose-300 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {item.errorMessage}
                    </p>
                  )}
                </div>
              ))}

              {/* Shared Traveler Form for Remaining Unpaid Items */}
              {unpaidItems.length > 0 && (
                <form id="trip-cart-form" onSubmit={handleCheckoutAll} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-[#00E5FF]">
                    Traveler Details ({unpaidItems.length} {unpaidItems.length === 1 ? 'item' : 'items'} left)
                  </p>
                  <input
                    required
                    type="text"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Full Name *"
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
                  />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="WhatsApp / Phone (+20...) *"
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (for vouchers)"
                    className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
                  />
                  {needsHotel && (
                    <input
                      required
                      type="text"
                      value={hotelName}
                      onChange={(e) => setHotelName(e.target.value)}
                      placeholder="Hotel / Pickup Location *"
                      className="w-full rounded-xl border border-white/10 bg-[#070F1E] px-3.5 py-2 text-xs text-white outline-none focus:border-[#00E5FF]"
                    />
                  )}
                  <div className="flex gap-2">
                    {allAllowArrival && (
                      <button
                        type="button"
                        onClick={() => setScheme(PaymentScheme.PAY_ON_ARRIVAL)}
                        className={`flex-1 rounded-xl border px-3 py-2 text-[11px] font-bold ${
                          scheme === PaymentScheme.PAY_ON_ARRIVAL
                            ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                            : 'border-white/10 text-slate-400'
                        }`}
                      >
                        Pay on Arrival (All)
                      </button>
                    )}
                    {allAllowOnline && (
                      <button
                        type="button"
                        onClick={() => setScheme(PaymentScheme.FULL_ONLINE)}
                        className={`flex-1 rounded-xl border px-3 py-2 text-[11px] font-bold ${
                          scheme !== PaymentScheme.PAY_ON_ARRIVAL
                            ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                            : 'border-white/10 text-slate-400'
                        }`}
                      >
                        Pay Online (Queue)
                      </button>
                    )}
                  </div>
                  {globalError && (
                    <p className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {globalError}
                    </p>
                  )}
                </form>
              )}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#070F1E] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Estimated Trip Total</span>
              <span className="text-lg font-black text-white">{formatPrice(totalEstimatedUSD)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#00E5FF]/20 bg-[#00E5FF]/10 px-3 py-1.5 text-[11px]">
              <span className="flex items-center gap-1 font-semibold text-[#00E5FF]">
                <Sparkles className="h-3 w-3" /> Loyalty Points
              </span>
              <span className="font-black text-white">+{calculateEarnedPoints(totalEstimatedUSD).toLocaleString()} pts</span>
            </div>

            {unpaidItems.length > 0 ? (
              <button
                type="submit"
                form="trip-cart-form"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00E5FF] to-[#0284C7] py-3.5 text-xs font-black uppercase tracking-wider text-[#070F1E] disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirming Itinerary...
                  </>
                ) : scheme === PaymentScheme.PAY_ON_ARRIVAL && allAllowArrival ? (
                  <>Confirm All ({unpaidItems.length}) Items</>
                ) : (
                  <>Pay Next Item (1 of {unpaidItems.length})</>
                )}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    closeCart();
                  }}
                  className="flex-1 rounded-xl bg-emerald-500 py-3 text-xs font-black text-[#070F1E]"
                >
                  Done ({confirmedItems.length} Booked)
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
