import { prisma } from '@/lib/prisma';
import type { Prisma, PrismaClient } from '@prisma/client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AvailabilityCheckParams {
  tourId: string;
  date: Date;
  timeSlotId?: string | null;
  requestedGuests: number;
}

export interface AvailabilityResult {
  available: boolean;
  remainingSeats: number;
  totalCapacity: number;
  confirmedGuests: number;
  timeSlotLabel?: string;
}

export class CapacityExceededError extends Error {
  constructor(
    message: string,
    public readonly remainingSeats: number,
    public readonly totalCapacity: number,
  ) {
    super(message);
    this.name = 'CapacityExceededError';
  }
}

// ---------------------------------------------------------------------------
// Availability Checker — accepts an optional tx client so it can run inside
// a transaction (preventing the read-then-write race condition).
// ---------------------------------------------------------------------------

export type TxClient = Prisma.TransactionClient | PrismaClient;

export async function checkAvailability(
  params: AvailabilityCheckParams,
  db: TxClient = prisma,
): Promise<AvailabilityResult> {
  const { tourId, date, timeSlotId, requestedGuests } = params;

  // Normalize date to midnight for consistent day-level comparison
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  // Slot-level capacity check
  if (timeSlotId) {
    const slot = await db.tourTimeSlot.findUnique({
      where: { id: timeSlotId },
      select: {
        id: true,
        label: true,
        maxCapacityPerSlot: true,
        tourId: true,
      },
    });

    if (!slot || slot.tourId !== tourId) {
      return {
        available: false,
        remainingSeats: 0,
        totalCapacity: 0,
        confirmedGuests: 0,
        timeSlotLabel: undefined,
      };
    }

    const confirmedInSlot = await db.booking.aggregate({
      where: {
        tourId,
        timeSlotId,
        travelDate: { gte: dayStart, lt: dayEnd },
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
      _sum: { guestCount: true },
    });

    const confirmedGuests = confirmedInSlot._sum.guestCount ?? 0;
    const remainingSeats = Math.max(0, slot.maxCapacityPerSlot - confirmedGuests);

    return {
      available: remainingSeats >= requestedGuests,
      remainingSeats,
      totalCapacity: slot.maxCapacityPerSlot,
      confirmedGuests,
      timeSlotLabel: slot.label,
    };
  }

  // Tour-level daily capacity check — also honours TourAvailability overrides
  const [tour, dateOverride] = await Promise.all([
    db.tour.findUnique({
      where: { id: tourId },
      select: { maxCapacity: true },
    }),
    // Look up an explicit date override for this calendar day (UTC midnight)
    (db as PrismaClient).tourAvailability
      ? (db as PrismaClient).tourAvailability.findUnique({
          where: {
            tourId_date: {
              tourId,
              date: new Date(`${date.toISOString().slice(0, 10)}T00:00:00.000Z`),
            },
          },
          select: { status: true, capacityOverride: true },
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  if (!tour) {
    return {
      available: false,
      remainingSeats: 0,
      totalCapacity: 0,
      confirmedGuests: 0,
    };
  }

  // If the date is explicitly blocked, reject immediately
  if (dateOverride && ['BLACKOUT', 'CLOSED', 'WEATHER_CANCELLED', 'PRIVATE_EVENT'].includes(dateOverride.status)) {
    return {
      available: false,
      remainingSeats: 0,
      totalCapacity: dateOverride.capacityOverride ?? tour.maxCapacity,
      confirmedGuests: 0,
    };
  }

  // Effective capacity: prefer per-date override over tour default
  const effectiveCapacity = dateOverride?.capacityOverride ?? tour.maxCapacity;

  const confirmedForDay = await db.booking.aggregate({
    where: {
      tourId,
      travelDate: { gte: dayStart, lt: dayEnd },
      status: { in: ['PENDING', 'CONFIRMED'] },
    },
    _sum: { guestCount: true },
  });

  const confirmedGuests = confirmedForDay._sum.guestCount ?? 0;

  // Also honour an explicit SOLD_OUT override
  if (dateOverride?.status === 'SOLD_OUT') {
    return {
      available: false,
      remainingSeats: 0,
      totalCapacity: effectiveCapacity,
      confirmedGuests,
    };
  }

  const remainingSeats = Math.max(0, effectiveCapacity - confirmedGuests);

  return {
    available: remainingSeats >= requestedGuests,
    remainingSeats,
    totalCapacity: effectiveCapacity,
    confirmedGuests,
  };
}


// ---------------------------------------------------------------------------
// Enforcement — throws CapacityExceededError if capacity is exceeded.
// Pass `db` to run inside a transaction for atomic check-then-insert.
// ---------------------------------------------------------------------------

export async function enforceCapacity(
  params: AvailabilityCheckParams,
  db: TxClient = prisma,
): Promise<AvailabilityResult> {
  const result = await checkAvailability(params, db);

  if (!result.available) {
    const label = result.timeSlotLabel ? ` (${result.timeSlotLabel})` : '';
    throw new CapacityExceededError(
      `This experience${label} is fully booked. Only ${result.remainingSeats} seats remain out of ${result.totalCapacity}.`,
      result.remainingSeats,
      result.totalCapacity,
    );
  }

  return result;
}

// ---------------------------------------------------------------------------
// S2 Stay Per-Night Capacity Enforcement (atomic inside tx)
// ---------------------------------------------------------------------------

export async function enforceStayCapacity(
  params: {
    tourId: string;
    stayUnitId: string;
    startDate: Date;
    endDate: Date;
    unitsRequested?: number;
  },
  db: TxClient = prisma
): Promise<{ available: boolean; nights: number }> {
  const { tourId, stayUnitId, startDate, endDate, unitsRequested = 1 } = params;
  const start = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()));
  const end = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate()));
  const nights = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));

  const unit = await db.stayUnit.findUnique({
    where: { id: stayUnitId },
    select: { id: true, tourId: true, quantity: true, minNights: true, maxNights: true, isActive: true },
  });
  if (!unit || unit.tourId !== tourId || !unit.isActive) {
    throw new CapacityExceededError('Stay unit is unavailable.', 0, 0);
  }
  if (nights < unit.minNights || nights > unit.maxNights) {
    throw new CapacityExceededError(
      `Stay length must be between ${unit.minNights} and ${unit.maxNights} nights.`,
      0,
      unit.quantity
    );
  }

  for (let i = 0; i < nights; i++) {
    const nightDate = new Date(start.getTime() + i * 86_400_000);
    const override = await db.tourAvailability.findFirst({
      where: { tourId, stayUnitId, date: nightDate },
      select: { status: true, capacityOverride: true },
    });
    if (override && ['SOLD_OUT', 'CLOSED', 'BLACKOUT', 'PRIVATE_EVENT'].includes(override.status)) {
      throw new CapacityExceededError(`Night ${nightDate.toISOString().slice(0, 10)} is unavailable.`, 0, unit.quantity);
    }
    const maxUnits = override?.capacityOverride ?? unit.quantity;
    const overlapping = await db.booking.count({
      where: {
        tourId,
        stayUnitId,
        status: { in: ['PENDING', 'CONFIRMED', 'COMPLETED'] },
        startDate: { lte: nightDate },
        endDate: { gt: nightDate },
      },
    });
    if (overlapping + unitsRequested > maxUnits) {
      throw new CapacityExceededError(
        `No units remaining for ${nightDate.toISOString().slice(0, 10)}.`,
        Math.max(0, maxUnits - overlapping),
        maxUnits
      );
    }
  }

  return { available: true, nights };
}
