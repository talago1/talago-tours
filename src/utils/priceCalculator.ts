import { PaymentScheme } from '@/types/checkout';

export interface PriceCalcParams {
  perPersonPrice: number;
  guestCount: number;
  zoneTransferFee: number;
}

/** Legacy single-tier calculation (still used by API fallback) */
export function calculateTotalPrice(params: PriceCalcParams): number {
  const total = (params.perPersonPrice * params.guestCount) + params.zoneTransferFee;
  return Math.round(total * 100) / 100;
}

export interface TieredPriceCalcParams {
  adultPrice: number;
  childPrice?: number | null;
  infantPrice?: number | null;
  adultsCount: number;
  childrenCount: number;
  infantsCount: number;
  zoneTransferFee: number;
}

/** Per-tier calculation: adults × adultPrice + children × childPrice + infants × infantPrice + zone fee */
export function calculateTieredPrice(params: TieredPriceCalcParams): number {
  const adultTotal = params.adultPrice * params.adultsCount;
  const effectiveChildPrice = params.childPrice != null ? params.childPrice : params.adultPrice;
  const childTotal = effectiveChildPrice * params.childrenCount;
  const infantTotal = (params.infantPrice ?? 0) * params.infantsCount;
  const total = adultTotal + childTotal + infantTotal + params.zoneTransferFee;
  return Math.round(total * 100) / 100;
}

// ---------------------------------------------------------------------------
// Single-source-of-truth pricing for the checkout flow
// Used by both the client-side PriceSummarySidebar and the server-side
// checkout/initialize route — any pricing logic changes go here only.
// ---------------------------------------------------------------------------

export interface PromoInput {
  type: 'percentage' | 'fixed';
  value: number;
  minBookingValue: number;
}

export interface PriceBreakdownInput {
  adultsCount: number;
  childrenCount: number;
  infantsCount: number;
  adultPrice: number;
  childPrice: number;
  infantPrice: number;
  zoneTransferFee: number;
  /** Only used when depositType is 'PERCENTAGE' (default) */
  depositPercentage: number;
  /** 'PERCENTAGE' (default) or 'FIXED' */
  depositType?: 'PERCENTAGE' | 'FIXED';
  /** Fixed deposit amount in USD — used when depositType is 'FIXED' */
  depositAmount?: number | null;
  /** Optional sum of selected tour add-ons */
  addonsTotal?: number;
  /** Multi-vertical pricing mode */
  vertical?: 'EXPERIENCE' | 'STAY' | 'TRANSFER' | 'SERVICE';
  nightsCount?: number;
  cleaningFee?: number;
  roundTrip?: boolean;
  roundTripPrice?: number;
  serviceUnits?: number;
  scheme: PaymentScheme;
  promo: PromoInput | null;
}

export interface PriceBreakdown {
  baseSubtotal: number;
  discountAmount: number;
  discountedSubtotal: number;
  addonsTotal: number;
  grandTotal: number;
  amountPaidOnline: number;
  amountDueOnArrival: number;
}

