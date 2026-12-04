/**
 * Traveler Loyalty & Rewards Tier Calculator (Booking.com Genius-inspired).
 */

export type LoyaltyTier = 'EXPLORER' | 'VOYAGER' | 'VIP';

export function computeLoyaltyTier(points: number): LoyaltyTier {
  if (points >= 2000) return 'VIP';
  if (points >= 500) return 'VOYAGER';
  return 'EXPLORER';
}

export function calculateEarnedPoints(totalPriceUSD: number): number {
  if (!isFinite(totalPriceUSD) || totalPriceUSD <= 0) return 0;
  return Math.max(10, Math.round(totalPriceUSD)); // 1 point per $1 USD spent
}

export function getNextTierThreshold(points: number): { nextTier: LoyaltyTier | null; remainingPoints: number; progressPct: number } {
  if (points >= 2000) {
    return { nextTier: null, remainingPoints: 0, progressPct: 100 };
  }
  if (points >= 500) {
    return {
      nextTier: 'VIP',
      remainingPoints: 2000 - points,
      progressPct: Math.min(100, Math.round(((points - 500) / 1500) * 100)),
    };
  }
  return {
    nextTier: 'VOYAGER',
    remainingPoints: 500 - points,
    progressPct: Math.min(100, Math.round((points / 500) * 100)),
  };
}
