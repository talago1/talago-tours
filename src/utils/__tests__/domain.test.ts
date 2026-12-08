import { describe, it, expect } from 'vitest';
import { verifyQrEnv } from '@/lib/env';
import { VALID_TRANSITIONS } from '@/types/booking';
import { accessTokenMatchesBooking } from '@/utils/bookingToken';
import { calculateTotalPrice, calculateTieredPrice } from '@/utils/priceCalculator';
import { calculateDiscount } from '@/utils/promo';
import {
  safeParseTranslations,
  safeParseTourAddons,
  safeParseRoutePoints,
  safeParseBookingQuestions,
  safeParsePickupOptions,
} from '@/utils/tourJsonSchemas';

describe('domain utilities baseline', () => {
  it('verifyQrEnv throws when QR_HMAC_SECRET is missing', () => {
    const prev = process.env.QR_HMAC_SECRET;
    delete process.env.QR_HMAC_SECRET;
    expect(() => verifyQrEnv()).toThrow(/QR_HMAC_SECRET/);
    if (prev !== undefined) process.env.QR_HMAC_SECRET = prev;
  });

  it('VALID_TRANSITIONS enforces terminal states', () => {
    expect(VALID_TRANSITIONS.COMPLETED).toEqual([]);
    expect(VALID_TRANSITIONS.CANCELLED).toEqual([]);
    expect(VALID_TRANSITIONS.PENDING).toContain('CONFIRMED');
  });

  it('accessTokenMatchesBooking fails closed on malformed tokens', async () => {
    expect(await accessTokenMatchesBooking('short', 'booking-1')).toBe(false);
    expect(await accessTokenMatchesBooking(null, 'booking-1')).toBe(false);
  });

  it('priceCalculator computes single-tier and tiered totals accurately', () => {
    expect(calculateTotalPrice({ perPersonPrice: 50, guestCount: 2, zoneTransferFee: 15 })).toBe(115);
    expect(
      calculateTieredPrice({
        adultPrice: 60,
        childPrice: 30,
        infantPrice: 0,
        adultsCount: 2,
        childrenCount: 1,
        infantsCount: 1,
        zoneTransferFee: 10,
      })
    ).toBe(160);
  });

  it('calculateDiscount clamps discount to subtotal', () => {
    expect(calculateDiscount({ type: 'percentage', value: 20 }, 100)).toBe(20);
    expect(calculateDiscount({ type: 'fixed', value: 150 }, 100)).toBe(100);
  });

  it('tourJsonSchemas safe parsers handle invalid inputs gracefully', () => {
    expect(safeParseTranslations(null)).toEqual({});
    expect(safeParseTourAddons('bad')).toEqual([]);
    expect(safeParseRoutePoints(null)).toEqual([]);
    expect(safeParseBookingQuestions(undefined)).toEqual([]);
    expect(safeParsePickupOptions({})).toEqual([]);
  });
});
