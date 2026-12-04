import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import type { WishlistItem } from '@/types/wishlist';
import WishlistClient from './WishlistClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Saved Tours & Bucket List | TALAGO',
  description:
    'Review, compare, and manage your saved dream tours, stays, and experiences on TALAGO.',
  alternates: {
    canonical: 'https://talago-tours.com/wishlist',
  },
};

export default async function WishlistPage({
  searchParams,
}: {
  searchParams?: { ids?: string };
}) {
  const rawIds = typeof searchParams?.ids === 'string' ? searchParams.ids : '';
  const idList = Array.from(
    new Set(
      rawIds
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 64)
    )
  ).slice(0, 30);

  let sharedItems: WishlistItem[] = [];
  const isSharedView = idList.length > 0;

  if (isSharedView) {
    const tours = await prisma.tour.findMany({
      where: { id: { in: idList }, status: 'ACTIVE' },
      select: {
        id: true,
        slug: true,
        coverImage: true,
        thumbnailUrl: true,
        adultPrice: true,
        basePriceUSD: true,
        basePrice: true,
        ratingAverage: true,
        ratingCount: true,
        duration: true,
        durationHours: true,
        category: true,
        translations: true,
        destination: { select: { name: true } },
      },
    });

    sharedItems = tours.map((t) => {
      const trans = t.translations as Record<string, { title?: string }> | null;
      return {
        id: t.id,
        slug: t.slug,
        title: trans?.en?.title || t.slug,
        coverImage: t.coverImage || t.thumbnailUrl || '',
        priceUSD: Number(t.adultPrice ?? t.basePriceUSD ?? t.basePrice ?? 0),
        ratingAverage: Number(t.ratingAverage ?? 0),
        ratingCount: Number(t.ratingCount ?? 0),
        duration: t.duration || undefined,
        durationHours: t.durationHours,
        destinationName: t.destination?.name || undefined,
        category: t.category,
        addedAt: Date.now(),
      };
    });
  }

  return <WishlistClient sharedItems={sharedItems} isSharedView={isSharedView} />;
}
