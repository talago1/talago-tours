import { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://talago-tours.com';

const languages = ['en', 'de', 'ru', 'it', 'fr', 'pl', 'es'] as const;

function buildAlternates(path: string) {
  const languageMap: Record<string, string> = {
    'x-default': `${baseUrl}${path}`,
  };
  languages.forEach((lang) => {
    languageMap[lang] = `${baseUrl}${path}?lang=${lang}`;
  });
  return languageMap;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    '',
    '/experiences',
    '/stays',
    '/destinations',
    '/blog',
    '/about',
    '/support',
    '/faq',
    '/concierge-help',
    '/flexible-protection',
    '/safety-policies',
    '/privacy',
    '/cancellation',
    '/booking-terms',
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/experiences' || route === '/stays' || route === '/blog' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/experiences' || route === '/stays' ? 0.9 : 0.7,
    alternates: {
      languages: buildAlternates(route),
    },
  }));

  // Fetch published experiences & stays dynamically
  let experienceEntries: MetadataRoute.Sitemap = [];
  let stayEntries: MetadataRoute.Sitemap = [];
  try {
    const [experiences, stays] = await Promise.all([
      prisma.experience.findMany({
        where: { approvalStatus: 'PUBLISHED', archivedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      prisma.stayProperty.findMany({
        where: { approvalStatus: 'PUBLISHED', archivedAt: null },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    experienceEntries = experiences.map((e) => ({
      url: `${baseUrl}/experiences/${e.slug}`,
      lastModified: e.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.85,
      alternates: {
        languages: buildAlternates(`/experiences/${e.slug}`),
      },
    }));

    stayEntries = stays.map((s) => ({
      url: `${baseUrl}/stays/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.85,
      alternates: {
        languages: buildAlternates(`/stays/${s.slug}`),
      },
    }));
  } catch (err) {
    console.warn('Failed to query experiences/stays for sitemap:', err);
  }

  // Fetch active legacy tours dynamically (for transition compatibility)
  let tourEntries: MetadataRoute.Sitemap = [];
  try {
    const tours = await prisma.tour.findMany({
      where: {
        OR: [{ status: 'ACTIVE' }, { status: 'PUBLISHED' }, { status: null }],
      },
      select: { slug: true, updatedAt: true },
    });

    tourEntries = tours.map((t) => ({
      url: `${baseUrl}/experiences/${t.slug}`,
      lastModified: t.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.85,
      alternates: {
        languages: buildAlternates(`/experiences/${t.slug}`),
      },
    }));
  } catch (err) {
    console.warn('Failed to query tours for sitemap:', err);
  }

  // Fetch destinations dynamically
  let destinationEntries: MetadataRoute.Sitemap = [];
  try {
    const destinations = await prisma.destination.findMany({
      where: { isVisible: true },
      select: { slug: true, updatedAt: true },
    });

    destinationEntries = destinations.map((d) => ({
      url: `${baseUrl}/destinations/${d.slug}`,
      lastModified: d.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.8,
      alternates: {
        languages: buildAlternates(`/destinations/${d.slug}`),
      },
    }));
  } catch (err) {
    console.warn('Failed to query destinations for sitemap:', err);
  }

  // Fetch published blog posts dynamically
  let blogEntries: MetadataRoute.Sitemap = [];
  try {
    const posts = await prisma.blogPost.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
    });

    blogEntries = posts.map((b) => ({
      url: `${baseUrl}/blog/${b.slug}`,
      lastModified: b.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.75,
      alternates: {
        languages: buildAlternates(`/blog/${b.slug}`),
      },
    }));
  } catch (err) {
    console.warn('Failed to query blog posts for sitemap:', err);
  }

  return [
    ...staticEntries,
    ...experienceEntries,
    ...stayEntries,
    ...tourEntries,
    ...destinationEntries,
    ...blogEntries,
  ];
}
