const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'HUF']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND']);

export function getCurrencyDecimals(currency: string): number {
  const code = currency.trim().toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
}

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

export function formatMinorToDecimalString(minor: bigint | number, currency = 'USD'): string {
  const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(minor));
  const decimals = getCurrencyDecimals(currency);
  const negative = val < BigInt(0);
  const abs = negative ? -val : val;
  if (decimals === 0) return `${negative ? '-' : ''}${abs.toString()}`;
  const str = abs.toString().padStart(decimals + 1, '0');
  return `${negative ? '-' : ''}${str.slice(0, -decimals)}.${str.slice(-decimals)}`;
}

export function formatMinorMoney(
  minor: bigint | number,
  currency = 'USD',
  locale = 'en-US',
): string {
  const code = currency.trim().toUpperCase();
  const decimalStr = formatMinorToDecimalString(minor, code);
  const num = Number(decimalStr);
  if (!Number.isFinite(num)) return `${decimalStr} ${code}`;
  const decimals = getCurrencyDecimals(code);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function clampNonNegativeMinor(value: bigint): bigint {
  return value < BigInt(0) ? BigInt(0) : value;
}
