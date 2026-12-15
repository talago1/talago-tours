import { describe, it, expect } from 'vitest';
import { calculateStayPrice } from '../pricing';

describe('M3 Stays Pricing & Sale Separation', () => {
  it('computes SHORT_TERM_STAY nightly pricing with date overrides in BigInt minor units', () => {
    const overrides = new Map<string, bigint>([['2026-12-25', BigInt(15000)]]);
    const res = calculateStayPrice({
      purpose: 'SHORT_TERM_STAY',
      currency: 'USD',
      nights: 3,
      unitsCount: 1,
      unitNightlyPriceMinor: BigInt(10000), // $100/night
      stayNightlyPriceMinor: BigInt(9000),
      unitMonthlyPriceMinor: null,
      stayMonthlyPriceMinor: null,
      nightDateKeys: ['2026-12-24', '2026-12-25', '2026-12-26'],
      dateOverridePriceMinors: overrides,
      platformFeeBps: 1500,
    });

    // 10000 + 15000 + 10000 = 35000 ($350.00)
    expect(res.totalAmountMinor).toBe(BigInt(35000));
    expect(res.platformFeeMinor).toBe(BigInt(5250));
    expect(res.supplierNetMinor).toBe(BigInt(29750));
  });

  it('computes LONG_TERM_RENTAL monthly pricing', () => {
    const res = calculateStayPrice({
      purpose: 'LONG_TERM_RENTAL',
      currency: 'EUR',
      nights: 45, // 2 months rounded up
      unitsCount: 1,
      unitNightlyPriceMinor: null,
      stayNightlyPriceMinor: null,
      unitMonthlyPriceMinor: BigInt(120000), // €1,200/month
      stayMonthlyPriceMinor: null,
    });
    expect(res.totalAmountMinor).toBe(BigInt(240000));
  });

  it('rejects PROPERTY_FOR_SALE from accommodation booking pricing', () => {
    expect(() =>
      calculateStayPrice({
        purpose: 'PROPERTY_FOR_SALE',
        currency: 'USD',
        nights: 2,
        unitsCount: 1,
        unitNightlyPriceMinor: BigInt(10000),
        stayNightlyPriceMinor: null,
        unitMonthlyPriceMinor: null,
        stayMonthlyPriceMinor: null,
      }),
    ).toThrow(/Property for sale/i);
  });
});
