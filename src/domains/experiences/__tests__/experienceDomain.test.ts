import { describe, it, expect } from 'vitest';
import { calculateExperiencePrice } from '../pricing';

describe('M2 Experience Pricing Engine', () => {
  it('computes PER_PERSON pricing with adults, children, infants, and extras in BigInt minor units', () => {
    const res = calculateExperiencePrice({
      pricingModel: 'PER_PERSON',
      currency: 'USD',
      basePriceMinor: BigInt(5000), // $50.00
      childPriceMinor: BigInt(2500), // $25.00
      infantPriceMinor: BigInt(0),
      adultsCount: 2,
      childrenCount: 1,
      infantsCount: 1,
      extrasCatalog: [
        { id: 'lunch', title: 'Seafood Lunch', priceMinor: 1500, perGuest: true },
        { id: 'photo', title: 'Photo Pack', priceMinor: 3000, perGuest: false },
      ],
      selectedExtraIds: ['lunch', 'photo'],
      platformFeeBps: 1500,
    });

    // Base: 2*5000 + 1*2500 = 12500
    // Extras: 3*1500 (adults+children) + 3000 = 7500
    // Total: 20000 ($200.00)
    expect(res.baseSubtotalMinor).toBe(BigInt(12500));
    expect(res.extrasSubtotalMinor).toBe(BigInt(7500));
    expect(res.totalAmountMinor).toBe(BigInt(20000));
    expect(res.platformFeeMinor).toBe(BigInt(3000));
    expect(res.supplierNetMinor).toBe(BigInt(17000));
  });

  it('computes PRIVATE_BOOKING and PER_GROUP flat rates without multiplying by headcount', () => {
    const priv = calculateExperiencePrice({
      pricingModel: 'PRIVATE_BOOKING',
      currency: 'EUR',
      basePriceMinor: BigInt(10000),
      privatePriceMinor: BigInt(45000),
      adultsCount: 4,
      childrenCount: 2,
      infantsCount: 0,
    });
    expect(priv.totalAmountMinor).toBe(BigInt(45000));

    const grp = calculateExperiencePrice({
      pricingModel: 'PER_GROUP',
      currency: 'USD',
      basePriceMinor: BigInt(30000),
      adultsCount: 6,
      childrenCount: 0,
      infantsCount: 0,
    });
    expect(grp.totalAmountMinor).toBe(BigInt(30000));
  });
});
