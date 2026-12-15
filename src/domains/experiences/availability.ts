import { ExperienceAvailabilityMode, Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type DbClient = Prisma.TransactionClient | PrismaClient;

export interface AvailabilityCheckResult {
  available: boolean;
  reason?: string;
  mode: ExperienceAvailabilityMode;
  remainingCapacity: number | null;
  slotPriceOverrideMinor: bigint | null;
  datePriceOverrideMinor: bigint | null;
}

function toUtcDateOnly(dateInput: string | Date): Date {
  const d = typeof dateInput === 'string' ? new Date(`${dateInput.slice(0, 10)}T00:00:00.000Z`) : new Date(dateInput);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function getIsoWeekday(date: Date): number {
  const day = date.getUTCDay(); // 0=Sun .. 6=Sat
  return day === 0 ? 7 : day; // 1=Mon .. 7=Sun
}

export async function checkExperienceAvailability(
  params: {
    experienceId: string;
    travelDate: string | Date;
    timeSlot: string;
    requestedGuests: number;
  },
  db: DbClient = prisma,
): Promise<AvailabilityCheckResult> {
  const exp = await db.experience.findUnique({
    where: { id: params.experienceId },
    select: {
      id: true,
      approvalStatus: true,
      archivedAt: true,
      availabilityMode: true,
      minGuests: true,
      maxGuests: true,
      bookingCutoffHours: true,
    },
  });

  if (!exp || exp.archivedAt || exp.approvalStatus !== 'PUBLISHED') {
    return {
      available: false,
      reason: 'EXPERIENCE_UNAVAILABLE',
      mode: exp?.availabilityMode ?? 'CAPACITY_TRACKED',
      remainingCapacity: 0,
      slotPriceOverrideMinor: null,
      datePriceOverrideMinor: null,
    };
  }

  if (params.requestedGuests < exp.minGuests || params.requestedGuests > exp.maxGuests) {
    return {
      available: false,
      reason: 'GUEST_COUNT_OUT_OF_RANGE',
      mode: exp.availabilityMode,
      remainingCapacity: exp.maxGuests,
      slotPriceOverrideMinor: null,
      datePriceOverrideMinor: null,
    };
  }

  const targetDate = toUtcDateOnly(params.travelDate);
  const now = new Date();
  const todayUtc = toUtcDateOnly(now);

  if (targetDate < todayUtc) {
    return {
      available: false,
      reason: 'DATE_IN_PAST',
      mode: exp.availabilityMode,
      remainingCapacity: 0,
      slotPriceOverrideMinor: null,
      datePriceOverrideMinor: null,
    };
  }

  if (exp.bookingCutoffHours > 0) {
    const cutoffDeadline = new Date(targetDate.getTime() - exp.bookingCutoffHours * 3600 * 1000);
    if (now > cutoffDeadline) {
      return {
        available: false,
        reason: 'BOOKING_CUTOFF_PASSED',
        mode: exp.availabilityMode,
        remainingCapacity: 0,
        slotPriceOverrideMinor: null,
        datePriceOverrideMinor: null,
      };
    }
  }

  const isoWeekday = getIsoWeekday(targetDate);

  // Check date-specific overrides (exact timeSlot or DEFAULT)
  const overrides = await db.experienceDateOverride.findMany({
    where: {
      experienceId: exp.id,
      date: targetDate,
      timeSlot: { in: [params.timeSlot, 'DEFAULT'] },
    },
  });

  const exactOverride = overrides.find((o) => o.timeSlot === params.timeSlot);
  const defaultOverride = overrides.find((o) => o.timeSlot === 'DEFAULT');
  const effectiveOverride = exactOverride ?? defaultOverride ?? null;

  if (effectiveOverride?.isClosed) {
    const reopened = effectiveOverride.reopenAt && now >= effectiveOverride.reopenAt;
    if (!reopened) {
      return {
        available: false,
        reason: 'DATE_CLOSED',
        mode: exp.availabilityMode,
        remainingCapacity: 0,
        slotPriceOverrideMinor: null,
        datePriceOverrideMinor: null,
      };
    }
  }

  // Check schedule slots (exact weekday or 0 = all weekdays)
  const slots = await db.experienceScheduleSlot.findMany({
    where: {
      experienceId: exp.id,
      dayOfWeek: { in: [isoWeekday, 0] },
      startTime: params.timeSlot,
    },
  });

  const activeSlot = slots.find((s) => s.dayOfWeek === isoWeekday) ?? slots.find((s) => s.dayOfWeek === 0) ?? null;

  if (activeSlot?.isClosed) {
    return {
      available: false,
      reason: 'SLOT_CLOSED',
      mode: exp.availabilityMode,
      remainingCapacity: 0,
      slotPriceOverrideMinor: null,
      datePriceOverrideMinor: null,
    };
  }

  if (
    activeSlot &&
    ((activeSlot.validFrom && targetDate < activeSlot.validFrom) ||
      (activeSlot.validUntil && targetDate > activeSlot.validUntil))
  ) {
    return {
      available: false,
      reason: 'OUTSIDE_SCHEDULE_WINDOW',
      mode: exp.availabilityMode,
      remainingCapacity: 0,
      slotPriceOverrideMinor: null,
      datePriceOverrideMinor: null,
    };
  }

  // Manual control mode does not force fixed seat inventory tracking
  if (exp.availabilityMode === 'MANUAL_CONTROL') {
    return {
      available: true,
      mode: 'MANUAL_CONTROL',
      remainingCapacity: null,
      slotPriceOverrideMinor: activeSlot?.priceOverrideMinor ?? null,
      datePriceOverrideMinor: effectiveOverride?.priceOverrideMinor ?? null,
    };
  }

  // Capacity-tracked mode: sum active non-cancelled/non-expired bookings
  const capacity =
    effectiveOverride?.capacityOverride ??
    activeSlot?.capacityOverride ??
    exp.maxGuests;

  const existingBookings = await db.experienceBooking.aggregate({
    where: {
      experienceId: exp.id,
      travelDate: targetDate,
      timeSlot: params.timeSlot,
      status: { in: ['PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED'] },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    _sum: {
      adultsCount: true,
      childrenCount: true,
      infantsCount: true,
    },
  });

  const bookedCount =
    (existingBookings._sum.adultsCount ?? 0) +
    (existingBookings._sum.childrenCount ?? 0) +
    (existingBookings._sum.infantsCount ?? 0);

  const remainingCapacity = Math.max(0, capacity - bookedCount);

  if (params.requestedGuests > remainingCapacity) {
    return {
      available: false,
      reason: 'INSUFFICIENT_CAPACITY',
      mode: 'CAPACITY_TRACKED',
      remainingCapacity,
      slotPriceOverrideMinor: activeSlot?.priceOverrideMinor ?? null,
      datePriceOverrideMinor: effectiveOverride?.priceOverrideMinor ?? null,
    };
  }

  return {
    available: true,
    mode: 'CAPACITY_TRACKED',
    remainingCapacity,
    slotPriceOverrideMinor: activeSlot?.priceOverrideMinor ?? null,
    datePriceOverrideMinor: effectiveOverride?.priceOverrideMinor ?? null,
  };
}
