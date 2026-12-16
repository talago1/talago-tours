import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { formatMinorToDecimalString } from '@/core/money/money';
import StayStudioEditor from '@/components/admin/StayStudioEditor';

export const dynamic = 'force-dynamic';

export default async function EditStayPage({ params }: { params: { stayId: string } }) {
  const [stay, destinations] = await Promise.all([
    prisma.stayProperty.findUnique({
      where: { id: params.stayId },
      include: {
        translations: true,
        units: { orderBy: { createdAt: 'asc' } },
      },
    }),
    prisma.destination.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, countryCode: true },
    }),
  ]);

  if (!stay) notFound();

  const priceMinor =
    stay.purpose === 'PROPERTY_FOR_SALE'
      ? stay.salePriceMinor
      : stay.purpose === 'LONG_TERM_RENTAL'
        ? stay.monthlyPriceMinor
        : stay.nightlyPriceMinor;

  const translationsMap: Record<string, { title: string; summary: string; description: string; seoTitle: string; seoDescription: string }> = {};
  for (const t of stay.translations) {
    translationsMap[t.locale] = {
      title: t.title,
      summary: t.summary || '',
      description: t.description,
      seoTitle: t.seoTitle || '',
      seoDescription: t.seoDescription || '',
    };
  }

  return (
    <StayStudioEditor
      destinations={destinations}
      initialData={{
        id: stay.id,
        slug: stay.slug,
        purpose: stay.purpose,
        propertyType: stay.propertyType,
        destinationId: stay.destinationId,
        countryCode: stay.countryCode,
        city: stay.city,
        address: stay.address,
        addressVisibility: stay.addressVisibility,
        bedrooms: stay.bedrooms,
        bathrooms: stay.bathrooms,
        beds: stay.beds,
        maxGuests: stay.maxGuests,
        areaSqm: stay.areaSqm,
        amenities: stay.amenities,
        safetyFeatures: stay.safetyFeatures,
        houseRules: stay.houseRules,
        checkInTime: stay.checkInTime,
        checkOutTime: stay.checkOutTime,
        minNights: stay.minNights,
        maxNights: stay.maxNights,
        instantConfirm: stay.instantConfirm,
        purposeSpecs: (stay.purposeSpecs as Record<string, any>) || null,
        cancellationPolicyText: stay.cancellationPolicyText,
        currency: stay.currency,
        price: priceMinor != null ? formatMinorToDecimalString(priceMinor, stay.currency) : '0',
        cleaningFee: formatMinorToDecimalString(stay.cleaningFeeMinor, stay.currency),
        securityDeposit: formatMinorToDecimalString(stay.securityDepositMinor, stay.currency),
        coverImage: stay.coverImage,
        galleryImages: stay.galleryImages,
        status: stay.status,
        translations: translationsMap,
        units: stay.units.map((u) => {
          const uMinor = stay.purpose === 'LONG_TERM_RENTAL' ? u.monthlyPriceMinor : u.nightlyPriceMinor;
          return {
            name: u.name,
            roomCategory: u.roomCategory || 'Standard',
            roomSizeSqm: u.roomSizeSqm ?? 32,
            bedConfigText: typeof u.bedConfig === 'string' ? u.bedConfig : '1 Queen Bed',
            quantity: u.quantity,
            maxAdults: u.maxAdults,
            maxChildren: u.maxChildren,
            mealPlan: (u.mealPlan as any) || 'ROOM_ONLY',
            amenities: u.amenities,
            photosText: u.photos.join('\n'),
            price: uMinor != null ? formatMinorToDecimalString(uMinor, stay.currency) : '0',
          };
        }),
      }}
    />
  );
}