export function computePriceBreakdown(input: PriceBreakdownInput): PriceBreakdown {
  const {
    adultsCount, childrenCount, infantsCount,
    adultPrice, childPrice, infantPrice,
    zoneTransferFee, depositPercentage, scheme, promo,
    vertical = 'EXPERIENCE',
    nightsCount = 1,
    cleaningFee = 0,
    roundTrip = false,
    roundTripPrice,
    serviceUnits = 1,
  } = input;

  // Base subtotal (vertical-aware)
  let baseSubtotal: number;
  if (vertical === 'STAY') {
    const nights = Math.max(1, nightsCount || 1);
    baseSubtotal = (adultPrice * nights) + Math.max(0, cleaningFee || 0);
  } else if (vertical === 'TRANSFER') {
    baseSubtotal = roundTrip
      ? (roundTripPrice && roundTripPrice > 0 ? roundTripPrice : adultPrice * 2)
      : adultPrice;
  } else if (vertical === 'SERVICE') {
    baseSubtotal = adultPrice * Math.max(1, serviceUnits || 1);
  } else {
    const adultTotal = adultPrice * adultsCount;
    const childTotal = childPrice * childrenCount;
    const infantTotal = infantPrice * infantsCount;
    baseSubtotal = adultTotal + childTotal + infantTotal;
  }

  // Promo discount
  let discountAmount = 0;
  if (promo && baseSubtotal >= promo.minBookingValue) {
    discountAmount = promo.type === 'percentage'
      ? baseSubtotal * (promo.value / 100)
      : promo.value;
    discountAmount = Math.min(discountAmount, baseSubtotal);
  }

  const discountedSubtotal = baseSubtotal - discountAmount;
  const effectiveAddonsTotal = Math.max(0, input.addonsTotal ?? 0);
  const grandTotal = Math.round((discountedSubtotal + zoneTransferFee + effectiveAddonsTotal) * 100) / 100;

  // Payment split
  let amountPaidOnline: number;
  let amountDueOnArrival: number;

  switch (scheme) {
    case PaymentScheme.PAY_ON_ARRIVAL:
      amountPaidOnline = 0;
      amountDueOnArrival = grandTotal;
      break;
    case PaymentScheme.DEPOSIT_ONLINE: {
      let depositDue: number;
      if (input.depositType === 'FIXED' && input.depositAmount != null && input.depositAmount > 0) {
        // Fixed-amount deposit: use depositAmount directly (capped at grandTotal)
        depositDue = Math.min(input.depositAmount, grandTotal);
      } else {
        // Percentage deposit (default): apply to discountedSubtotal + zoneTransferFee + addonsTotal
        depositDue = ((discountedSubtotal + effectiveAddonsTotal) * (input.depositPercentage / 100)) + zoneTransferFee;
      }
      amountPaidOnline = Math.round(depositDue * 100) / 100;
      amountDueOnArrival = Math.round((grandTotal - amountPaidOnline) * 100) / 100;
      break;
    }
    case PaymentScheme.FULL_ONLINE:
    default:
      amountPaidOnline = grandTotal;
      amountDueOnArrival = 0;
      break;
  }

  return {
    baseSubtotal,
    discountAmount,
    discountedSubtotal,
    addonsTotal: effectiveAddonsTotal,
    grandTotal,
    amountPaidOnline,
    amountDueOnArrival,
  };
}

// ---------------------------------------------------------------------------
// S2 Integer Minor-Unit Pricing, Payment-Method & Settlement Engine
// ---------------------------------------------------------------------------

export interface ExperienceMinorPricingInput {
  mode: 'PER_PERSON' | 'PER_GROUP' | 'TRANSFER_VEHICLE' | 'SERVICE_UNIT';
  adultPriceMinor: number;
  childPriceMinor?: number;
  infantPriceMinor?: number;
  adultsCount: number;
  childrenCount?: number;
  infantsCount?: number;
  groupOrUnitPriceMinor?: number;
  unitsCount?: number;
  roundTrip?: boolean;
  addonsMinor?: number;
  pickupFeeMinor?: number;
  promoDiscountMinor?: number;
  loyaltyDiscountMinor?: number;
}

export interface StayMinorPricingInput {
  nightlyPriceMinor: number;
  nights: number;
  cleaningFeeMinor?: number;
  addonsMinor?: number;
  promoDiscountMinor?: number;
  loyaltyDiscountMinor?: number;
}

export interface SettlementInput {
  totalMinor: number;
  paymentScheme: 'FULL_ONLINE' | 'DEPOSIT_ONLINE' | 'PAY_ON_ARRIVAL';
  platformCommissionBps: number;
  affiliateCommissionBps: number;
  depositBps: number;
  depositLinkedToCommission: boolean;
}

export interface SettlementBreakdown {
  totalMinor: number;
  paidOnlineMinor: number;
  dueOnArrivalMinor: number;
  platformFeeMinor: number;
  affiliateCommissionMinor: number;
  supplierNetMinor: number;
  whoOwesWhom: 'PLATFORM_OWES_SUPPLIER' | 'SUPPLIER_OWES_PLATFORM' | 'SETTLED';
  settlementDeltaMinor: number;
  effectiveDepositBps: number;
}

