import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { checkExperienceAvailability } from './availability';
import { calculateExperiencePrice, ExperienceExtraOption } from './pricing';

export interface CreateExperienceBookingInput {
  experienceId: string;
  travelDate: string;
  timeSlot: string;
  adultsCount: number;
  childrenCount?: number;
  infantsCount?: number;
  selectedExtraIds?: string[];
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  pickupLocation?: string | null;
  specialRequests?: string | null;
  paymentMethod?: 'PAY_ON_ARRIVAL' | 'FULL_ONLINE' | 'DEPOSIT_ONLINE';
  idempotencyKey?: string | null;
  authenticatedCustomerId?: string | null;
}

function generateBookingReference(): string {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `TLG-EXP-${datePart}-${suffix}`;
}

export async function createExperienceBooking(input: CreateExperienceBookingInput) {
  if (!(await isFeatureEnabled('domain.experiences'))) {
    throw new Error('Experiences domain is currently disabled');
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

  if (input.idempotencyKey) {
    const existing = await prisma.experienceBooking.findUnique({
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

  const adults = Math.max(1, Math.trunc(input.adultsCount));
  const children = Math.max(0, Math.trunc(input.childrenCount ?? 0));
  const infants = Math.max(0, Math.trunc(input.infantsCount ?? 0));
  const totalGuests = adults + children + infants;

  const created = await prisma.$transaction(async (tx) => {
    const exp = await tx.experience.findUnique({
      where: { id: input.experienceId },
      include: {
        translations: { where: { locale: 'en' }, take: 1 },
        supplier: { select: { commissionRateBps: true } },
      },
    });

    if (!exp || exp.archivedAt || exp.approvalStatus !== 'PUBLISHED') {
      throw new Error('Experience is not available for booking');
    }

    const avail = await checkExperienceAvailability(
      {
        experienceId: exp.id,
        travelDate: input.travelDate,
        timeSlot: input.timeSlot,
        requestedGuests: totalGuests,
      },
      tx,
    );

    if (!avail.available) {
      throw new Error(`Experience unavailable: ${avail.reason}`);
    }

    const extrasCatalog = Array.isArray(exp.extrasJson)
      ? (exp.extrasJson as unknown as ExperienceExtraOption[])
      : [];

    const pricing = calculateExperiencePrice({
      pricingModel: exp.pricingModel,
      currency: exp.currency,
      basePriceMinor: exp.basePriceMinor,
      childPriceMinor: exp.childPriceMinor,
      infantPriceMinor: exp.infantPriceMinor,
      privatePriceMinor: exp.privatePriceMinor,
      slotPriceOverrideMinor: avail.slotPriceOverrideMinor,
      datePriceOverrideMinor: avail.datePriceOverrideMinor,
      adultsCount: adults,
      childrenCount: children,
      infantsCount: infants,
      extrasCatalog,
      selectedExtraIds: input.selectedExtraIds,
      platformFeeBps: exp.supplier?.commissionRateBps ?? 1500,
    });

    const paymentMethod = input.paymentMethod ?? 'PAY_ON_ARRIVAL';
    const isOnlinePayment = paymentMethod === 'FULL_ONLINE' || paymentMethod === 'DEPOSIT_ONLINE';
    const status = isOnlinePayment
      ? 'PENDING_PAYMENT'
      : exp.instantConfirm
        ? 'CONFIRMED'
        : 'PENDING_CONFIRMATION';

    const travelDate = new Date(`${input.travelDate.slice(0, 10)}T00:00:00.000Z`);
    const accessToken = crypto.randomBytes(32).toString('hex');
    const bookingReference = generateBookingReference();

    return tx.experienceBooking.create({
      data: {
        bookingReference,
        accessToken,
        idempotencyKey: input.idempotencyKey ?? null,
        experienceId: exp.id,
        customerId: input.authenticatedCustomerId ?? null,
        experienceTitleSnapshot: exp.translations[0]?.title ?? exp.slug,
        experienceSlugSnapshot: exp.slug,
        travelDate,
        timeSlot: input.timeSlot,
        adultsCount: adults,
        childrenCount: children,
        infantsCount: infants,
        selectedExtrasJson: pricing.selectedExtras,
        pricingSnapshotJson: {
          pricingModel: exp.pricingModel,
          baseSubtotalMinor: pricing.baseSubtotalMinor.toString(),
          extrasSubtotalMinor: pricing.extrasSubtotalMinor.toString(),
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
        pickupLocation: input.pickupLocation?.trim() || null,
        specialRequests: input.specialRequests?.trim() || null,
        paymentMethod,
        status,
        expiresAt: isOnlinePayment ? new Date(Date.now() + 30 * 60 * 1000) : null,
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

export async function getExperienceBookingByToken(accessToken: string) {
  const booking = await prisma.experienceBooking.findUnique({
    where: { accessToken: accessToken.trim() },
    include: {
      experience: {
        select: {
          slug: true,
          coverImage: true,
          meetingPoint: true,
          pickupNotes: true,
          durationMinutes: true,
        },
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
