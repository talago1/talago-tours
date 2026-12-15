'use client';

import React, { useEffect, useState } from 'react';
import { formatMinorMoney } from '@/core/money/money';

interface ExtraOption {
  id: string;
  title: string;
  priceMinor: number | string;
  perGuest: boolean;
}

interface Props {
  experienceId: string;
  experienceSlug: string;
  currency: string;
  basePriceMinor: string;
  scheduleSlots: Array<{ startTime: string }>;
  extrasCatalog: ExtraOption[];
  minGuests: number;
  maxGuests: number;
  pickupRequired?: boolean;
}

export default function ExperienceBookingWidget({
  experienceId,
  experienceSlug,
  currency,
  basePriceMinor,
  scheduleSlots,
  extrasCatalog,
  minGuests,
  maxGuests,
  pickupRequired = false,
}: Props) {
  const defaultSlot = scheduleSlots[0]?.startTime || '09:00';
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

  const [step, setStep] = useState<1 | 2>(1);
  const [travelDate, setTravelDate] = useState(tomorrow);
  const [timeSlot, setTimeSlot] = useState(defaultSlot);
  const [adultsCount, setAdultsCount] = useState(Math.max(1, minGuests));
  const [childrenCount, setChildrenCount] = useState(0);
  const [infantsCount, setInfantsCount] = useState(0);
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);

  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [available, setAvailable] = useState<boolean>(true);
  const [availabilityReason, setAvailabilityReason] = useState<string | null>(null);
  const [totalAmountMinor, setTotalAmountMinor] = useState<string>(basePriceMinor);

  // Step 2 customer details (prefilled when signed in)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [accountHasEmail, setAccountHasEmail] = useState(false);
  const [pickupLocation, setPickupLocation] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'PAY_ON_ARRIVAL' | 'FULL_ONLINE' | 'DEPOSIT_ONLINE'>('PAY_ON_ARRIVAL');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingReference: string;
    accessToken: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.authenticated || !data?.user) return;
        if (data.user.name && !customerName) setCustomerName(data.user.name);
        if (data.user.phone && !customerPhone) setCustomerPhone(data.user.phone);
        if (data.user.email && !data.user.email.endsWith('@noreply.talago.com')) {
          setCustomerEmail(data.user.email);
          setAccountHasEmail(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setAvailabilityLoading(true);
    const qs = new URLSearchParams({
      date: travelDate,
      timeSlot,
      adults: String(adultsCount),
      children: String(childrenCount),
      infants: String(infantsCount),
      extras: selectedExtraIds.join(','),
    });

    fetch(`/api/public/experiences/${encodeURIComponent(experienceSlug)}/availability?${qs}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAvailable(Boolean(data.available));
        setAvailabilityReason(data.reason ?? null);
        if (data.pricing?.totalAmountMinor) {
          setTotalAmountMinor(String(data.pricing.totalAmountMinor));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [experienceSlug, travelDate, timeSlot, adultsCount, childrenCount, infantsCount, selectedExtraIds]);

  const toggleExtra = (id: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/experiences/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experienceId,
          travelDate,
          timeSlot,
          adultsCount,
          childrenCount,
          infantsCount,
          selectedExtraIds,
          customerName,
          customerPhone,
          customerEmail: customerEmail || undefined,
          pickupLocation: pickupLocation || undefined,
          paymentMethod,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error || 'Could not complete booking');
        return;
      }

      setConfirmedBooking({
        bookingReference: json.booking.bookingReference,
        accessToken: json.booking.accessToken,
        status: json.booking.status,
      });
    } catch {
      setErrorMsg('Network error while submitting booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-white p-6 shadow-sm dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Booking {confirmedBooking.status}
        </p>
        <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          {confirmedBooking.bookingReference}
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your experience reservation is recorded. Keep your voucher link for instant access.
        </p>
        <a
          href={`/experiences/voucher/${confirmedBooking.accessToken}`}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700"
        >
          View Voucher
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <span className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
          Step {step} of 2
        </span>
        <span className="text-lg font-bold text-slate-900 dark:text-white">
          {formatMinorMoney(BigInt(totalAmountMinor), currency)}
        </span>
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Date
            </label>
            <input
              type="date"
              value={travelDate}
              min={tomorrow}
              onChange={(e) => setTravelDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {scheduleSlots.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Time Slot
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {scheduleSlots.map((slot) => (
                  <option key={slot.startTime} value={slot.startTime}>
                    {slot.startTime}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Adults
              </label>
              <input
                type="number"
                min={1}
                max={maxGuests}
                value={adultsCount}
                onChange={(e) => setAdultsCount(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Children
              </label>
              <input
                type="number"
                min={0}
                max={maxGuests}
                value={childrenCount}
                onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Infants
              </label>
              <input
                type="number"
                min={0}
                max={maxGuests}
                value={infantsCount}
                onChange={(e) => setInfantsCount(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {extrasCatalog.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Optional Extras
              </p>
              {extrasCatalog.map((extra) => (
                <label
                  key={extra.id}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700"
                >
                  <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={selectedExtraIds.includes(extra.id)}
                      onChange={() => toggleExtra(extra.id)}
                    />
                    {extra.title}
                  </span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    +{formatMinorMoney(BigInt(extra.priceMinor), currency)}
                  </span>
                </label>
              ))}
            </div>
          )}

          {!available && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              Unavailable for this selection ({availabilityReason || 'CLOSED'}).
            </p>
          )}

          <button
            type="button"
            disabled={!available || availabilityLoading}
            onClick={() => setStep(2)}
            className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
          >
            {availabilityLoading ? 'Checking availability...' : 'Continue to Details'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleConfirm} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {!accountHasEmail && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Email Address (for booking confirmation)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          {pickupRequired && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Pickup Location / Hotel
              </label>
              <input
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="PAY_ON_ARRIVAL">Pay on Arrival</option>
              <option value="DEPOSIT_ONLINE">Online Deposit</option>
              <option value="FULL_ONLINE">Full Online Payment</option>
            </select>
          </div>

          {errorMsg && (
            <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
