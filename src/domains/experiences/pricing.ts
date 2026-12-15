import { ExperiencePricingModel } from '@prisma/client';
import { allocatePercentageBps, clampNonNegativeMinor } from '@/core/money/money';

export interface ExperienceExtraOption {
  id: string;
  title: string;
  priceMinor: number | string;
  perGuest: boolean;
}

export interface ExperiencePricingInput {
  pricingModel: ExperiencePricingModel;
  currency: string;
  basePriceMinor: bigint;
  childPriceMinor?: bigint | null;
  infantPriceMinor?: bigint | null;
  privatePriceMinor?: bigint | null;
  slotPriceOverrideMinor?: bigint | null;
  datePriceOverrideMinor?: bigint | null;
  adultsCount: number;
  childrenCount: number;
  infantsCount: number;
  extrasCatalog?: ExperienceExtraOption[] | null;
  selectedExtraIds?: string[];
  platformFeeBps?: number;
  affiliateCommissionBps?: number;
}

export interface ExperiencePriceBreakdown {
  currency: string;
  totalGuests: number;
  baseSubtotalMinor: bigint;
  extrasSubtotalMinor: bigint;
  totalAmountMinor: bigint;
  platformFeeMinor: bigint;
  supplierNetMinor: bigint;
  affiliateCommissionMinor: bigint;
  selectedExtras: Array<{
    id: string;
    title: string;
    unitPriceMinor: string;
    quantity: number;
    lineTotalMinor: string;
  }>;
}

export function calculateExperiencePrice(
  input: ExperiencePricingInput,
): ExperiencePriceBreakdown {
  const adults = Math.max(0, Math.trunc(input.adultsCount));
  const children = Math.max(0, Math.trunc(input.childrenCount));
  const infants = Math.max(0, Math.trunc(input.infantsCount));
  const totalGuests = adults + children + infants;

  if (adults < 1 && totalGuests < 1) {
    throw new Error('At least one participant is required');
  }

  const effectiveBase =
    input.datePriceOverrideMinor ??
    input.slotPriceOverrideMinor ??
    input.basePriceMinor;

  let baseSubtotalMinor = BigInt(0);

  switch (input.pricingModel) {
    case 'PRIVATE_BOOKING': {
      baseSubtotalMinor = input.privatePriceMinor ?? effectiveBase;
      break;
    }
    case 'PER_GROUP': {
      baseSubtotalMinor = effectiveBase;
      break;
    }
    case 'TIERED':
    case 'PER_PERSON':
    default: {
      const adultTotal = effectiveBase * BigInt(adults);
      const childUnit = input.childPriceMinor ?? effectiveBase;
      const childTotal = childUnit * BigInt(children);
      const infantUnit = input.infantPriceMinor ?? BigInt(0);
      const infantTotal = infantUnit * BigInt(infants);
      baseSubtotalMinor = adultTotal + childTotal + infantTotal;
      break;
    }
  }

  const catalog = Array.isArray(input.extrasCatalog) ? input.extrasCatalog : [];
  const selectedIds = new Set(input.selectedExtraIds ?? []);
  const selectedExtras: ExperiencePriceBreakdown['selectedExtras'] = [];
  let extrasSubtotalMinor = BigInt(0);

  for (const extra of catalog) {
    if (!selectedIds.has(extra.id)) continue;
    const unitMinor = BigInt(extra.priceMinor);
    const qty = extra.perGuest ? Math.max(1, adults + children) : 1;
    const lineMinor = unitMinor * BigInt(qty);
    extrasSubtotalMinor += lineMinor;
    selectedExtras.push({
      id: extra.id,
      title: extra.title,
      unitPriceMinor: unitMinor.toString(),
      quantity: qty,
      lineTotalMinor: lineMinor.toString(),
    });
  }

  const totalAmountMinor = clampNonNegativeMinor(baseSubtotalMinor + extrasSubtotalMinor);
  const feeBps = input.platformFeeBps ?? 1500;
  const affBps = input.affiliateCommissionBps ?? 0;

  const platformFeeMinor = allocatePercentageBps(totalAmountMinor, feeBps);
  const affiliateCommissionMinor = allocatePercentageBps(totalAmountMinor, affBps);
  const supplierNetMinor = clampNonNegativeMinor(totalAmountMinor - platformFeeMinor);

  return {
    currency: input.currency,
    totalGuests,
    baseSubtotalMinor,
    extrasSubtotalMinor,
    totalAmountMinor,
    platformFeeMinor,
    supplierNetMinor,
    affiliateCommissionMinor,
    selectedExtras,
  };
}
