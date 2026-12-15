import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { checkStayUnitAvailability, parseUtcDate } from './availability';
import { calculateStayPrice } from './pricing';

export interface CreateStayBookingInput {
  stayId: string;
  unitId: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  unitsCount?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  policyAccepted: boolean;
  specialRequests?: string | null;
  paymentMethod?: 'PAY_ON_ARRIVAL' | 'FULL_ONLINE' | 'DEPOSIT_ONLINE';
  idempotencyKey?: string | null;
  authenticatedCustomerId?: string | null;
}

function generateReference(prefix: string): string {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `TLG-${prefix}-${datePart}-${suffix}`;
}

export async function createStayBooking(input: CreateStayBookingInput) {
  if (!(await isFeatureEnabled('domain.stays'))) {
    throw new Error('Stays domain is currently disabled');
  }

  const name = input.customerName.trim();
  const phone = input.customerPhone.trim();
  const email = input.customerEmail?.trim().toLowerCase() || null;

  if (!name || name.length < 2) {
    throw new Error('Customer full name is required');
  }
  if (!phone || phone.length < 6) {
    throw new Error('Customer phone number is required');
  }
  if (!input.policyAccepted) {
    throw new Error('Property policy confirmation is required');
  }

  if (input.idempotencyKey) {
    const existing = await prisma.stayBooking.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      return {
        ...existing,
        totalAmountMinor: existing.totalAmountMinor.toString(),
        paidAmountMinor: existing.paidAmountMinor.toString(),
        remainingBalanceMinor: existing.remainingBalanceMinor.toString(),
        platformFeeMinor: existing.platformFeeMinor.toString(),
        supplierNetMinor: existing.supplierNetMinor.toString(),
        affiliateCommissionMinor: existing.affiliateCommissionMinor.toString(),
      };
    }
  }

  const created = await prisma.$transaction(async (tx) => {
    const stay = await tx.stayProperty.findUnique({
      where: { id: input.stayId },
      include: {
        translations: { where: { locale: 'en' }, take: 1 },
        supplier: { select: { commissionRateBps: true } },
      },
    });

    if (!stay || stay.archivedAt || stay.approvalStatus !== 'PUBLISHED') {
      throw new Error('Stay property is not available');
    }

    if (stay.purpose === 'PROPERTY_FOR_SALE') {
      throw new Error('Property for sale listings must use the Property Enquiry workflow');
    }

    const avail = await checkStayUnitAvailability(
      {
        stayId: stay.id,
        unitId: input.unitId,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        guestsCount: input.guestsCount,
        unitsCount: input.unitsCount ?? 1,
        acquireRowLock: true,
      },
      tx,
    );

    if (!avail.available) {
      throw new Error(`Unit unavailable: ${avail.reason}`);
    }

    const unit = await tx.stayUnit.findUniqueOrThrow({ where: { id: input.unitId } });
    const unitsCount = Math.max(1, Math.trunc(input.unitsCount ?? 1));

    const pricing = calculateStayPrice({
      purpose: stay.purpose,
      currency: stay.currency,
      nights: avail.nights,
      unitsCount,
      unitNightlyPriceMinor: unit.nightlyPriceMinor,
      stayNightlyPriceMinor: stay.nightlyPriceMinor,
      unitMonthlyPriceMinor: unit.monthlyPriceMinor,
      stayMonthlyPriceMinor: stay.monthlyPriceMinor,
      dateOverridePriceMinors: avail.dateOverridePriceMinors,
      nightDateKeys: avail.nightDateKeys,
      platformFeeBps: stay.supplier?.commissionRateBps ?? 1500,
    });

    const paymentMethod = input.paymentMethod ?? 'PAY_ON_ARRIVAL';
    const isOnline = paymentMethod === 'FULL_ONLINE' || paymentMethod === 'DEPOSIT_ONLINE';
    const status = isOnline
      ? 'PENDING_PAYMENT'
      : stay.instantConfirm
        ? 'CONFIRMED'
        : 'PENDING_CONFIRMATION';

    return tx.stayBooking.create({
      data: {
        bookingReference: generateReference('STY'),
        accessToken: crypto.randomBytes(32).toString('hex'),
        idempotencyKey: input.idempotencyKey ?? null,
        stayId: stay.id,
        unitId: unit.id,
        customerId: input.authenticatedCustomerId ?? null,
        stayTitleSnapshot: stay.translations[0]?.title ?? stay.slug,
        staySlugSnapshot: stay.slug,
        unitNameSnapshot: unit.name,
        checkInDate: parseUtcDate(input.checkInDate),
        checkOutDate: parseUtcDate(input.checkOutDate),
        nights: avail.nights,
        guestsCount: input.guestsCount,
        unitsCount,
        pricingSnapshotJson: {
          purpose: stay.purpose,
          nights: avail.nights,
          unitsCount,
          totalAmountMinor: pricing.totalAmountMinor.toString(),
          currency: pricing.currency,
        },
        currency: pricing.currency,
        totalAmountMinor: pricing.totalAmountMinor,
        paidAmountMinor: BigInt(0),
        remainingBalanceMinor: pricing.totalAmountMinor,
        platformFeeMinor: pricing.platformFeeMinor,
        supplierNetMinor: pricing.supplierNetMinor,
        affiliateCommissionMinor: pricing.affiliateCommissionMinor,
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        policyAccepted: true,
        specialRequests: input.specialRequests?.trim() || null,
        paymentMethod,
        status,
        expiresAt: isOnline ? new Date(Date.now() + 30 * 60 * 1000) : null,
        confirmedAt: status === 'CONFIRMED' ? new Date() : null,
      },
    });
  });

  return {
    ...created,
    totalAmountMinor: created.totalAmountMinor.toString(),
    paidAmountMinor: created.paidAmountMinor.toString(),
    remainingBalanceMinor: created.remainingBalanceMinor.toString(),
    platformFeeMinor: created.platformFeeMinor.toString(),
    supplierNetMinor: created.supplierNetMinor.toString(),
    affiliateCommissionMinor: created.affiliateCommissionMinor.toString(),
  };
}

