/**
 * Integer Minor-Unit Financial Arithmetic (BigInt-backed).
 * Never use floating-point arithmetic for monetary calculations.
 */

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'HUF']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND']);

export function getCurrencyDecimals(currency: string): number {
  const code = currency.trim().toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
}

/**
 * Parses a decimal string or integer/numeric input into BigInt minor units
 * using exact string digit manipulation (zero float rounding).
 */
export function parseMoneyToMinor(amount: string | number | bigint, currency = 'USD'): bigint {
  if (typeof amount === 'bigint') return amount;

  const decimals = getCurrencyDecimals(currency);
  const raw = typeof amount === 'number' ? amount.toFixed(decimals) : String(amount).trim();

  if (!/^-?\d+(\.\d+)?$/.test(raw)) {
    throw new Error(`Invalid monetary amount: "${amount}"`);
  }

  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [wholePart, fracPart = ''] = unsigned.split('.');

  const paddedFrac = (fracPart + '0'.repeat(decimals)).slice(0, decimals);
  const combined = BigInt(wholePart + paddedFrac);
  return negative ? -combined : combined;
}

/**
 * Formats BigInt minor units as an exact decimal string (e.g. 12500 USD -> "125.00").
 */
export function formatMinorToDecimalString(minor: bigint | number, currency = 'USD'): string {
  const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(minor));
  const decimals = getCurrencyDecimals(currency);
  const negative = val < BigInt(0);
  const abs = negative ? -val : val;

  if (decimals === 0) {
    return `${negative ? '-' : ''}${abs.toString()}`;
  }

  const str = abs.toString().padStart(decimals + 1, '0');
  const whole = str.slice(0, -decimals);
  const frac = str.slice(-decimals);
  return `${negative ? '-' : ''}${whole}.${frac}`;
}

export function formatMinorMoney(
  minor: bigint | number,
  currency = 'USD',
  locale = 'en-US',
): string {
  const code = currency.trim().toUpperCase();
  const decimalStr = formatMinorToDecimalString(minor, code);
  const num = Number(decimalStr);
  if (!Number.isFinite(num)) {
    return `${decimalStr} ${code}`;
  }
  const decimals = getCurrencyDecimals(code);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

/**
 * Calculates an exact percentage in basis points (100 bps = 1%, 10000 bps = 100%)
 * using half-up integer rounding.
 */
export function allocatePercentageBps(amountMinor: bigint, bps: number): bigint {
  if (!Number.isInteger(bps) || bps < 0 || bps > 10000) {
    throw new Error(`Invalid basis points: ${bps}`);
  }
  const bigBps = BigInt(bps);
  const numerator = amountMinor * bigBps + BigInt(5000);
  return numerator / BigInt(10000);
}

export function sumMinor(values: readonly bigint[]): bigint {
  return values.reduce((acc, v) => acc + v, BigInt(0));
}

export function clampNonNegativeMinor(value: bigint): bigint {
  return value < BigInt(0) ? BigInt(0) : value;
}
