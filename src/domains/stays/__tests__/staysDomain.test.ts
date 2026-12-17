import { describe, it, expect } from 'vitest';
import { calculateStayPrice, splitStayPaymentAmounts } from '../pricing';
import { parseMoneyToMinor, formatMinorMoney } from '@/core/money/money';

describe('Stays Domain Pricing & Separation', () => {
  it('computes BigInt minor units for short-term stays accurately', () => {
    const result = calculateStayPrice({
      purpose: 'SHORT_TERM_STAY',
      currency: 'USD',
      nights: 3,
      unitsCount: 2,
      unitNightlyPriceMinor: parseMoneyToMinor('125.50', 'USD'),
      stayNightlyPriceMinor: parseMoneyToMinor('100', 'USD'),
      unitMonthlyPriceMinor: null,
      stayMonthlyPriceMinor: null,
    });

    expect(result.totalAmountMinor).toBe(BigInt(75300));
    expect(formatMinorMoney(result.totalAmountMinor, 'USD')).toBe('$753.00');
  });

  it('computes monthly pricing for long-term rentals', () => {
    const result = calculateStayPrice({
      purpose: 'LONG_TERM_RENTAL',
      currency: 'EUR',
      nights: 45,
      unitsCount: 1,
      unitNightlyPriceMinor: null,
      stayNightlyPriceMinor: null,
      unitMonthlyPriceMinor: null,
      stayMonthlyPriceMinor: parseMoneyToMinor('1500', 'EUR'),
    });

    // 45 nights rounds up to 2 months -> 3000 EUR = 300000 cents
    expect(result.totalAmountMinor).toBe(BigInt(300000));
  });

  it('rejects accommodation booking pricing for PROPERTY_FOR_SALE', () => {
    expect(() =>
      calculateStayPrice({
        purpose: 'PROPERTY_FOR_SALE',
        currency: 'USD',
        nights: 1,
        unitsCount: 1,
        unitNightlyPriceMinor: null,
        stayNightlyPriceMinor: BigInt(10000),
        unitMonthlyPriceMinor: null,
        stayMonthlyPriceMinor: null,
      })
    ).toThrow('Property for sale listings cannot use accommodation booking pricing');
  });

  it('splits minor-unit payment amounts cleanly for deposit, full online, and pay on arrival', () => {
    const total = BigInt(40000); // $400.00
    expect(splitStayPaymentAmounts(total, 'FULL_ONLINE')).toEqual({
      paidOnlineMinor: BigInt(40000),
      dueOnArrivalMinor: BigInt(0),
    });
    expect(splitStayPaymentAmounts(total, 'DEPOSIT_ONLINE', 25)).toEqual({
      paidOnlineMinor: BigInt(10000),
      dueOnArrivalMinor: BigInt(30000),
    });
    expect(splitStayPaymentAmounts(total, 'PAY_ON_ARRIVAL')).toEqual({
      paidOnlineMinor: BigInt(0),
      dueOnArrivalMinor: BigInt(40000),
    });
  });
});
