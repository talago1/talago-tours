import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { validateCheckoutForm, validateGuestTiers, deriveGuestEmail } from '@/utils/bookingValidation';
import { generateBookingReference } from '@/utils/bookingReference';
import { generateAccessToken } from '@/utils/bookingToken';
import { supabaseAdmin } from '@/lib/supabase/server';
import { resolveRequestUser } from '@/server/customerSession';
import { getSessionFromRequest } from '@/server/auth';
import { adoptOwnedBookings, findProfileByContact } from '@/server/customerBookings';

import { enforceCapacity, enforceStayCapacity, CapacityExceededError } from '@/utils/capacityEngine';
import { getPaymentGatewayProvider } from '@/lib/payments/paymob';
import { validatePromoCode } from '@/utils/promo';
import { calculatePointsRedemption, computeLoyaltyTier } from '@/lib/loyalty';
import {
  calculateExperiencePriceMinor,
  calculateStayPriceMinor,
  calculateSettlementMinor,
  isPaymentMethodAllowed,
} from '@/utils/priceCalculator';
import {
  getPlatformFlags,
  getFinancialRules,
  resolveCommissionAndDepositRates,
  resolveAllowedPaymentMethods,
  convertMinorFromBase,
} from '@/lib/platformConfig';
import { safeParseBookingQuestions } from '@/utils/tourJsonSchemas';
import { PaymentScheme, type InitializeResponse } from '@/types/checkout';
import { BookingStatus, Prisma } from '@prisma/client';
import { phoneMatchKey } from '@/utils/phoneMatch';
import { clientKey, rateLimit, tooManyRequests } from '@/utils/rateLimit';
import { sanitizePlain, sanitizeEmail, sanitizePhone, sanitizeText } from '@/utils/sanitize';
import { normalizeCurrency } from '@/utils/currency';

export const dynamic = 'force-dynamic';

const LIMIT = 20;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const PAYMENT_SCHEMES = new Set<string>(Object.values(PaymentScheme));

