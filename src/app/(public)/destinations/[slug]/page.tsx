import { unstable_cache } from 'next/cache';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { MapPin, ChevronLeft, BookOpen, ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import DestinationHubClient, { type DestinationListingItem } from './DestinationHubClient';

export const revalidate = 120;

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://talago-tours.com';

const getCachedDestinationHub = (slug: string) =>
  unstable_cache(
    async () => {
      const destination = await prisma.destination.findUnique({
        where: { slug },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          countryCode: true,
          continent: true,
          region: true,
          city: true,
          timezone: true,
          isVisible: true,
          tours: {
            where: {
              OR: [{ status: 'ACTIVE' }, { status: 'PUBLISHED' }, { status: null }],
            },
            orderBy: [{ isFeatured: 'desc' }, { isBestSeller: 'desc' }, { ratingAverage: 'desc' }],
            select: {
              id: true,
              slug: true,
              vertical: true,
              coverImage: true,
              galleryImages: true,
              thumbnailUrl: true,
              basePriceMinor: true,
              currency: true,
              duration: true,
              durationHours: true,
              translations: true,
              category: true,
              ratingAverage: true,
              ratingCount: true,
              adultPriceMinor: true,
              originalPriceMinor: true,
              isBestSeller: true,
              isFeatured: true,
              isNew: true,
              customBadge: true,
              hotelPickupIncluded: true,
              allowPayAtLocation: true,
              freeCancellationHours: true,
              instantConfirmation: true,
            },
          },
        },
      });

      if (!destination || !destination.isVisible) return null;

      const relatedPosts = await prisma.blogPost.findMany({
        where: {
          isPublished: true,
          OR: [
            { title: { contains: destination.name, mode: 'insensitive' } },
            { tags: { has: destination.slug } },
          ],
        },
        take: 3,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          slug: true,
          title: true,
          excerpt: true,
          readTimeMinutes: true,
        },
      });

      return { destination, relatedPosts };
    },
    [`public-destination-hub-v1-${slug}`],
    { revalidate: 120, tags: ['destinations', 'tours', 'blog'] }
  )();

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const data = await getCachedDestinationHub(params.slug);
  if (!data) return { title: 'Destination Not Found' };

  const { destination } = data;
  const title = `${destination.name} — Experiences, Stays & Transfers | TALAGO`;
  const description =
    destination.description ||
    `Discover top-rated tours, stays, airport transfers, and local services in ${destination.name}.`;

  return {
    title,
    description,
    alternates: { canonical: `${baseUrl}/destinations/${destination.slug}` },
  };
}

export default async function DestinationSlugPage({ params }: { params: { slug: string } }) {
  const data = await getCachedDestinationHub(params.slug);
  if (!data) notFound();

  const { destination, relatedPosts } = data;

  const listings: DestinationListingItem[] = destination.tours.map((t) => ({
    ...t,
    basePriceUSD: t.basePriceMinor / 100,
    basePrice: t.basePriceMinor / 100,
    priceAdult: t.adultPriceMinor / 100,
    adultPrice: t.adultPriceMinor / 100,
    originalPrice: t.originalPriceMinor != null ? t.originalPriceMinor / 100 : null,
    vertical: (t.vertical as DestinationListingItem['vertical']) || 'EXPERIENCE',
    destination: { name: destination.name, slug: destination.slug },
  }));

  return (
    <main className="min-h-screen bg-[#070F1E] text-[#F8FAFC]">
      {/* Destination Hero */}
      <section className="relative overflow-hidden border-b border-white/10 px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        {destination.imageUrl && (
          <div className="pointer-events-none absolute inset-0 opacity-25">
            <Image
              src={destination.imageUrl}
              alt={destination.name}
              fill
              priority
              sizes="100vw"
              unoptimized={destination.imageUrl.startsWith('/uploads/')}
              className="object-cover"
            />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F1E] via-[#070F1E]/90 to-[#070F1E]/75" />
        <div className="pointer-events-none absolute -left-20 top-10 h-80 w-80 rounded-full bg-[#00E5FF]/10 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl">
          <Link
            href="/destinations"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 transition hover:text-[#00E5FF]"
          >
            <ChevronLeft className="h-4 w-4" />
            All Destinations
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-[#00E5FF]">
              <MapPin className="h-3.5 w-3.5" />
              {destination.countryCode}
              {destination.continent ? ` · ${destination.continent}` : ''}
            </span>
            {destination.timezone && (
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
                {destination.timezone}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
            {destination.name}
          </h1>
          {destination.description && (
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {destination.description}
            </p>
          )}
        </div>
      </section>

      {/* Multi-Vertical Hub Content */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
        <DestinationHubClient listings={listings} destinationName={destination.name} />

        {/* Related Local Travel Guides */}
        {relatedPosts.length > 0 && (
          <div className="mt-16 border-t border-white/10 pt-12">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-[#FFD700]">
                <BookOpen className="h-4 w-4" />
                <span>{destination.name} Travel Guides</span>
              </div>
              <Link href="/blog" className="text-xs font-bold text-[#00E5FF] hover:underline">
                View All Articles →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {relatedPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group rounded-2xl border border-white/10 bg-[#0B1528] p-5 transition hover:-translate-y-1 hover:border-[#00E5FF]/40"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {post.readTimeMinutes || 5} min read
                  </p>
                  <h3 className="mt-2 text-base font-black text-white group-hover:text-[#00E5FF] transition-colors">
                    {post.title}
                  </h3>
                  {post.excerpt && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {post.excerpt}
                    </p>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#00E5FF]">
                    Read Guide <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
