import { describe, it, expect } from 'vitest';
import {
  parseMoneyToMinor,
  formatMinorToDecimalString,
  allocatePercentageBps,
  getCurrencyDecimals,
} from '../money/money';
import {
  encryptSecret,
  decryptSecret,
  maskSecret,
  sanitizeSettingsForClient,
} from '../crypto/secrets';
import { DEFAULT_MANAGED_LANGUAGES } from '../../types/languages';

describe('M1 Core Money (BigInt Minor Units)', () => {
  it('handles 0, 2, and 3 decimal currencies without float rounding', () => {
    expect(getCurrencyDecimals('USD')).toBe(2);
    expect(getCurrencyDecimals('JPY')).toBe(0);
    expect(getCurrencyDecimals('KWD')).toBe(3);

    // Large property sale amount (e.g. $25,000,000.50 -> 2,500,000,050 cents)
    const saleMinor = parseMoneyToMinor('25000000.50', 'USD');
    expect(saleMinor).toBe(BigInt('2500000050'));
    expect(formatMinorToDecimalString(saleMinor, 'USD')).toBe('25000000.50');

    expect(parseMoneyToMinor('1250', 'JPY')).toBe(BigInt(1250));
    expect(parseMoneyToMinor('12.345', 'KWD')).toBe(BigInt(12345));
  });

  it('allocates basis points accurately', () => {
    const total = parseMoneyToMinor('100.00', 'USD');
    const fee = allocatePercentageBps(total, 1500); // 15%
    expect(fee).toBe(BigInt(1500));
  });
});

describe('M1 Core Secrets Vault & Sanitization', () => {
  it('encrypts and decrypts secrets round-trip with AES-256-GCM', () => {
    process.env.SESSION_SECRET = 'test-session-secret-at-least-32-chars-long';
    const raw = 'sk-live-secret-key-987654321';
    const encrypted = encryptSecret(raw);
    expect(encrypted).not.toContain(raw);
    expect(decryptSecret(encrypted)).toBe(raw);
    expect(maskSecret(raw)).toBe('••••4321');
  });

  it('redacts sensitive keys from settings payloads', () => {
    const payload = {
      contact: { corporateEmail: 'support@talago.com' },
      ai_providers: [{ id: '1', apiKey: 'AIzaSyTestSecretKey1234', modelId: 'gemini' }],
      nested: { webhookSecret: 'whsec_abcdef9999', publicLabel: 'Paymob' },
    };
    const sanitized = sanitizeSettingsForClient(payload);
    expect(sanitized.contact.corporateEmail).toBe('support@talago.com');
    expect(sanitized.ai_providers[0].apiKey).toBe('••••1234');
    expect(sanitized.nested.webhookSecret).toBe('••••9999');
    expect(sanitized.nested.publicLabel).toBe('Paymob');
  });
});

describe('M1 Languages Policy', () => {
  it('enables exactly the 7 approved initial languages and keeps uk disabled by default', () => {
    const activeCodes = DEFAULT_MANAGED_LANGUAGES.filter((l) => l.isActive).map((l) => l.code);
    expect(activeCodes).toEqual(['en', 'de', 'ru', 'fr', 'it', 'pl', 'es']);
    const uk = DEFAULT_MANAGED_LANGUAGES.find((l) => l.code === 'uk');
    expect(uk).toBeDefined();
    expect(uk?.isActive).toBe(false);
    expect(uk?.includeInTranslations).toBe(false);
  });
});
