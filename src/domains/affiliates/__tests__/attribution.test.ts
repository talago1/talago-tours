import { describe, it, expect } from 'vitest';
import { computeAffiliateCommissionMinor } from '../attribution';

describe('Affiliate Attribution Commission Math', () => {
  it('computes 10% commission in BigInt minor units accurately', () => {
    expect(computeAffiliateCommissionMinor(BigInt(25000), 10)).toBe(2500);
  });

  it('clamps out-of-range commission rates safely between 0% and 50%', () => {
    expect(computeAffiliateCommissionMinor(BigInt(10000), -5)).toBe(0);
    expect(computeAffiliateCommissionMinor(BigInt(10000), 90)).toBe(5000);
  });
});
