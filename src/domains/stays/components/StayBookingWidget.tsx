'use client';

import React, { useEffect, useState } from 'react';
import { formatMinorMoney } from '@/core/money/money';

interface StayUnitOption {
  id: string;
  name: string;
  maxGuests: number;
  nightlyPriceMinor: string | null;
  monthlyPriceMinor: string | null;
}

interface Props {
  stayId: string;
  staySlug: string;
  purpose: 'SHORT_TERM_STAY' | 'LONG_TERM_RENTAL' | 'PROPERTY_FOR_SALE';
  currency: string;
  nightlyPriceMinor: string | null;
  monthlyPriceMinor: string | null;
  salePriceMinor: string | null;
  units: StayUnitOption[];
}

export default function StayBookingWidget({
  stayId,
  staySlug,
  purpose,
  currency,
  nightlyPriceMinor,
  monthlyPriceMinor,
  salePriceMinor,
  units,
}: Props) {
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const threeDaysLater = new Date(Date.now() + 4 * 86400_000).toISOString().slice(0, 10);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [accountHasEmail, setAccountHasEmail] = useState(false);

  // Stay Booking state
  const [step, setStep] = useState<1 | 2>(1);
  const [unitId, setUnitId] = useState(units[0]?.id || '');
  const [checkInDate, setCheckInDate] = useState(tomorrow);
  const [checkOutDate, setCheckOutDate] = useState(threeDaysLater);
  const [guestsCount, setGuestsCount] = useState(2);
  const [policyAccepted, setPolicyAccepted] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'PAY_ON_ARRIVAL' | 'FULL_ONLINE' | 'DEPOSIT_ONLINE'>('PAY_ON_ARRIVAL');
  const [available, setAvailable] = useState(true);
  const [availabilityReason, setAvailabilityReason] = useState<string | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [totalAmountMinor, setTotalAmountMinor] = useState<string>(
    nightlyPriceMinor || monthlyPriceMinor || '0',
  );

  // Property for Sale Enquiry state
  const [message, setMessage] = useState('');
  const [requestViewing, setRequestViewing] = useState(false);
  const [preferredViewingDate, setPreferredViewingDate] = useState(tomorrow);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingReference: string;
    accessToken: string;
    status: string;
  } | null>(null);
  const [submittedEnquiry, setSubmittedEnquiry] = useState<{
    enquiryReference: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.authenticated || !data?.user) return;
        if (data.user.name) setCustomerName(data.user.name);
        if (data.user.phone) setCustomerPhone(data.user.phone);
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
    if (purpose === 'PROPERTY_FOR_SALE' || !unitId) return;
    let active = true;
    setAvailabilityLoading(true);
    const qs = new URLSearchParams({
      unitId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      guests: String(guestsCount),
      units: '1',
    });

    fetch(`/api/public/stays/${encodeURIComponent(staySlug)}/availability?${qs}`)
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
  }, [purpose, staySlug, unitId, checkInDate, checkOutDate, guestsCount]);

  if (purpose === 'PROPERTY_FOR_SALE') {
    if (submittedEnquiry) {
      return (
        <div className="rounded-2xl border border-emerald-500/30 bg-white p-6 shadow-sm dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Enquiry Submitted
          </p>
          <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {submittedEnquiry.enquiryReference}
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Our property team has received your enquiry and will contact you shortly.
          </p>
        </div>
      );
    }

    const handleEnquiry = async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMsg(null);
      setSubmitting(true);
      try {
        const res = await fetch('/api/stays/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stayId,
            customerName,
            customerPhone,
            customerEmail: customerEmail || undefined,
            message,
            requestViewing,
            preferredViewingDate: requestViewing ? preferredViewingDate : undefined,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json?.error || 'Could not submit enquiry');
          return;
        }
        setSubmittedEnquiry({ enquiryReference: json.enquiry.enquiryReference });
      } catch {
        setErrorMsg('Network error while submitting enquiry');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <form
        onSubmit={handleEnquiry}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Property For Sale
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {salePriceMinor ? formatMinorMoney(BigInt(salePriceMinor), currency) : 'Price on request'}
          </p>
        </div>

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
              Email Address
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={requestViewing}
            onChange={(e) => setRequestViewing(e.target.checked)}
          />
          Request a property viewing
        </label>

        {requestViewing && (
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Preferred Viewing Date
            </label>
            <input
              type="date"
              min={tomorrow}
              value={preferredViewingDate}
              onChange={(e) => setPreferredViewingDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Message *
          </label>
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about availability, payment terms, or schedule a viewing..."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        {errorMsg && (
          <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {submitting ? 'Sending...' : 'Send Property Enquiry'}
        </button>
      </form>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-white p-6 shadow-sm dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Stay {confirmedBooking.status}
        </p>
        <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          {confirmedBooking.bookingReference}
        </h3>
        <a
          href={`/stays/voucher/${confirmedBooking.accessToken}`}
          className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700"
        >
          View Stay Voucher
        </a>
      </div>
    );
  }

  const handleStayBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/stays/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stayId,
          unitId,
          checkInDate,
          checkOutDate,
          guestsCount,
          unitsCount: 1,
          customerName,
          customerPhone,
          customerEmail: customerEmail || undefined,
          policyAccepted,
          paymentMethod,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error || 'Could not complete stay booking');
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
          {units.length > 1 && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Unit / Room
              </label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} (Max {u.maxGuests} guests)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Check-in
              </label>
              <input
                type="date"
                min={tomorrow}
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Check-out
              </label>
              <input
                type="date"
                min={checkInDate}
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Guests
            </label>
            <input
              type="number"
              min={1}
              value={guestsCount}
              onChange={(e) => setGuestsCount(Math.max(1, Number(e.target.value)))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {!available && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              Selected dates unavailable ({availabilityReason || 'BOOKED'}).
            </p>
          )}

          <button
            type="button"
            disabled={!available || availabilityLoading}
            onClick={() => setStep(2)}
            className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {availabilityLoading ? 'Checking availability...' : 'Continue to Details'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleStayBooking} className="space-y-4">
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
                Email Address
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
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

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              required
              checked={policyAccepted}
              onChange={(e) => setPolicyAccepted(e.target.checked)}
            />
            I accept the property check-in, house rules, and cancellation policy.
          </label>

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
              {submitting ? 'Confirming...' : 'Confirm Stay'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
