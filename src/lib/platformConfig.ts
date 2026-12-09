import { prisma } from '@/lib/prisma';

export interface PlatformFlags {
  portals: {
    traveler: boolean;
    supplier: boolean;
    affiliate: boolean;
  };
  verticals: {
    EXPERIENCE: boolean;
    STAY: boolean;
  };
  showDisplayCurrencyConversion: boolean;
}

export interface FinancialRulesConfig {
  baseCurrency: string;
  baseCurrencyLocked: boolean;
  exchangeRates: Record<string, number>; // multiplier from baseCurrency
  defaultPlatformCommissionBps: number; // e.g. 1500 = 15%
  defaultAffiliateCommissionBps: number; // e.g. 500 = 5%
  defaultDepositBps: number; // e.g. 2000 = 20%
  depositLinkedToCommission: boolean;
  requestTimeoutHours: number;
  globalPaymentMethods: {
    fullOnline: boolean;
    deposit: boolean;
    payOnArrival: boolean;
  };
}

export const DEFAULT_PLATFORM_FLAGS: PlatformFlags = {
  portals: { traveler: true, supplier: true, affiliate: true },
  verticals: { EXPERIENCE: true, STAY: true },
  showDisplayCurrencyConversion: true,
};

export const DEFAULT_FINANCIAL_RULES: FinancialRulesConfig = {
  baseCurrency: 'USD',
  baseCurrencyLocked: false,
  exchangeRates: { USD: 1 },
  defaultPlatformCommissionBps: 1500,
  defaultAffiliateCommissionBps: 500,
  defaultDepositBps: 1500,
  depositLinkedToCommission: true,
  requestTimeoutHours: 24,
  globalPaymentMethods: {
    fullOnline: true,
    deposit: true,
    payOnArrival: true,
  },
};

export async function getPlatformFlags(): Promise<PlatformFlags> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'platform_flags' } });
  if (!row?.value) return DEFAULT_PLATFORM_FLAGS;
  try {
    const parsed = JSON.parse(row.value) as Partial<PlatformFlags>;
    return {
      portals: { ...DEFAULT_PLATFORM_FLAGS.portals, ...(parsed.portals || {}) },
      verticals: { ...DEFAULT_PLATFORM_FLAGS.verticals, ...(parsed.verticals || {}) },
      showDisplayCurrencyConversion:
        parsed.showDisplayCurrencyConversion ?? DEFAULT_PLATFORM_FLAGS.showDisplayCurrencyConversion,
    };
  } catch {
    return DEFAULT_PLATFORM_FLAGS;
  }
}

export async function getFinancialRules(): Promise<FinancialRulesConfig> {
  const [rulesRow, bookingCount] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { key: 'financial_rules' } }),
    prisma.booking.count(),
  ]);
  let parsed: Partial<FinancialRulesConfig> = {};
  if (rulesRow?.value) {
    try {
      parsed = JSON.parse(rulesRow.value) as Partial<FinancialRulesConfig>;
    } catch {
      parsed = {};
    }
  }
  return {
    baseCurrency: parsed.baseCurrency || DEFAULT_FINANCIAL_RULES.baseCurrency,
    baseCurrencyLocked: bookingCount > 0 || Boolean(parsed.baseCurrencyLocked),
    exchangeRates: { USD: 1, ...(parsed.exchangeRates || {}) },
    defaultPlatformCommissionBps:
      parsed.defaultPlatformCommissionBps ?? DEFAULT_FINANCIAL_RULES.defaultPlatformCommissionBps,
    defaultAffiliateCommissionBps:
      parsed.defaultAffiliateCommissionBps ?? DEFAULT_FINANCIAL_RULES.defaultAffiliateCommissionBps,
    defaultDepositBps: parsed.defaultDepositBps ?? DEFAULT_FINANCIAL_RULES.defaultDepositBps,
    depositLinkedToCommission:
      parsed.depositLinkedToCommission ?? DEFAULT_FINANCIAL_RULES.depositLinkedToCommission,
    requestTimeoutHours: parsed.requestTimeoutHours ?? DEFAULT_FINANCIAL_RULES.requestTimeoutHours,
    globalPaymentMethods: {
      ...DEFAULT_FINANCIAL_RULES.globalPaymentMethods,
      ...(parsed.globalPaymentMethods || {}),
    },
  };
}

