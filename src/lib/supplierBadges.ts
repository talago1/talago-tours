export interface SupplierBadgeInput {
  companyName?: string | null;
  verificationStatus?: string | null;
  isSuperhost?: boolean | null;
}

export interface SupplierTrustBadge {
  companyName: string | null;
  isVerified: boolean;
  isSuperhost: boolean;
  badgeLabel: string | null;
}

/**
 * Fail-closed supplier trust badge resolver.
 * Never exposes Superhost/Top Operator if verificationStatus !== 'VERIFIED'.
 */
export function getSupplierTrustBadge(
  supplier: SupplierBadgeInput | null | undefined,
  vertical?: string | null,
): SupplierTrustBadge {
  if (!supplier || supplier.verificationStatus !== 'VERIFIED') {
    return {
      companyName: supplier?.companyName ?? null,
      isVerified: false,
      isSuperhost: false,
      badgeLabel: null,
    };
  }

  const isSuperhost = Boolean(supplier.isSuperhost);
  const badgeLabel = isSuperhost
    ? vertical === 'STAY'
      ? 'Superhost'
      : 'Top Operator'
    : 'Verified Partner';

  return {
    companyName: supplier.companyName ?? null,
    isVerified: true,
    isSuperhost,
    badgeLabel,
  };
}