function parseGuestTier(value: unknown, fallback: number): number | null {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= 100 ? parsed : null;
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(clientKey(request, 'checkout-initialize'), LIMIT, WINDOW_MS);
  if (!limit.allowed) {
    return tooManyRequests(limit.retryAfterSeconds);
  }

  let idempotencyKey: string | null = null;

  try {
    const body = await request.json();
    const {
      tourId,
      departureDate,
      guestCount,
      adultsCount,
      childrenCount,
      infantsCount,
      formData,
      promoCode,
      checkInDate,
      checkOutDate,
      roundTrip,
      returnDate,
      serviceUnits,
      redeemLoyaltyPoints,
    } = body;
    const requestedReservationId = typeof body.reservationId === 'string'
      ? sanitizePlain(body.reservationId, 50)
      : '';
    const rawIdempotencyKey = typeof body.idempotencyKey === 'string'
      ? body.idempotencyKey
      : request.headers.get('idempotency-key');
    idempotencyKey = rawIdempotencyKey ? sanitizePlain(rawIdempotencyKey.trim(), 100) : null;
    const rawAttemptId = body.attemptId || body.idempotencyKey || rawIdempotencyKey;
    const attemptId = rawAttemptId ? sanitizePlain(String(rawAttemptId).trim(), 100) : null;

    if (!tourId || !departureDate || !formData) {
      return NextResponse.json(
        { error: 'Missing required parameters: tourId, departureDate, and formData are required.', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const leadName = sanitizePlain(formData.leadName, 100);
    const rawEmail = formData.email ? sanitizeEmail(formData.email) : '';
    const phone = sanitizePhone(formData.phone);
    // Phone-only booking: auto-derive a noreply email if guest didn't provide one
    const isPhoneOnlyBooking = !rawEmail && !!phone;
    const email = rawEmail || deriveGuestEmail(phone || '');
    const normalizedEmail = email.trim().toLowerCase();
    const hotelName = sanitizePlain(formData.hotelName, 150);
    const pickupType = sanitizePlain(formData.pickupType, 50);
    const pickupLocationName = sanitizePlain(formData.pickupLocationName, 150);
    const pickupAddress = sanitizeText(formData.pickupAddress, 300);
    const roomNumber = sanitizePlain(formData.roomNumber, 50);
    const pickupTime = sanitizePlain(formData.pickupTime, 20);
    const paymentScheme = formData.paymentScheme;
    const pickupDirectives = sanitizeText(formData.pickupDirectives, 500);
    const flightNumbers = sanitizePlain(formData.flightNumbers, 100);
    const bedConfiguration = sanitizePlain(formData.bedConfiguration, 100);
    const specialRequirements = sanitizeText(formData.specialRequirements, 1000);
    const currency = normalizeCurrency(formData.currency);

    const [tour, platformFlags, financialRules] = await Promise.all([
      prisma.tour.findUnique({
        where: { id: tourId },
        include: {
          zone: true,
          cancellationPolicyRef: true,
          stayUnits: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
          supplier: {
            select: {
              id: true,
              commissionRate: true,
              commissionBps: true,
              depositBps: true,
              depositLinkedToCommission: true,
            },
          },
        },
      }),
      getPlatformFlags(),
      getFinancialRules(),
    ]);

    if (!tour) {
      return NextResponse.json(
        { error: 'Tour not found', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const verticalKey = tour.vertical === 'STAY' ? 'STAY' : 'EXPERIENCE';
    if (!platformFlags.portals.traveler || !platformFlags.verticals[verticalKey]) {
      return NextResponse.json(
        { error: 'This vertical is currently unavailable.', code: 'VERTICAL_DISABLED' },
        { status: 403 }
      );
    }

    // Idempotency & existing-request check on the canonical Booking record:
    // - If CANCELLED, block stale retries.
    // - If already PENDING/CONFIRMED/COMPLETED, return existing booking (idempotent).
    // - If INTERESTED, we will transition this exact Booking record in-place inside the transaction!
    let existingInterestedBookingId: string | null = null;

    if (requestedReservationId) {
      const existingByReservationId = await prisma.booking.findUnique({
        where: { id: requestedReservationId },
        select: {
          id: true,
          bookingReference: true,
          accessToken: true,
          status: true,
          paymentStatus: true,
          paymentScheme: true,
          totalPriceUSD: true,
          amountPaidOnline: true,
          amountDueOnArrival: true,
          currency: true,
        },
      });
      if (existingByReservationId?.status === BookingStatus.CANCELLED) {
        return NextResponse.json(
          { error: 'This preliminary request was withdrawn. Please start a new booking request.', code: 'REQUEST_WITHDRAWN' },
          { status: 409 }
        );
      }
      if (existingByReservationId?.status === BookingStatus.INTERESTED) {
        existingInterestedBookingId = existingByReservationId.id;
      } else if (existingByReservationId) {
        return NextResponse.json({
          success: true,
          bookingId: existingByReservationId.id,
          bookingReference: existingByReservationId.bookingReference,
          accessToken: existingByReservationId.accessToken,
          confirmationUrl: `/booking/${existingByReservationId.accessToken}`,
          paymentScheme: existingByReservationId.paymentScheme,
          totalPrice: existingByReservationId.totalPriceUSD,
          amountPaidOnline: existingByReservationId.amountPaidOnline,
          amountDueOnArrival: existingByReservationId.amountDueOnArrival,
          currency: existingByReservationId.currency,
          status: existingByReservationId.status,
          isExisting: true,
        });
      }
    }

    // Direct idempotency key check (database unique column)
    if (idempotencyKey) {
      const existingByKey = await prisma.booking.findUnique({
        where: { idempotencyKey },
        select: {
          id: true,
          bookingReference: true,
          accessToken: true,
          status: true,
          paymentStatus: true,
          paymentScheme: true,
          totalPriceUSD: true,
          amountPaidOnline: true,
          amountDueOnArrival: true,
          currency: true,
        },
      });
      if (existingByKey?.status === BookingStatus.CANCELLED) {
        return NextResponse.json(
          { error: 'This preliminary request was withdrawn. Please start a new booking request.', code: 'REQUEST_WITHDRAWN' },
          { status: 409 }
        );
      }
      if (existingByKey?.status === BookingStatus.INTERESTED) {
        existingInterestedBookingId = existingByKey.id;
      } else if (existingByKey) {
        return NextResponse.json({
          success: true,
          bookingId: existingByKey.id,
          bookingReference: existingByKey.bookingReference,
          accessToken: existingByKey.accessToken,
          confirmationUrl: `/booking/${existingByKey.accessToken}`,
          paymentScheme: existingByKey.paymentScheme,
          totalPrice: existingByKey.totalPriceUSD,
          amountPaidOnline: existingByKey.amountPaidOnline,
          amountDueOnArrival: existingByKey.amountDueOnArrival,
          currency: existingByKey.currency,
          status: existingByKey.status,
          isExisting: true,
        });
      }
    }

    if (typeof paymentScheme !== 'string' || !PAYMENT_SCHEMES.has(paymentScheme)) {
      return NextResponse.json(
        { error: 'A valid payment scheme is required.', code: 'VALIDATION_ERROR' },
        { status: 400 },
      );
    }

    const allowedPaymentMethods = resolveAllowedPaymentMethods(
      {
        allowFullOnline: tour.allowFullOnline,
        allowDeposit: tour.allowDeposit,
        allowPayAtLocation: tour.allowPayAtLocation,
      },
      financialRules.globalPaymentMethods
    );
    if (
      !isPaymentMethodAllowed(
        paymentScheme as 'FULL_ONLINE' | 'DEPOSIT_ONLINE' | 'PAY_ON_ARRIVAL',
        allowedPaymentMethods
      )
    ) {
      return NextResponse.json(
        { error: 'Selected payment method is not enabled for this listing.', code: 'PAYMENT_METHOD_DISABLED' },
        { status: 400 },
      );
    }

    // Resolve guest counts
    const finalAdultsCount = parseGuestTier(adultsCount, parseGuestTier(guestCount, 1) ?? -1);
    const finalChildrenCount = parseGuestTier(childrenCount, 0);
    const finalInfantsCount = parseGuestTier(infantsCount, 0);
    if (finalAdultsCount === null || finalChildrenCount === null || finalInfantsCount === null) {
      return NextResponse.json(
        { error: 'Guest counts must be whole numbers between 0 and 100.', code: 'VALIDATION_ERROR' },
        { status: 400 },
      );
    }
    const totalGuests = finalAdultsCount + finalChildrenCount + finalInfantsCount;

    // Resolve effective pickup configuration
    const effectivePickupType = (pickupType || tour.pickupType || 'hotel').toLowerCase();
    const isHotelTransferConfigured =
      tour.hotelPickupIncluded === true ||
      effectivePickupType === 'both';

    const requiresHotel =
      isHotelTransferConfigured &&
      effectivePickupType !== 'none' &&
      effectivePickupType !== 'no_pickup' &&
      effectivePickupType !== 'meeting_point' &&
      pickupType !== 'MEETING_POINT';

    // Validate checkout fields
    const formErrors = validateCheckoutForm({
      tourId,
      zoneId: tour.zoneId,
      hotelName: hotelName || pickupLocationName || '',
      travelDate: departureDate,
      guestCount: totalGuests,
      customerName: leadName || '',
      customerEmail: email || '',
      customerPhone: phone || '',
      maxGuestCount: tour.maxCapacity,
      pickupType: effectivePickupType,
      requiresHotelPickup: requiresHotel,
      allowPhoneOnly: isPhoneOnlyBooking,
    });

    // Tier validation check
    const guestTierError = validateGuestTiers(finalAdultsCount, finalChildrenCount, finalInfantsCount);
    if (guestTierError) {
      formErrors.guests = guestTierError;
    }

    if (Object.keys(formErrors).length > 0) {
      const firstField = Object.keys(formErrors)[0];
      return NextResponse.json(
        { error: formErrors[firstField], code: 'VALIDATION_ERROR', fields: formErrors },
        { status: 400 }
      );
    }

    // TAL-O3: Overbooking prevention check against existing bookings on departure date
    if (tour.maxCapacity && tour.maxCapacity > 0 && departureDate) {
      const dayStart = new Date(departureDate);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const existingPax = await prisma.booking.aggregate({
        where: {
          tourId: tour.id,
          travelDate: { gte: dayStart, lt: dayEnd },
          status: { in: ['CONFIRMED', 'PENDING'] },
        },
        _sum: { guestCount: true },
      });

      const currentOccupancy = existingPax._sum.guestCount ?? 0;
      const availableSpots = Math.max(0, tour.maxCapacity - currentOccupancy);

      if (totalGuests > availableSpots) {
        return NextResponse.json(
          {
            error: availableSpots <= 0
              ? `This departure is fully booked for ${departureDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`
              : `Only ${availableSpots} spot${availableSpots === 1 ? '' : 's'} remaining for ${departureDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`,
            code: 'CAPACITY_EXCEEDED',
            availableSpots,
          },
          { status: 409 }
        );
      }
    }

    const rawSelectedAddons = body.selectedAddons ?? formData.selectedAddons;
    const rawBookingAnswers = body.bookingAnswers ?? formData.bookingAnswers;

    // Verify dynamic tour addons against tour catalog
    let verifiedAddonsTotal = 0;
    const validatedSelectedAddons: any[] = [];
    if (Array.isArray(rawSelectedAddons) && rawSelectedAddons.length > 0) {
      const tourAddons = Array.isArray(tour.tourOptions) ? (tour.tourOptions as any[]) : [];
      const totalPayingGuests = finalAdultsCount + finalChildrenCount;

      for (const item of rawSelectedAddons) {
        const addonDef = tourAddons.find((a) => a.id === item.id);
        if (addonDef) {
          const unitPrice = Number(addonDef.price) || 0;
          const isPerPerson = addonDef.priceType === 'per_person';
          const itemTotal = isPerPerson ? unitPrice * totalPayingGuests : unitPrice;
          verifiedAddonsTotal += itemTotal;
          validatedSelectedAddons.push({
            id: addonDef.id,
            title: addonDef.title || item.title || 'Addon',
            price: unitPrice,
            priceType: addonDef.priceType,
            quantity: isPerPerson ? totalPayingGuests : 1,
            total: itemTotal,
          });
        }
      }
    }

    // Validate custom booking questions using zod schema
    const tourQuestions = safeParseBookingQuestions(tour.bookingQuestions);
    const normalizedBookingAnswers: Record<string, any> = { ...(rawBookingAnswers || {}) };

    for (const q of tourQuestions) {
      const qId = String(q.id || '').toLowerCase();
      const qText = String(q.question || '').toLowerCase();
      const isRoom = qId.includes('room') || qText.includes('room');

      // Fall back to core form data if this custom question duplicates contact/hotel fields
      let val = normalizedBookingAnswers[q.id];
      if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
        if (qId.includes('name') || qText.includes('name')) {
          val = leadName;
        } else if (qId.includes('phone') || qText.includes('phone') || qText.includes('whatsapp')) {
          val = phone;
        } else if (qId.includes('hotel') || qText.includes('hotel')) {
          val = hotelName;
        }
        if (val !== undefined && val !== null && val !== '') {
          normalizedBookingAnswers[q.id] = val;
        }
      }

      // Room number is never universally mandatory
      if (q && q.required && !isRoom) {
        if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
          return NextResponse.json(
            {
              error: `Please answer required question: "${q.question}"`,
              code: 'VALIDATION_ERROR',
              field: `question_${q.id}`,
            },
            { status: 400 }
          );
        }
      }
    }

    const effectiveAdultPrice = tour.priceAdult ?? tour.adultPrice;
    const effectiveChildPrice = tour.priceChild ?? tour.childPrice ?? effectiveAdultPrice;
    const effectiveInfantPrice = tour.infantPrice ?? 0;
    // Resolve custom per-tour pickup area surcharge or zone transfer fee
    let zoneTransferFee = tour.zone?.transferFee ?? 0;
    const requestedZoneId = formData.zoneId;
    const requestedAreaName = formData.selectedZoneName;

    if (tour.pickupAreas && Array.isArray(tour.pickupAreas) && (tour.pickupAreas as any[]).length > 0) {
      const match = (tour.pickupAreas as any[]).find(
        (a: any) => a.id === requestedZoneId || a.name === requestedZoneId || (requestedAreaName && a.name === requestedAreaName)
      );
      if (match) {
        zoneTransferFee = match.isFree ? 0 : Number(match.price || 0);
      }
    } else if (requestedZoneId) {
      const customZone = await prisma.zone.findUnique({ where: { id: requestedZoneId } });
      if (customZone) {
        zoneTransferFee = customZone.transferFee;
      }
    }

    // Validate promo code on server
    let promoCodeId: string | null = null;
    let verifiedPromo = null;
    if (promoCode) {
      verifiedPromo = await validatePromoCode(promoCode);
      if (verifiedPromo) {
        promoCodeId = verifiedPromo.id;
      }
    }

    const vSpecs = (tour.verticalSpecs as Record<string, any> | null) || {};
    const tourVertical = (tour.vertical as 'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE') || 'EXPERIENCE';
    let computedNights = 1;
    const parsedCheckIn = checkInDate ? new Date(`${String(checkInDate).slice(0, 10)}T00:00:00Z`) : null;
    const parsedCheckOut = checkOutDate ? new Date(`${String(checkOutDate).slice(0, 10)}T00:00:00Z`) : null;
    if (tourVertical === 'STAY' && parsedCheckIn && parsedCheckOut && isFinite(parsedCheckIn.getTime()) && isFinite(parsedCheckOut.getTime()) && parsedCheckOut > parsedCheckIn) {
      computedNights = Math.max(1, Math.round((parsedCheckOut.getTime() - parsedCheckIn.getTime()) / 86_400_000));
    }
    const isRoundTrip = tourVertical === 'TRANSFER' && Boolean(roundTrip);
    const parsedServiceUnits = tourVertical === 'SERVICE' ? Math.max(1, Number(serviceUnits || 1)) : 1;
    const selectedStayUnit = tourVertical === 'STAY'
      ? (tour.stayUnits.find((u) => u.id === body.stayUnitId) || tour.stayUnits[0] || null)
      : null;

    if (tourVertical === 'STAY') {
      normalizedBookingAnswers._checkInDate = checkInDate || departureDate;
      if (checkOutDate) normalizedBookingAnswers._checkOutDate = checkOutDate;
      normalizedBookingAnswers._nightsCount = computedNights;
    } else if (tourVertical === 'TRANSFER') {
      normalizedBookingAnswers._roundTrip = isRoundTrip;
      if (returnDate) normalizedBookingAnswers._returnDate = returnDate;
    } else if (tourVertical === 'SERVICE') {
      normalizedBookingAnswers._serviceUnits = parsedServiceUnits;
    }

    const affiliateCode = request.cookies.get('talago_ref')?.value?.trim().toUpperCase().slice(0, 16) || null;
    const verifiedAffiliate = affiliateCode
      ? await prisma.affiliateProfile.findFirst({
          where: { referralCode: affiliateCode, status: 'VERIFIED' },
          select: { id: true, commissionRate: true, commissionBps: true },
        })
      : null;

    const rates = resolveCommissionAndDepositRates({
      global: financialRules,
      supplier: tour.supplier
        ? {
            commissionBps: tour.supplier.commissionBps ?? Math.round((tour.supplier.commissionRate ?? 15) * 100),
            depositBps: tour.supplier.depositBps,
            depositLinkedToCommission: tour.supplier.depositLinkedToCommission,
          }
        : null,
      affiliate: verifiedAffiliate
        ? {
            commissionBps:
              verifiedAffiliate.commissionBps ?? Math.round((verifiedAffiliate.commissionRate ?? 8) * 100),
          }
        : null,
      listing: {
        commissionOverrideBps: tour.commissionOverrideBps,
        depositOverrideBps: tour.depositOverrideBps,
        depositLinkedToCommission: tour.depositLinkedToCommission,
      },
    });

    const addonsMinor = Math.round(verifiedAddonsTotal * 100);
    const pickupFeeMinor = tourVertical === 'STAY' ? 0 : Math.round(zoneTransferFee * 100);
    const baseExpOrStay = tourVertical === 'STAY'
      ? calculateStayPriceMinor({
          nights: computedNights,
          nightlyPriceMinor: selectedStayUnit?.nightlyPriceMinor ?? Math.round(effectiveAdultPrice * 100),
          cleaningFeeMinor: selectedStayUnit?.cleaningFeeMinor ?? Math.round(Number(vSpecs.cleaningFee || 0) * 100),
          addonsMinor,
        })
      : calculateExperiencePriceMinor({
          mode:
            tourVertical === 'TRANSFER'
              ? 'TRANSFER_VEHICLE'
              : tourVertical === 'SERVICE'
                ? 'SERVICE_UNIT'
                : 'PER_PERSON',
          adultsCount: finalAdultsCount,
          childrenCount: finalChildrenCount,
          infantsCount: finalInfantsCount,
          adultPriceMinor: Math.round(effectiveAdultPrice * 100),
          childPriceMinor: Math.round(effectiveChildPrice * 100),
          infantPriceMinor: Math.round(effectiveInfantPrice * 100),
          groupOrUnitPriceMinor: Math.round(effectiveAdultPrice * 100),
          unitsCount: parsedServiceUnits,
          roundTrip: isRoundTrip,
          addonsMinor,
          pickupFeeMinor,
        });

    let promoDiscountMinor = 0;
    if (verifiedPromo) {
      const minMinor = Math.round((verifiedPromo.minBookingValue || 0) * 100);
      if (baseExpOrStay.subtotalMinor >= minMinor) {
        if (verifiedPromo.type === 'percentage') {
          promoDiscountMinor = Math.round((baseExpOrStay.subtotalMinor * verifiedPromo.value) / 100);
        } else {
          promoDiscountMinor = Math.round(verifiedPromo.value * 100);
        }
      }
    }

    const baseTotalMinor = Math.max(0, baseExpOrStay.subtotalMinor - Math.min(baseExpOrStay.subtotalMinor, promoDiscountMinor));
    const baseSettlement = calculateSettlementMinor({
      totalMinor: baseTotalMinor,
      paymentScheme: paymentScheme as 'FULL_ONLINE' | 'DEPOSIT_ONLINE' | 'PAY_ON_ARRIVAL',
      platformCommissionBps: rates.platformCommissionBps,
      affiliateCommissionBps: verifiedAffiliate ? rates.affiliateCommissionBps : 0,
      depositBps: rates.depositBps,
      depositLinkedToCommission: rates.depositLinkedToCommission,
    });

    const finalTotal = Math.round(baseTotalMinor) / 100;
    const amountPaidOnline = Math.round(baseSettlement.paidOnlineMinor) / 100;
    const amountDueOnArrival = Math.round(baseSettlement.dueOnArrivalMinor) / 100;

    const bookingReference = generateBookingReference();

    // Authoritative session check (supports Telegram, Google, Email seamlessly)
    const authSession = await getSessionFromRequest(request);
    const auth = authSession
      ? {
          user: {
            id: authSession.id,
            email: authSession.email || (authSession.telegramId ? `telegram-${authSession.telegramId}@noreply.talago.com` : null),
            phone: authSession.phone || null,
            name: authSession.name,
          },
        }
      : await resolveRequestUser(request);

    const authUserEmail = auth?.user.email?.toLowerCase() ?? null;
    const authenticatedCustomerId = authSession?.id || (auth?.user?.id ? auth.user.id : null);

    // Wrap all record creation in a Serializable transaction.
    // enforceCapacity runs INSIDE the tx using the tx client so that the
    // capacity read and booking insert are a single atomic unit — eliminating
    // the check-then-act race condition.
    const result = await prisma.$transaction(async (tx) => {
      // --- Atomic capacity check (uses tx client, not global prisma) ---
      if (tourVertical === 'STAY' && selectedStayUnit) {
        const start = parsedCheckIn && isFinite(parsedCheckIn.getTime())
          ? parsedCheckIn
          : new Date(`${departureDate}T00:00:00Z`);
        const end = parsedCheckOut && isFinite(parsedCheckOut.getTime()) && parsedCheckOut > start
          ? parsedCheckOut
          : new Date(start.getTime() + computedNights * 86_400_000);
        await enforceStayCapacity(
          {
            tourId,
            stayUnitId: selectedStayUnit.id,
            startDate: start,
            endDate: end,
            unitsRequested: 1,
          },
          tx,
        );
      } else {
        await enforceCapacity(
          {
            tourId,
            date: new Date(departureDate + 'T00:00:00'),
            requestedGuests: totalGuests,
          },
          tx,
        );
      }

      if (verifiedPromo && promoCodeId) {
        await tx.promoCode.update({
          where: { id: promoCodeId },
          data: { usedCount: { increment: 1 } },
        });
      }

      // Resolve CustomerProfile:
      // If customer is authenticated, bind booking to their registered account profile by canonical ID.
      // If customer is guest, use or create shadow profile for guest tracking.
      let profile;
      let existingProfile = null;
      const now = new Date();

      if (authenticatedCustomerId) {
        existingProfile = await tx.customerProfile.findUnique({
          where: { id: authenticatedCustomerId },
        });

        if (existingProfile) {
          const updateData: Record<string, any> = {
            isShadow: false,
            lastMagicLinkAt: now,
          };
          if ((!existingProfile.phone || existingProfile.phone.trim() === '') && phone.trim()) {
            updateData.phone = phone.trim();
            updateData.phoneNormalized = phoneMatchKey(phone.trim()) ?? undefined;
          }
          if (
            rawEmail &&
            (existingProfile.email.endsWith('@noreply.talago.com') || !existingProfile.email)
          ) {
            const emailConflict = await tx.customerProfile.findFirst({
              where: {
                email: { equals: rawEmail.toLowerCase().trim(), mode: 'insensitive' },
                id: { not: existingProfile.id },
              },
              select: { id: true },
            });
            if (!emailConflict) {
              updateData.email = rawEmail.toLowerCase().trim();
            }
          }
          if (
            (!existingProfile.name || existingProfile.name === 'User' || existingProfile.name.startsWith('Traveler #')) &&
            leadName.trim()
          ) {
            updateData.name = leadName.trim();
          }
          profile = await tx.customerProfile.update({
            where: { id: existingProfile.id },
            data: updateData,
          });
        }
      }

      if (!profile && authUserEmail) {
        const telegramMatch = authUserEmail.match(/^telegram-(\d+)@noreply\.talago\.com$/);
        existingProfile = await tx.customerProfile.findFirst({
          where: {
            OR: [
              { email: authUserEmail },
              ...(telegramMatch ? [{ telegramId: telegramMatch[1] }] : []),
            ],
          },
        });

        if (existingProfile) {
          const updateData: Record<string, any> = {
            isShadow: false,
            lastMagicLinkAt: now,
          };
          if ((!existingProfile.phone || existingProfile.phone.trim() === '') && phone.trim()) {
            updateData.phone = phone.trim();
            updateData.phoneNormalized = phoneMatchKey(phone.trim()) ?? undefined;
          }
          if (
            rawEmail &&
            (existingProfile.email.endsWith('@noreply.talago.com') || !existingProfile.email)
          ) {
            const emailConflict = await tx.customerProfile.findFirst({
              where: {
                email: { equals: rawEmail.toLowerCase().trim(), mode: 'insensitive' },
                id: { not: existingProfile.id },
              },
              select: { id: true },
            });
            if (!emailConflict) {
              updateData.email = rawEmail.toLowerCase().trim();
            }
          }
          if (
            (!existingProfile.name || existingProfile.name === 'User' || existingProfile.name.startsWith('Traveler #')) &&
            leadName.trim()
          ) {
            updateData.name = leadName.trim();
          }
          profile = await tx.customerProfile.update({
            where: { id: existingProfile.id },
            data: updateData,
          });
        } else {
          profile = await tx.customerProfile.create({
            data: {
              email: authUserEmail,
              name: leadName.trim() || 'Traveler',
              phone: phone.trim() || undefined,
              telegramId: telegramMatch ? telegramMatch[1] : undefined,
              isShadow: false,
              lastMagicLinkAt: now,
            },
          });
        }
      } else if (!profile) {
        const guestEmail = normalizedEmail || (phone.trim() ? deriveGuestEmail(phone.trim()) : null);
        const hasRealEmail = Boolean(rawEmail && !rawEmail.endsWith('@noreply.talago.com'));
        existingProfile = guestEmail ? await findProfileByContact(tx, guestEmail, phone.trim()) : null;

        profile = existingProfile
          ? await tx.customerProfile.update({
              where: { id: existingProfile.id },
              data: {
                ...(existingProfile.name === 'User' || !existingProfile.name ? { name: leadName.trim() } : {}),
                ...(existingProfile.phone ? {} : { phone: phone.trim() }),
                ...(hasRealEmail && existingProfile.isShadow ? { isShadow: false } : {}),
                lastMagicLinkAt: now,
              },
            })
          : await tx.customerProfile.create({
              data: {
                email: guestEmail || `guest-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@noreply.talago.com`,
                name: leadName.trim() || 'Traveler',
                phone: phone.trim() || undefined,
                phoneNormalized: phoneMatchKey(phone.trim()) || undefined,
                isShadow: !hasRealEmail,
                invitedAt: now,
                lastMagicLinkAt: now,
              },
            });
      }

      let loyaltyDiscountMinor = 0;
      let effectiveTotalMinor = baseTotalMinor;

      if (redeemLoyaltyPoints === true && authenticatedCustomerId && profile && !profile.isShadow && (profile.loyaltyPoints ?? 0) >= 100) {
        const redemption = calculatePointsRedemption(profile.loyaltyPoints, finalTotal);
        if (redemption.pointsToUse > 0 && redemption.discountUSD > 0) {
          const remainingPoints = Math.max(0, profile.loyaltyPoints - redemption.pointsToUse);
          await tx.customerProfile.update({
            where: { id: profile.id },
            data: {
              loyaltyPoints: remainingPoints,
              loyaltyTier: computeLoyaltyTier(remainingPoints),
            },
          });
          loyaltyDiscountMinor = Math.min(baseTotalMinor - 100, Math.round(redemption.discountUSD * 100));
          if (loyaltyDiscountMinor > 0) {
            effectiveTotalMinor = Math.max(100, baseTotalMinor - loyaltyDiscountMinor);
          }
        }
      }

      const effectiveSettlement = loyaltyDiscountMinor > 0
        ? calculateSettlementMinor({
            totalMinor: effectiveTotalMinor,
            paymentScheme: paymentScheme as 'FULL_ONLINE' | 'DEPOSIT_ONLINE' | 'PAY_ON_ARRIVAL',
            platformCommissionBps: rates.platformCommissionBps,
            affiliateCommissionBps: verifiedAffiliate ? rates.affiliateCommissionBps : 0,
            depositBps: rates.depositBps,
            depositLinkedToCommission: rates.depositLinkedToCommission,
          })
        : baseSettlement;

      const effectiveFinalTotal = effectiveSettlement.totalMinor / 100;
      const effectiveAmountPaidOnline = effectiveSettlement.paidOnlineMinor / 100;
      const effectiveAmountDueOnArrival = effectiveSettlement.dueOnArrivalMinor / 100;
      const displayConverted = convertMinorFromBase(
        effectiveSettlement.totalMinor,
        currency || financialRules.baseCurrency,
        financialRules.exchangeRates
      );
      const requestExpiresAt = tour.confirmationMode === 'REQUEST'
        ? new Date(now.getTime() + financialRules.requestTimeoutHours * 3_600_000)
        : null;

      const bookingPayload = {
        tourId,
        zoneId: tour.zoneId,
        hotelName: hotelName?.trim() || null,
        pickupType: effectivePickupType.toUpperCase(),
        pickupLocationName: (pickupLocationName || hotelName || '').trim() || null,
        pickupAddress: pickupAddress?.trim() || null,
        travelDate: new Date(departureDate + 'T00:00:00'),
        startDate: tourVertical === 'STAY' ? (parsedCheckIn || new Date(`${departureDate}T00:00:00Z`)) : null,
        endDate: tourVertical === 'STAY'
          ? (parsedCheckOut && parsedCheckOut > (parsedCheckIn || new Date(`${departureDate}T00:00:00Z`))
              ? parsedCheckOut
              : new Date((parsedCheckIn || new Date(`${departureDate}T00:00:00Z`)).getTime() + computedNights * 86_400_000))
          : null,
        nights: tourVertical === 'STAY' ? computedNights : null,
        stayUnitId: selectedStayUnit?.id ?? null,
        confirmationMode: tour.confirmationMode,
        requestExpiresAt,
        guestCount: totalGuests,
        adultsCount: finalAdultsCount,
        childrenCount: finalChildrenCount,
        infantsCount: finalInfantsCount,
        totalPriceUSD: effectiveFinalTotal,
        customerName: leadName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        customerPhoneNormalized: phoneMatchKey(phone.trim()),
        roomNumber: roomNumber?.trim() || null,
        selectedPickupTime: pickupTime || null,
        pickupDirectives: pickupDirectives?.trim() || null,
        flightNumbers: flightNumbers?.trim() || null,
        currency: currency || financialRules.baseCurrency,
        bedConfiguration: bedConfiguration?.trim() || null,
        specialRequirements: specialRequirements?.trim() || null,
        selectedAddons: validatedSelectedAddons.length > 0 ? validatedSelectedAddons : undefined,
        bookingAnswers: normalizedBookingAnswers && typeof normalizedBookingAnswers === 'object' && Object.keys(normalizedBookingAnswers).length > 0 ? normalizedBookingAnswers : undefined,
        paymentScheme,
        amountPaidOnline: effectiveAmountPaidOnline,
        amountDueOnArrival: effectiveAmountDueOnArrival,
        platformFeeUSD: tour.supplierId ? effectiveSettlement.platformFeeMinor / 100 : null,
        supplierNetUSD: tour.supplierId ? effectiveSettlement.supplierNetMinor / 100 : null,
        subtotalMinor: baseExpOrStay.subtotalMinor,
        discountMinor: promoDiscountMinor + loyaltyDiscountMinor,
        paidOnlineMinor: effectiveSettlement.paidOnlineMinor,
        dueOnArrivalMinor: effectiveSettlement.dueOnArrivalMinor,
        platformFeeMinor: effectiveSettlement.platformFeeMinor,
        affiliateCommissionMinor: effectiveSettlement.affiliateCommissionMinor,
        supplierNetMinor: effectiveSettlement.supplierNetMinor,
        whoOwesWhom: effectiveSettlement.whoOwesWhom,
        settlementDeltaMinor: effectiveSettlement.settlementDeltaMinor,
        chargeCurrency: financialRules.baseCurrency,
        displayCurrency: currency || financialRules.baseCurrency,
        displayTotalMinor: displayConverted.convertedMinor,
        fxRateLocked: displayConverted.rate,
        promoCodeId: promoCodeId || null,
        affiliateCode,
        customerProfileId: profile.id,
        whatsappOptIn: formData.whatsappOptIn !== undefined ? Boolean(formData.whatsappOptIn) : true,
        status:
          tour.confirmationMode === 'REQUEST'
            ? BookingStatus.PENDING
            : paymentScheme === PaymentScheme.PAY_ON_ARRIVAL
              ? BookingStatus.CONFIRMED
              : BookingStatus.PENDING,
        paymentStatus: paymentScheme === PaymentScheme.PAY_ON_ARRIVAL ? 'CASH' : 'PENDING',
      };

      // Update canonical INTERESTED Booking in-place (preserving booking.id & bookingReference) or create a new Booking
      const booking = existingInterestedBookingId
        ? await tx.booking.update({
            where: { id: existingInterestedBookingId },
            data: bookingPayload,
          })
        : await tx.booking.create({
            data: {
              ...bookingPayload,
              bookingReference,
              accessToken: generateAccessToken(),
              idempotencyKey: idempotencyKey || null,
            },
          });

      // Create Payment
      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          provider: paymentScheme === PaymentScheme.PAY_ON_ARRIVAL ? 'CASH_ON_ARRIVAL' : 'PAYMOB',
          idempotencyKey: idempotencyKey ? `${idempotencyKey}-pay` : `${booking.bookingReference}-pay`,
          amountMinor: effectiveSettlement.paidOnlineMinor,
          currency: financialRules.baseCurrency,
          status: paymentScheme === PaymentScheme.PAY_ON_ARRIVAL ? 'CAPTURED' : 'PENDING',
          capturedAt: paymentScheme === PaymentScheme.PAY_ON_ARRIVAL ? now : null,
        },
      });

      // Create AffiliateReferral if a verified affiliate is attributed
      if (verifiedAffiliate) {
        const commissionMinor = effectiveSettlement.affiliateCommissionMinor;
        await tx.affiliateReferral.upsert({
          where: { bookingId: booking.id },
          create: {
            affiliateId: verifiedAffiliate.id,
            bookingId: booking.id,
            bookingReference: booking.bookingReference,
            commissionMinor,
            currency: financialRules.baseCurrency,
            status: paymentScheme === PaymentScheme.PAY_ON_ARRIVAL ? 'APPROVED' : 'PENDING',
          },
          update: {
            commissionMinor,
          },
        });
      }

      return {
        booking,
        transaction: payment,
        profileId: profile.id,
        profileEmail: profile.email,
        profilePhone: profile.phone,
        profileTelegramPhone: profile.telegramPhone,
        shouldInvite: !authUserEmail && (!existingProfile || existingProfile.isShadow),
      };
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });

    if (authUserEmail && result.profileId) {
      const metaPhone = typeof (auth?.user as any)?.user_metadata?.phone === 'string' ? (auth?.user as any).user_metadata.phone : null;
      await adoptOwnedBookings({
        profileId: result.profileId,
        emails: [authUserEmail, rawEmail, normalizedEmail, result.profileEmail],
        phones: [phone, result.profilePhone, result.profileTelegramPhone, auth?.user.phone, metaPhone],
      }).catch((error) => {
        console.warn('[checkout-initialize] booking adoption warning:', error);
      });
    } else if (!authUserEmail && rawEmail && !rawEmail.endsWith('@noreply.talago.com')) {
      // Auto-provision Supabase Auth user for new guests (non-fatal if already registered)
      // so they can sign in / reset password later with the same email and find this booking.
      try {
        await supabaseAdmin.auth.admin.createUser({
          email: normalizedEmail,
          email_confirm: true,
          user_metadata: {
            name: leadName.trim(),
            phone: phone.trim(),
            provisionedVia: 'booking_checkout',
          },
        });
      } catch {
        // Non-fatal: user may already exist in Supabase Auth
      }
    }

    // A booking is only a conversion after its payment/confirmation state says so.
    // Online payment starts an in-progress lead; the verified webhook completes it.
    // Ensure 1:1 BookingConversation attached to this canonical Booking
    try {
      const resolvedTourTitle = (() => {
        const t = tour.translations as Record<string, { title?: string }> | null;
        return t?.en?.title || 'Talago Experience';
      })();

      const bookingConv = await prisma.bookingConversation.upsert({
        where: { bookingId: result.booking.id },
        create: {
          bookingId: result.booking.id,
          visitorName: leadName.trim(),
          visitorEmail: email.trim() || undefined,
          visitorPhone: phone.trim() || undefined,
          tourTitle: resolvedTourTitle,
          lastPagePath: `/booking/${result.booking.accessToken}`,
        },
        update: {
          visitorName: leadName.trim(),
          visitorEmail: email.trim() || undefined,
          visitorPhone: phone.trim() || undefined,
          tourTitle: resolvedTourTitle,
          lastPagePath: `/booking/${result.booking.accessToken}`,
          status: 'OPEN',
          lastMessageAt: new Date(),
        },
        select: { id: true },
      });

      const existingMsg = await prisma.bookingMessage.findFirst({
        where: {
          conversationId: bookingConv.id,
          body: { contains: `[BOOKING CONFIRMED]` },
        },
      });

      if (!existingMsg) {
        const bookingSummary = `[BOOKING CONFIRMED] Reference: #${result.booking.bookingReference} | Guest: ${leadName.trim()} | Tour: ${resolvedTourTitle} | Date: ${departureDate} | Guests: ${totalGuests} (${finalAdultsCount} adults${finalChildrenCount > 0 ? `, ${finalChildrenCount} children` : ''}${finalInfantsCount > 0 ? `, ${finalInfantsCount} infants` : ''}) | Status: ${result.booking.status} | Total: $${finalTotal.toFixed(2)}`;

        await prisma.bookingMessage.create({
          data: {
            conversationId: bookingConv.id,
            sender: 'SYSTEM',
            body: bookingSummary,
          },
        });
      }
    } catch (convErr) {
      console.warn('[initialize] BookingConversation non-fatal warning:', convErr);
    }

    // Persist in-app Admin Notification for the created/confirmed booking (idempotent, independent of external email/Telegram)
    try {
      const notifMsgId = `booking-${result.booking.id}`;
      const existingNotif = await prisma.notificationLog.findFirst({
        where: { channel: 'NEW_BOOKING_ALERT', messageId: notifMsgId },
        select: { id: true },
      });
      if (!existingNotif) {
        const tMap = tour.translations as Record<string, { title?: string }> | null;
        const notifTourTitle = tMap?.en?.title || tour.slug;
        await prisma.notificationLog.create({
          data: {
            bookingId: result.booking.id,
            channel: 'NEW_BOOKING_ALERT',
            recipient: 'Admin Dashboard',
            status: 'UNREAD',
            messageId: notifMsgId,
            errorMessage: JSON.stringify({
              bookingId: result.booking.id,
              bookingReference: result.booking.bookingReference,
              customerName: result.booking.customerName,
              customerPhone: result.booking.customerPhone,
              tourTitle: notifTourTitle,
              travelDate: departureDate,
              guestCount: totalGuests,
              totalPriceUSD: finalTotal,
              currency: result.booking.currency,
              bookingStatus: result.booking.status,
              paymentScheme,
            }),
          },
        });
      }
    } catch (adminNotifErr) {
      console.warn('[initialize] Admin notification persistence warning:', adminNotifErr);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Notification dispatch: PDF boarding pass + WhatsApp + Telegram
    // Bounded with Promise.race so serverless execution context stays alive
    // until completion, while never blocking guest response longer than 4000ms.
    // ─────────────────────────────────────────────────────────────────────────
    try {
      const dispatchTask = async () => {
        const { generateAndStoreBoardingPassPdf } = await import('@/utils/pdfGenerator');
        const pdfUrl = await generateAndStoreBoardingPassPdf(result.booking.id);

        const { dispatchBookingNotifications } = await import('@/utils/notificationDispatcher');
        await dispatchBookingNotifications(result.booking.id, pdfUrl ?? undefined);
      };

      await Promise.race([
        dispatchTask(),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
    } catch (bgErr) {
      console.error('[initialize] Notification dispatch failed:', bgErr);
    }

    const responsePayload: InitializeResponse = {
      bookingId: result.booking.id,
      bookingReference: result.booking.bookingReference,
      accessToken: result.booking.accessToken,
      transactionId: result.transaction.id,
      amountPaidOnline,
      amountDueOnArrival,
      scheme: paymentScheme as PaymentScheme,
      // The confirmation page is reached with the access token, not the id and
      // not the human-readable bookingReference.
      confirmationUrl: `/booking/${result.booking.accessToken}`,
    };

    // Trigger Supabase invitation email for new/shadow profiles with real emails only.
    // Skip the Supabase invite for derived noreply addresses (phone-only guests).
    if (result.shouldInvite && !isPhoneOnlyBooking) {
      try {
        const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
          email.trim().toLowerCase(),
          {
            redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin}/my-bookings`,
          }
        );
        if (inviteError) {
          logger.info('Supabase auto-invite notice', { message: inviteError.message });
        } else {
          logger.info('Sent auto-invite email.');
        }
      } catch (err) {
        console.error('Supabase auto-invite background failure:', err);
      }
    }

    // If online payment is needed, run gateway handshake via PaymentGatewayProvider
    if (paymentScheme !== PaymentScheme.PAY_ON_ARRIVAL && result.booking.paidOnlineMinor > 0) {
      try {
        const gateway = getPaymentGatewayProvider('PAYMOB');
        const egpConversion = convertMinorFromBase(
          result.booking.paidOnlineMinor,
          'EGP',
          financialRules.exchangeRates
        );
        const isTestMock =
          process.env.VERCEL_ENV !== 'production' &&
          (process.env.PAYMOB_MOCK === 'true' ||
            (Boolean(process.env.ADMIN_API_TOKEN) &&
              request.headers.get('x-mock-paymob') === process.env.ADMIN_API_TOKEN));
        const gatewayResult = await gateway.createPayment({
          bookingId: result.booking.id,
          bookingReference: result.booking.bookingReference,
          amountMinor: egpConversion.convertedMinor,
          currency: 'EGP',
          idempotencyKey: result.transaction.idempotencyKey,
          mock: isTestMock,
          customer: {
            name: leadName.trim(),
            email: email.trim(),
            phone: phone.trim(),
          },
        });
        await prisma.payment.update({
          where: { id: result.transaction.id },
          data: { providerRef: gatewayResult.providerRef },
        });
        responsePayload.gatewayIframeUrl = gatewayResult.checkoutUrl;
      } catch (gatewayErr) {
        console.error('Paymob session initiation failed during initialize:', gatewayErr);
        return NextResponse.json(
          {
            error: 'Payment gateway is temporarily unavailable. Please try again or choose Pay on Arrival.',
            code: 'GATEWAY_UNAVAILABLE',
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (error) {
    if (error instanceof CapacityExceededError) {
      return NextResponse.json(
        { error: error.message, code: 'CAPACITY_EXCEEDED' },
        { status: 409 }
      );
    }
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2034') {
      return NextResponse.json(
        {
          error: 'This experience is experiencing high booking demand. Please try confirming again.',
          code: 'CONCURRENCY_CONFLICT',
        },
        { status: 409 }
      );
    }
    // Atomic race handling: if concurrent duplicate request hit at the same millisecond with the same idempotencyKey
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2002') {
      if (idempotencyKey) {
        const existingByKey = await prisma.booking.findUnique({
          where: { idempotencyKey },
          select: {
            id: true,
            bookingReference: true,
            accessToken: true,
            status: true,
            paymentStatus: true,
            paymentScheme: true,
            totalPriceUSD: true,
            amountPaidOnline: true,
            amountDueOnArrival: true,
            currency: true,
          },
        });
        if (existingByKey) {
          return NextResponse.json({
            success: true,
            bookingId: existingByKey.id,
            bookingReference: existingByKey.bookingReference,
            accessToken: existingByKey.accessToken,
            confirmationUrl: `/booking/${existingByKey.accessToken}`,
            paymentScheme: existingByKey.paymentScheme,
            totalPrice: existingByKey.totalPriceUSD,
            amountPaidOnline: existingByKey.amountPaidOnline,
            amountDueOnArrival: existingByKey.amountDueOnArrival,
            currency: existingByKey.currency,
            status: existingByKey.status,
            isExisting: true,
          });
        }
      }
    }
    console.error('Checkout initialize API error:', error);
    return NextResponse.json(
      { error: 'An unexpected server error occurred. Please try again.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
