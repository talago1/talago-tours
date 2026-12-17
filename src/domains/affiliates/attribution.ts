import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import type { AffiliateProfile } from '@/app/api/affiliate/route';

const AFFILIATES_KEY = 'affiliate_profiles';
const ATTRIBUTED_REFS_KEY = 'affiliate_attributed_refs';

export function computeAffiliateCommissionMinor(
  totalAmountMinor: bigint,
  commissionRatePct: number,
): number {
  const pct = Math.min(Math.max(Math.trunc(commissionRatePct), 0), 50);
  return Number((totalAmountMinor * BigInt(pct)) / BigInt(100));
}

export async function recordAffiliateConversion(params: {
  refCode?: string | null;
  bookingReference: string;
  amountMinor: bigint;
  customerEmail?: string | null;
}): Promise<boolean> {
  const code = params.refCode?.trim().toUpperCase();
  if (!code || params.amountMinor <= BigInt(0)) return false;

  try {
    const modSetting = await prisma.systemSetting.findUnique({ where: { key: 'modules' } });
    const mods = modSetting ? parseSettingValue<Record<string, unknown>>(modSetting.value, {}) : {};
    if (mods.affiliates !== true) return false;

    const [profilesRow, attributedRow] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: AFFILIATES_KEY } }),
      prisma.systemSetting.findUnique({ where: { key: ATTRIBUTED_REFS_KEY } }),
    ]);

    if (!profilesRow) return false;
    const profiles = parseSettingValue<AffiliateProfile[]>(profilesRow.value, []);
    const idx = profiles.findIndex((p) => p.code.toUpperCase() === code && p.status === 'ACTIVE');
    if (idx === -1) return false;

    // Self-referral guard
    const custEmail = params.customerEmail?.trim().toLowerCase();
    if (custEmail && custEmail === profiles[idx].email.toLowerCase()) {
      return false;
    }

    // Duplicate attribution guard
    const attributed = attributedRow ? parseSettingValue<string[]>(attributedRow.value, []) : [];
    if (attributed.includes(params.bookingReference)) {
      return false;
    }

    const commission = computeAffiliateCommissionMinor(
      params.amountMinor,
      profiles[idx].commissionRatePct || 10,
    );

    profiles[idx] = {
      ...profiles[idx],
      conversions: (profiles[idx].conversions || 0) + 1,
      earningsMinor: (profiles[idx].earningsMinor || 0) + commission,
    };
    attributed.unshift(params.bookingReference);

    await Promise.all([
      prisma.systemSetting.update({
        where: { key: AFFILIATES_KEY },
        data: { value: serializeSettingValue(profiles) },
      }),
      prisma.systemSetting.upsert({
        where: { key: ATTRIBUTED_REFS_KEY },
        create: { key: ATTRIBUTED_REFS_KEY, value: serializeSettingValue(attributed.slice(0, 500)) },
        update: { value: serializeSettingValue(attributed.slice(0, 500)) },
      }),
    ]);

    return true;
  } catch (err) {
    console.warn('[affiliate/attribution] failed:', err);
    return false;
  }
}