export async function createPropertyEnquiry(input: {
  stayId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  message: string;
  requestViewing?: boolean;
  preferredViewingDate?: string | null;
  authenticatedCustomerId?: string | null;
}) {
  if (!(await isFeatureEnabled('domain.stays'))) {
    throw new Error('Stays domain is currently disabled');
  }

  const stay = await prisma.stayProperty.findUnique({
    where: { id: input.stayId },
    include: { translations: { where: { locale: 'en' }, take: 1 } },
  });

  if (!stay || stay.archivedAt || stay.approvalStatus !== 'PUBLISHED') {
    throw new Error('Property listing is not available');
  }

  const name = input.customerName.trim();
  const phone = input.customerPhone.trim();
  const msg = input.message.trim();

  if (!name || !phone || !msg) {
    throw new Error('Name, phone number, and message are required');
  }

  return prisma.propertyEnquiry.create({
    data: {
      enquiryReference: generateReference('ENQ'),
      accessToken: crypto.randomBytes(32).toString('hex'),
      stayId: stay.id,
      customerId: input.authenticatedCustomerId ?? null,
      stayTitleSnapshot: stay.translations[0]?.title ?? stay.slug,
      staySlugSnapshot: stay.slug,
      customerName: name,
      customerPhone: phone,
      customerEmail: input.customerEmail?.trim().toLowerCase() || null,
      message: msg,
      requestViewing: Boolean(input.requestViewing),
      preferredViewingDate: input.preferredViewingDate
        ? parseUtcDate(input.preferredViewingDate)
        : null,
      status: 'NEW',
    },
  });
}

export async function getStayBookingByToken(accessToken: string) {
  const booking = await prisma.stayBooking.findUnique({
    where: { accessToken: accessToken.trim() },
    include: {
      stay: {
        select: { slug: true, coverImage: true, checkInTime: true, checkOutTime: true },
      },
    },
  });

  if (!booking) return null;

  return {
    ...booking,
    totalAmountMinor: booking.totalAmountMinor.toString(),
    paidAmountMinor: booking.paidAmountMinor.toString(),
    remainingBalanceMinor: booking.remainingBalanceMinor.toString(),
    platformFeeMinor: booking.platformFeeMinor.toString(),
    supplierNetMinor: booking.supplierNetMinor.toString(),
    affiliateCommissionMinor: booking.affiliateCommissionMinor.toString(),
  };
}