export interface CommissionDepositResolutionInput {
  global: Pick<
    FinancialRulesConfig,
    'defaultPlatformCommissionBps' | 'defaultAffiliateCommissionBps' | 'defaultDepositBps' | 'depositLinkedToCommission'
  >;
  supplier?: {
    commissionBps?: number | null;
    depositBps?: number | null;
    depositLinkedToCommission?: boolean | null;
  } | null;
  affiliate?: {
    commissionBps?: number | null;
  } | null;
  listing?: {
    commissionOverrideBps?: number | null;
    depositOverrideBps?: number | null;
    depositLinkedToCommission?: boolean | null;
  } | null;
}

/**
 * Resolves effective platform commission, affiliate commission, and deposit bps
 * using priority: listing override > supplier/affiliate override > global default.
 * When depositLinkedToCommission is true at the winning scope, depositBps = platformCommissionBps.
 */
export function resolveCommissionAndDepositRates(input: CommissionDepositResolutionInput): {
  platformCommissionBps: number;
  affiliateCommissionBps: number;
  depositBps: number;
  depositLinkedToCommission: boolean;
} {
  const platformCommissionBps =
    input.listing?.commissionOverrideBps ??
    input.supplier?.commissionBps ??
    input.global.defaultPlatformCommissionBps;

  const affiliateCommissionBps =
    input.affiliate?.commissionBps ?? input.global.defaultAffiliateCommissionBps;

  const depositLinkedToCommission =
    input.listing?.depositLinkedToCommission ??
    input.supplier?.depositLinkedToCommission ??
    input.global.depositLinkedToCommission;

  const depositBps = depositLinkedToCommission
    ? platformCommissionBps
    : (input.listing?.depositOverrideBps ??
      input.supplier?.depositBps ??
      input.global.defaultDepositBps);

  return {
    platformCommissionBps,
    affiliateCommissionBps,
    depositBps,
    depositLinkedToCommission,
  };
}

export function resolveAllowedPaymentMethods(
  listing: { allowFullOnline: boolean; allowDeposit: boolean; allowPayAtLocation: boolean },
  globalOverrides: { fullOnline: boolean; deposit: boolean; payOnArrival: boolean }
): { fullOnline: boolean; deposit: boolean; payOnArrival: boolean } {
  const fullOnline = listing.allowFullOnline && globalOverrides.fullOnline;
  const deposit = listing.allowDeposit && globalOverrides.deposit;
  const payOnArrival = listing.allowPayAtLocation && globalOverrides.payOnArrival;
  if (!fullOnline && !deposit && !payOnArrival) {
    return { fullOnline: globalOverrides.fullOnline, deposit: false, payOnArrival: false };
  }
  return { fullOnline, deposit, payOnArrival };
}

export function convertMinorFromBase(
  amountMinor: number,
  targetCurrency: string,
  exchangeRates: Record<string, number>
): { convertedMinor: number; rate: number } {
  const code = targetCurrency.toUpperCase();
  const rate = exchangeRates[code] && exchangeRates[code] > 0 ? exchangeRates[code] : 1;
  return {
    convertedMinor: Math.round(amountMinor * rate),
    rate,
  };
}

export interface AuthMethodsConfig {
  emailPassword: boolean;
  google: boolean;
  telegram: boolean;
  magicLink: boolean;
  whatsappOtp: boolean;
  emailVerificationRequired: boolean;
  phoneVerificationRequired: boolean;
}

export const DEFAULT_AUTH_METHODS: AuthMethodsConfig = {
  emailPassword: true,
  google: true,
  telegram: true,
  magicLink: true,
  whatsappOtp: true,
  emailVerificationRequired: false,
  phoneVerificationRequired: false,
};

export async function getAuthMethodsConfig(): Promise<AuthMethodsConfig> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'auth_methods' } });
  if (!row?.value) return DEFAULT_AUTH_METHODS;
  try {
    const parsed = JSON.parse(row.value) as Partial<AuthMethodsConfig>;
    return { ...DEFAULT_AUTH_METHODS, ...parsed };
  } catch {
    return DEFAULT_AUTH_METHODS;
  }
}