export function calculateExperiencePriceMinor(input: ExperienceMinorPricingInput): {
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
} {
  let baseMinor = 0;
  if (input.mode === 'PER_PERSON') {
    const adults = Math.max(0, Math.round(input.adultsCount));
    const children = Math.max(0, Math.round(input.childrenCount ?? 0));
    const infants = Math.max(0, Math.round(input.infantsCount ?? 0));
    const childPrice = input.childPriceMinor ?? input.adultPriceMinor;
    const infantPrice = input.infantPriceMinor ?? 0;
    baseMinor = adults * input.adultPriceMinor + children * childPrice + infants * infantPrice;
  } else if (input.mode === 'TRANSFER_VEHICLE') {
    const unit = input.groupOrUnitPriceMinor ?? input.adultPriceMinor;
    const legs = input.roundTrip ? 2 : 1;
    baseMinor = unit * Math.max(1, Math.round(input.unitsCount ?? 1)) * legs;
  } else {
    const unit = input.groupOrUnitPriceMinor ?? input.adultPriceMinor;
    baseMinor = unit * Math.max(1, Math.round(input.unitsCount ?? 1));
  }

  const subtotalMinor =
    baseMinor + Math.max(0, input.addonsMinor ?? 0) + Math.max(0, input.pickupFeeMinor ?? 0);
  const rawDiscount =
    Math.max(0, input.promoDiscountMinor ?? 0) + Math.max(0, input.loyaltyDiscountMinor ?? 0);
  const discountMinor = Math.min(subtotalMinor, rawDiscount);
  return {
    subtotalMinor,
    discountMinor,
    totalMinor: Math.max(0, subtotalMinor - discountMinor),
  };
}

export function calculateStayPriceMinor(input: StayMinorPricingInput): {
  subtotalMinor: number;
  discountMinor: number;
  totalMinor: number;
} {
  const nights = Math.max(1, Math.round(input.nights));
  const stayBase = nights * Math.max(0, input.nightlyPriceMinor);
  const subtotalMinor =
    stayBase + Math.max(0, input.cleaningFeeMinor ?? 0) + Math.max(0, input.addonsMinor ?? 0);
  const rawDiscount =
    Math.max(0, input.promoDiscountMinor ?? 0) + Math.max(0, input.loyaltyDiscountMinor ?? 0);
  const discountMinor = Math.min(subtotalMinor, rawDiscount);
  return {
    subtotalMinor,
    discountMinor,
    totalMinor: Math.max(0, subtotalMinor - discountMinor),
  };
}

export function calculateSettlementMinor(input: SettlementInput): SettlementBreakdown {
  const totalMinor = Math.max(0, Math.round(input.totalMinor));
  const platformFeeMinor = Math.round((totalMinor * input.platformCommissionBps) / 10000);
  const affiliateCommissionMinor = Math.round((totalMinor * input.affiliateCommissionBps) / 10000);
  const supplierNetMinor = Math.max(0, totalMinor - platformFeeMinor);

  const effectiveDepositBps = input.depositLinkedToCommission
    ? input.platformCommissionBps
    : input.depositBps;

  let paidOnlineMinor = 0;
  if (input.paymentScheme === 'FULL_ONLINE') {
    paidOnlineMinor = totalMinor;
  } else if (input.paymentScheme === 'DEPOSIT_ONLINE') {
    paidOnlineMinor = Math.min(totalMinor, Math.round((totalMinor * effectiveDepositBps) / 10000));
  } else {
    paidOnlineMinor = 0;
  }

  const dueOnArrivalMinor = Math.max(0, totalMinor - paidOnlineMinor);

  let whoOwesWhom: SettlementBreakdown['whoOwesWhom'] = 'SETTLED';
  let settlementDeltaMinor = 0;
  if (paidOnlineMinor > platformFeeMinor) {
    whoOwesWhom = 'PLATFORM_OWES_SUPPLIER';
    settlementDeltaMinor = paidOnlineMinor - platformFeeMinor;
  } else if (paidOnlineMinor < platformFeeMinor) {
    whoOwesWhom = 'SUPPLIER_OWES_PLATFORM';
    settlementDeltaMinor = platformFeeMinor - paidOnlineMinor;
  }

  return {
    totalMinor,
    paidOnlineMinor,
    dueOnArrivalMinor,
    platformFeeMinor,
    affiliateCommissionMinor,
    supplierNetMinor,
    whoOwesWhom,
    settlementDeltaMinor,
    effectiveDepositBps,
  };
}

export function isPaymentMethodAllowed(
  scheme: 'FULL_ONLINE' | 'DEPOSIT_ONLINE' | 'PAY_ON_ARRIVAL',
  allowed: { fullOnline: boolean; deposit: boolean; payOnArrival: boolean }
): boolean {
  if (scheme === 'FULL_ONLINE') return allowed.fullOnline;
  if (scheme === 'DEPOSIT_ONLINE') return allowed.deposit;
  return allowed.payOnArrival;
}
