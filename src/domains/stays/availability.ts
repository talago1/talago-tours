import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';

type DbClient = Prisma.TransactionClient | PrismaClient;

export interface StayAvailabilityResult {
  available: boolean;
  reason?: string;
  nights: number;
  remainingUnits: number;
  nightDateKeys: string[];
  dateOverridePriceMinors: Map<string, bigint>;
}

export function parseUtcDate(input: string | Date): Date {
  const iso = typeof input === 'string' ? input.slice(0, 10) : input.toISOString().slice(0, 10);
  return new Date(`${iso}T00:00:00.000Z`);
}

export function enumerateNightKeys(checkIn: Date, checkOut: Date): string[] {
  const keys: string[] = [];
  const cursor = new Date(checkIn.getTime());
  while (cursor < checkOut) {
    keys.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}

export async function checkStayUnitAvailability(
  params: {
    stayId: string;
    unitId: string;
    checkInDate: string | Date;
    checkOutDate: string | Date;
    guestsCount: number;
    unitsCount?: number;
    acquireRowLock?: boolean;
  },
  db: DbClient = prisma,
): Promise<StayAvailabilityResult> {
  const unitsRequested = Math.max(1, Math.trunc(params.unitsCount ?? 1));
  const checkIn = parseUtcDate(params.checkInDate);
  const checkOut = parseUtcDate(params.checkOutDate);

  if (!(checkOut > checkIn)) {
    return {
      available: false,
      reason: 'INVALID_DATE_RANGE',
      nights: 0,
      remainingUnits: 0,
      nightDateKeys: [],
      dateOverridePriceMinors: new Map(),
    };
  }

  const nightDateKeys = enumerateNightKeys(checkIn, checkOut);
  const nights = nightDateKeys.length;
  const todayUtc = parseUtcDate(new Date());

  if (checkIn < todayUtc) {
    return {
      available: false,
      reason: 'CHECK_IN_IN_PAST',
      nights,
      remainingUnits: 0,
      nightDateKeys,
      dateOverridePriceMinors: new Map(),
    };
  }

  if (params.acquireRowLock) {
    await db.$executeRaw`SELECT id FROM stay_units WHERE id = ${params.unitId} FOR UPDATE`;
  }

  const unit = await db.stayUnit.findUnique({
    where: { id: params.unitId },
    include: {
      stay: {
        select: {
          id: true,
          purpose: true,
          approvalStatus: true,
          archivedAt: true,
          minNights: true,
          maxNights: true,
        },
      },
    },
  });

  if (!unit || !unit.isActive || unit.stayId !== params.stayId) {
    return {
      available: false,
      reason: 'UNIT_NOT_FOUND',
      nights,
      remainingUnits: 0,
      nightDateKeys,
      dateOverridePriceMinors: new Map(),
    };
  }

  if (unit.stay.archivedAt || unit.stay.approvalStatus !== 'PUBLISHED') {
    return {
      available: false,
      reason: 'STAY_NOT_PUBLISHED',
      nights,
      remainingUnits: 0,
      nightDateKeys,
      dateOverridePriceMinors: new Map(),
    };
  }

  if (unit.stay.purpose === 'PROPERTY_FOR_SALE') {
    return {
      available: false,
      reason: 'SALE_LISTING_NOT_BOOKABLE',
      nights,
      remainingUnits: 0,
      nightDateKeys,
      dateOverridePriceMinors: new Map(),
    };
  }

  if (nights < unit.stay.minNights || (unit.stay.maxNights && nights > unit.stay.maxNights)) {
    return {
      available: false,
      reason: 'NIGHTS_OUT_OF_RANGE',
      nights,
      remainingUnits: unit.quantity,
      nightDateKeys,
      dateOverridePriceMinors: new Map(),
    };
  }

  if (params.guestsCount > unit.maxGuests * unitsRequested) {
    return {
      available: false,
      reason: 'MAX_GUESTS_EXCEEDED',
      nights,
      remainingUnits: unit.quantity,
      nightDateKeys,
      dateOverridePriceMinors: new Map(),
    };
  }

  const locks = await db.stayUnitDateLock.findMany({
    where: {
      unitId: unit.id,
      date: { gte: checkIn, lt: checkOut },
    },
  });

  const dateOverridePriceMinors = new Map<string, bigint>();
  for (const lock of locks) {
    if (lock.isBlocked) {
      return {
        available: false,
        reason: 'DATES_BLOCKED',
        nights,
        remainingUnits: 0,
        nightDateKeys,
        dateOverridePriceMinors,
      };
    }
    if (lock.priceOverrideMinor !== null) {
      dateOverridePriceMinors.set(lock.date.toISOString().slice(0, 10), lock.priceOverrideMinor);
    }
  }

  const now = new Date();
  const overlapping = await db.stayBooking.aggregate({
    where: {
      unitId: unit.id,
      status: { in: ['PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED', 'CHECKED_IN'] },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      checkInDate: { lt: checkOut },
      checkOutDate: { gt: checkIn },
    },
    _sum: { unitsCount: true },
  });

  const bookedUnits = overlapping._sum.unitsCount ?? 0;
  const remainingUnits = Math.max(0, unit.quantity - bookedUnits);

  if (unitsRequested > remainingUnits) {
    return {
      available: false,
      reason: 'UNIT_ALREADY_BOOKED',
      nights,
      remainingUnits,
      nightDateKeys,
      dateOverridePriceMinors,
    };
  }

  return {
    available: true,
    nights,
    remainingUnits,
    nightDateKeys,
    dateOverridePriceMinors,
  };
}
