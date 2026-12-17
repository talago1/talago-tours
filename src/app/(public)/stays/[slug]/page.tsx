import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedStayBySlug, isStaysModuleEnabled } from '@/domains/stays/stayService';
import StayDetailsClient from '@/domains/stays/components/StayDetailsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const stay = await getPublishedStayBySlug(params.slug);
  if (!stay) return { title: 'Property Not Found | TALAGO' };
  return {
    title: stay.localized?.seoTitle || `${stay.localized?.title || stay.slug} | TALAGO`,
    description: stay.localized?.seoDescription || stay.localized?.summary || undefined,
    alternates: { canonical: `/stays/${stay.slug}` },
  };
}

export default async function StayDetailPage({ params }: { params: { slug: string } }) {
  if (!(await isStaysModuleEnabled())) notFound();
  const stay = await getPublishedStayBySlug(params.slug);
  if (!stay) notFound();

  const images = stay.galleryImages?.filter((u) => u && u !== '/talago-hero-red-sea-desert.png') || [];
  if (stay.coverImage && stay.coverImage !== '/talago-hero-red-sea-desert.png' && !images.includes(stay.coverImage)) {
    images.unshift(stay.coverImage);
  }

  return (
    <StayDetailsClient
      stay={{
        id: stay.id,
        slug: stay.slug,
        purpose: stay.purpose,
        propertyType: stay.propertyType,
        city: stay.city,
        countryCode: stay.countryCode,
        currency: stay.currency,
        bedrooms: stay.bedrooms,
        bathrooms: stay.bathrooms,
        beds: stay.beds,
        maxGuests: stay.maxGuests,
        areaSqm: stay.areaSqm,
        checkInTime: stay.checkInTime,
        checkOutTime: stay.checkOutTime,
        instantConfirm: stay.instantConfirm,
        amenities: stay.amenities,
        safetyFeatures: stay.safetyFeatures,
        houseRules: stay.houseRules,
        cancellationPolicyText: stay.cancellationPolicyText,
        nightlyPriceMinor: stay.nightlyPriceMinor,
        monthlyPriceMinor: stay.monthlyPriceMinor,
        salePriceMinor: stay.salePriceMinor,
        images,
        title: stay.localized?.title || stay.slug,
        description: stay.localized?.description || '',
        destination: stay.destination ? { name: stay.destination.name, slug: stay.destination.slug } : null,
        units: stay.units,
      }}
    />
  );
}
