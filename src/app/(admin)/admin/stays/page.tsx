import { prisma } from '@/lib/prisma';
import { formatMinorMoney } from '@/core/money/money';
import AdminStaysTab from '@/components/admin/AdminStaysTab';

export const dynamic = 'force-dynamic';

export default async function AdminStaysPage() {
  const stays = await prisma.stayProperty.findMany({
    where: { archivedAt: null },
    orderBy: { updatedAt: 'desc' },
    include: {
      translations: { where: { locale: 'en' }, take: 1 },
      destination: { select: { name: true, countryCode: true } },
    },
  });

  const mappedStays = stays.map((s) => {
    const priceMinor =
      s.purpose === 'PROPERTY_FOR_SALE'
        ? s.salePriceMinor
        : s.purpose === 'LONG_TERM_RENTAL'
          ? s.monthlyPriceMinor
          : s.nightlyPriceMinor;
    return {
      id: s.id,
      slug: s.slug,
      title: s.translations[0]?.title || s.slug,
      purpose: s.purpose,
      propertyType: s.propertyType,
      city: s.city || s.destination?.name || null,
      countryCode: s.countryCode || s.destination?.countryCode || 'EG',
      currency: s.currency,
      priceDisplay: priceMinor != null ? formatMinorMoney(priceMinor, s.currency) : 'Enquire',
      status: s.status,
      coverImage: s.coverImage,
      bedrooms: s.bedrooms,
      maxGuests: s.maxGuests,
    };
  });

  return (
    <div className="min-h-screen bg-[#070F1E] px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.25em] text-[#FFD700]">
            Stays &amp; Property Marketplace
          </p>
          <h1 className="text-2xl font-black text-white mt-1">
            Stays, Rentals &amp; Properties ({mappedStays.length})
          </h1>
        </div>
        <AdminStaysTab initialStays={mappedStays} />
      </div>
    </div>
  );
}
