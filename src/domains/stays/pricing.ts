import { StayPurpose } from '@prisma/client';
import { allocatePercentageBps, clampNonNegativeMinor } from '@/core/money/money';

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
  platformFeeBps?: number;
  affiliateCommissionBps?: number;
}

export interface StayPriceBreakdown {
  currency: string;
  nights: number;
  unitsCount: number;
  subtotalMinor: bigint;
  totalAmountMinor: bigint;
  platformFeeMinor: bigint;
  supplierNetMinor: bigint;
  affiliateCommissionMinor: bigint;
}

export function calculateStayPrice(input: StayPricingInput): StayPriceBreakdown {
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

  const subtotalMinor = clampNonNegativeMinor(perUnitSubtotal * BigInt(units));
  const totalAmountMinor = subtotalMinor;
  const platformFeeMinor = allocatePercentageBps(totalAmountMinor, input.platformFeeBps ?? 1500);
  const affiliateCommissionMinor = allocatePercentageBps(
    totalAmountMinor,
    input.affiliateCommissionBps ?? 0,
  );
  const supplierNetMinor = clampNonNegativeMinor(totalAmountMinor - platformFeeMinor);

  return {
    currency: input.currency,
    nights,
    unitsCount: units,
    subtotalMinor,
    totalAmountMinor,
    platformFeeMinor,
    supplierNetMinor,
    affiliateCommissionMinor,
  };
}
