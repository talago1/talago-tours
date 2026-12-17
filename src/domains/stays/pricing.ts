import { StayPurpose } from '@prisma/client';
import { clampNonNegativeMinor } from '@/core/money/money';

export interface StayPricingInput {
  purpose: StayPurpose;
  currency: string;
  nights: number;
  unitsCount: number;
  unitNightlyPriceMinor: bigint | null;
  stayNightlyPriceMinor: bigint | null;
  unitMonthlyPriceMinor: bigint | null;
  stayMonthlyPriceMinor: bigint | null;
  dateOverridePriceMinors?: Map<string, bigint>;
  nightDateKeys?: string[];
}

export function calculateStayPrice(input: StayPricingInput) {
  if (input.purpose === 'PROPERTY_FOR_SALE') {
    throw new Error('Property for sale listings cannot use accommodation booking pricing');
  }

  const nights = Math.max(1, Math.trunc(input.nights));
  const units = Math.max(1, Math.trunc(input.unitsCount));
  let perUnitSubtotal = BigInt(0);

  if (input.purpose === 'LONG_TERM_RENTAL') {
    const monthly = input.unitMonthlyPriceMinor ?? input.stayMonthlyPriceMinor;
    if (monthly !== null && monthly !== undefined) {
      const months = Math.max(1, Math.ceil(nights / 30));
      perUnitSubtotal = monthly * BigInt(months);
    } else {
      const nightly = input.unitNightlyPriceMinor ?? input.stayNightlyPriceMinor;
      if (nightly === null || nightly === undefined) {
        throw new Error('Rental price is not configured');
      }
      perUnitSubtotal = nightly * BigInt(nights);
    }
  } else {
    const baseNightly = input.unitNightlyPriceMinor ?? input.stayNightlyPriceMinor;
    if (baseNightly === null || baseNightly === undefined) {
      throw new Error('Nightly price is not configured');
    }

    if (input.nightDateKeys && input.nightDateKeys.length === nights && input.dateOverridePriceMinors) {
      for (const key of input.nightDateKeys) {
        perUnitSubtotal += input.dateOverridePriceMinors.get(key) ?? baseNightly;
      }
    } else {
      perUnitSubtotal = baseNightly * BigInt(nights);
    }
  }

  const totalAmountMinor = clampNonNegativeMinor(perUnitSubtotal * BigInt(units));
  return {
    currency: input.currency,
    nights,
    unitsCount: units,
    totalAmountMinor,
  };
}

export function splitStayPaymentAmounts(
  totalAmountMinor: bigint,
  paymentMethod: 'PAY_ON_ARRIVAL' | 'FULL_ONLINE' | 'DEPOSIT_ONLINE',
  depositPct = 25,
) {
  if (paymentMethod === 'FULL_ONLINE') {
    return { paidOnlineMinor: totalAmountMinor, dueOnArrivalMinor: BigInt(0) };
  }
  if (paymentMethod === 'DEPOSIT_ONLINE') {
    const pct = BigInt(Math.min(Math.max(Math.trunc(depositPct), 1), 99));
    const paidOnlineMinor = (totalAmountMinor * pct) / BigInt(100);
    return { paidOnlineMinor, dueOnArrivalMinor: clampNonNegativeMinor(totalAmountMinor - paidOnlineMinor) };
  }
  return { paidOnlineMinor: BigInt(0), dueOnArrivalMinor: totalAmountMinor };
}
