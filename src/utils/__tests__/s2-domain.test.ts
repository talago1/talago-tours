import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import {
  calculateExperiencePriceMinor,
  calculateStayPriceMinor,
  calculateSettlementMinor,
  isPaymentMethodAllowed,
} from '@/utils/priceCalculator';
import {
  getPlatformFlags,
  getFinancialRules,
  resolveCommissionAndDepositRates,
  resolveAllowedPaymentMethods,
  convertMinorFromBase,
  DEFAULT_FINANCIAL_RULES,
} from '@/lib/platformConfig';
import { writeAuditLog } from '@/lib/auditLog';
import { expireTimedOutBookingRequests } from '@/lib/bookingExpiry';
import { resolveListingTranslation } from '@/lib/translations';
import { getPaymentGatewayProvider } from '@/lib/payments/paymob';
import { validateListingVerticalSpec } from '@/utils/tourJsonSchemas';
import { enforceCapacity, enforceStayCapacity, CapacityExceededError, type TxClient } from '@/utils/capacityEngine';

describe('S2 domain logic: pricing, settlement, capacity, payment methods, translations', () => {
  it('computes experience pricing in minor units across modes', () => {
    expect(
      calculateExperiencePriceMinor({
        mode: 'PER_PERSON',
        adultPriceMinor: 5000,
        childPriceMinor: 2500,
        adultsCount: 2,
        childrenCount: 1,
        addonsMinor: 1000,
        pickupFeeMinor: 500,
        promoDiscountMinor: 1500,
      })
    ).toEqual({ subtotalMinor: 14000, discountMinor: 1500, totalMinor: 12500 });

    expect(
      calculateExperiencePriceMinor({
        mode: 'TRANSFER_VEHICLE',
        adultPriceMinor: 4000,
        adultsCount: 3,
        unitsCount: 1,
        roundTrip: true,
      })
    ).toEqual({ subtotalMinor: 8000, discountMinor: 0, totalMinor: 8000 });
  });

  it('computes stay pricing in minor units (nights * nightly + cleaning)', () => {
    expect(
      calculateStayPriceMinor({
        nightlyPriceMinor: 12000,
        nights: 3,
        cleaningFeeMinor: 4000,
        promoDiscountMinor: 2000,
      })
    ).toEqual({ subtotalMinor: 40000, discountMinor: 2000, totalMinor: 38000 });
  });

  it('computes settlement in linked deposit mode (deposit == commission -> SETTLED)', () => {
    const rates = resolveCommissionAndDepositRates({
      global: { ...DEFAULT_FINANCIAL_RULES, defaultPlatformCommissionBps: 1500, depositLinkedToCommission: true },
    });
    expect(rates.depositBps).toBe(1500);

    const settlement = calculateSettlementMinor({
      totalMinor: 10000,
      paymentScheme: 'DEPOSIT_ONLINE',
      platformCommissionBps: rates.platformCommissionBps,
      affiliateCommissionBps: rates.affiliateCommissionBps,
      depositBps: rates.depositBps,
      depositLinkedToCommission: rates.depositLinkedToCommission,
    });
    expect(settlement).toMatchObject({
      paidOnlineMinor: 1500,
      dueOnArrivalMinor: 8500,
      platformFeeMinor: 1500,
      affiliateCommissionMinor: 500,
      supplierNetMinor: 8500,
      whoOwesWhom: 'SETTLED',
      settlementDeltaMinor: 0,
    });
  });

  it('computes settlement in independent deposit mode (who owes whom)', () => {
    // Independent deposit (10%) < commission (15%) -> supplier owes platform 5%
    const smallerDeposit = calculateSettlementMinor({
      totalMinor: 10000,
      paymentScheme: 'DEPOSIT_ONLINE',
      platformCommissionBps: 1500,
      affiliateCommissionBps: 500,
      depositBps: 1000,
      depositLinkedToCommission: false,
    });
    expect(smallerDeposit.whoOwesWhom).toBe('SUPPLIER_OWES_PLATFORM');
    expect(smallerDeposit.settlementDeltaMinor).toBe(500);

    // Full online -> platform owes supplier 85%
    const fullOnline = calculateSettlementMinor({
      totalMinor: 10000,
      paymentScheme: 'FULL_ONLINE',
      platformCommissionBps: 1500,
      affiliateCommissionBps: 500,
      depositBps: 2000,
      depositLinkedToCommission: false,
    });
    expect(fullOnline.whoOwesWhom).toBe('PLATFORM_OWES_SUPPLIER');
    expect(fullOnline.settlementDeltaMinor).toBe(8500);
  });

  it('enforces payment-method rules with admin global overrides', () => {
    const allowed = resolveAllowedPaymentMethods(
      { allowFullOnline: true, allowDeposit: true, allowPayAtLocation: true },
      { fullOnline: true, deposit: false, payOnArrival: true }
    );
    expect(allowed).toEqual({ fullOnline: true, deposit: false, payOnArrival: true });
    expect(isPaymentMethodAllowed('DEPOSIT_ONLINE', allowed)).toBe(false);
    expect(isPaymentMethodAllowed('FULL_ONLINE', allowed)).toBe(true);
  });

  it('prevents overbooking when last spot is sold (experience + stay)', async () => {
    let booked = 9;
    const mockTx = {
      tourAvailability: { findUnique: async () => null, findFirst: async () => null },
      tourScheduleRule: { findFirst: async () => null, findMany: async () => [] },
      tour: { findUnique: async () => ({ maxCapacity: 10 }) },
      booking: {
        aggregate: async () => ({ _sum: { guestCount: booked } }),
        count: async () => 1,
      },
      stayUnit: {
        findUnique: async () => ({ id: 'u1', tourId: 't1', quantity: 1, minNights: 1, maxNights: 30, isActive: true }),
      },
    } as unknown as TxClient;

    // Last spot succeeds
    const ok = await enforceCapacity({ tourId: 't1', date: new Date('2026-12-20'), requestedGuests: 1 }, mockTx);
    expect(ok.available).toBe(true);
    booked = 10;

    // Second concurrent attempt fails
    await expect(
      enforceCapacity({ tourId: 't1', date: new Date('2026-12-20'), requestedGuests: 1 }, mockTx)
    ).rejects.toThrow(CapacityExceededError);

    // Stay unit with 1 unit already booked rejects overlapping night
    await expect(
      enforceStayCapacity(
        {
          tourId: 't1',
          stayUnitId: 'u1',
          startDate: new Date('2026-12-20'),
          endDate: new Date('2026-12-22'),
        },
        mockTx
      )
    ).rejects.toThrow(CapacityExceededError);
  });

  it('resolves translations via requested -> en -> sourceLanguage fallback', () => {
    const entries = [
      { locale: 'ar', title: 'رحلة بحرية', description: 'وصف', status: 'DRAFT' as const },
      { locale: 'en', title: 'Sea Trip', description: 'English desc', status: 'APPROVED' as const },
      { locale: 'de', title: 'Seereise', description: 'German desc', status: 'APPROVED' as const },
    ];
    expect(resolveListingTranslation(entries, 'ar', 'en', true)?.locale).toBe('en');
    expect(resolveListingTranslation(entries, 'de', 'en', true)?.locale).toBe('de');
    expect(resolveListingTranslation(entries, 'pl', 'en', true)?.locale).toBe('en');
  });

  it('verifies Paymob HMAC webhook signature and validates vertical specs', () => {
    process.env.PAYMOB_HMAC_SECRET = 'test_hmac_secret';
    const provider = getPaymentGatewayProvider('PAYMOB');
    const obj = {
      amount_cents: 10000,
      created_at: '2026-12-09T00:00:00',
      currency: 'USD',
      error_occured: false,
      has_parent_transaction: false,
      id: 99,
      integration_id: 1,
      is_3d_secure: false,
      is_auth: false,
      is_capture: true,
      is_refunded: false,
      is_standalone_payment: true,
      is_voided: false,
      order: { id: 555 },
      owner: 1,
      pending: false,
      source_data: { pan: '1234', sub_type: 'MasterCard', type: 'card' },
      success: true,
    };
    const concat = [
      obj.amount_cents, obj.created_at, obj.currency, obj.error_occured,
      obj.has_parent_transaction, obj.id, obj.integration_id, obj.is_3d_secure,
      obj.is_auth, obj.is_capture, obj.is_refunded, obj.is_standalone_payment,
      obj.is_voided, obj.order.id, obj.owner, obj.pending,
      obj.source_data.pan, obj.source_data.sub_type, obj.source_data.type, obj.success,
    ].map(String).join('');
    const sig = crypto.createHmac('sha512', 'test_hmac_secret').update(concat).digest('hex');

    const verified = provider.verifyWebhook({ rawBody: '', signature: sig, payload: { obj } });
    expect(verified.valid).toBe(true);
    expect(verified.status).toBe('CAPTURED');
    expect(verified.providerRef).toBe('555');

    expect(validateListingVerticalSpec('STAY', { stayType: 'VILLA', minNights: 2 }).success).toBe(true);
    expect(
      validateListingVerticalSpec('EXPERIENCE', {
        experienceType: 'TRANSFER',
        origin: 'Airport',
        destination: 'Resort',
        vehicleClass: 'SUV',
        maxPassengers: 4,
      }).success
    ).toBe(true);
    expect(convertMinorFromBase(10000, 'EUR', { EUR: 0.92 })).toEqual({ convertedMinor: 9200, rate: 0.92 });
    expect(typeof getPlatformFlags).toBe('function');
    expect(typeof getFinancialRules).toBe('function');
    expect(typeof writeAuditLog).toBe('function');
    expect(typeof expireTimedOutBookingRequests).toBe('function');
  });
});
