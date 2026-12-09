import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function getGeographyTree(includeInactive = false) {
  return prisma.country.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      regions: {
        where: includeInactive ? undefined : { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          cities: {
            where: includeInactive ? undefined : { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            include: {
              destinations: {
                where: includeInactive ? undefined : { isVisible: true },
                orderBy: { name: 'asc' },
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  imageUrl: true,
                  isVisible: true,
                },
              },
            },
          },
        },
      },
      cities: {
        where: {
          regionId: null,
          ...(includeInactive ? {} : { isActive: true }),
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          destinations: {
            where: includeInactive ? undefined : { isVisible: true },
            orderBy: { name: 'asc' },
            select: {
              id: true,
              name: true,
              slug: true,
              imageUrl: true,
              isVisible: true,
            },
          },
        },
      },
    },
  });
}

export async function upsertCountry(params: {
  code: string;
  name: string;
  currencyCode?: string;
  translations?: Prisma.InputJsonValue;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const code = params.code.trim().toUpperCase();
  return prisma.country.upsert({
    where: { code },
    create: {
      code,
      name: params.name.trim(),
      currencyCode: (params.currencyCode || 'USD').trim().toUpperCase(),
      translations: params.translations ?? {},
      isActive: params.isActive ?? true,
      sortOrder: params.sortOrder ?? 0,
    },
    update: {
      name: params.name.trim(),
      ...(params.currencyCode ? { currencyCode: params.currencyCode.trim().toUpperCase() } : {}),
      ...(params.translations ? { translations: params.translations } : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.sortOrder !== undefined ? { sortOrder: params.sortOrder } : {}),
    },
  });
}

export async function upsertRegion(params: {
  countryId: string;
  slug: string;
  name: string;
  translations?: Prisma.InputJsonValue;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const slug = params.slug.trim().toLowerCase();
  return prisma.region.upsert({
    where: { countryId_slug: { countryId: params.countryId, slug } },
    create: {
      countryId: params.countryId,
      slug,
      name: params.name.trim(),
      translations: params.translations ?? {},
      isActive: params.isActive ?? true,
      sortOrder: params.sortOrder ?? 0,
    },
    update: {
      name: params.name.trim(),
      ...(params.translations ? { translations: params.translations } : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.sortOrder !== undefined ? { sortOrder: params.sortOrder } : {}),
    },
  });
}

export async function upsertCity(params: {
  countryId: string;
  regionId?: string | null;
  slug: string;
  name: string;
  timezone?: string;
  latitude?: number | null;
  longitude?: number | null;
  translations?: Prisma.InputJsonValue;
  isActive?: boolean;
  sortOrder?: number;
}) {
  const slug = params.slug.trim().toLowerCase();
  return prisma.city.upsert({
    where: { countryId_slug: { countryId: params.countryId, slug } },
    create: {
      countryId: params.countryId,
      regionId: params.regionId ?? null,
      slug,
      name: params.name.trim(),
      timezone: params.timezone || 'UTC',
      latitude: params.latitude ?? null,
      longitude: params.longitude ?? null,
      translations: params.translations ?? {},
      isActive: params.isActive ?? true,
      sortOrder: params.sortOrder ?? 0,
    },
    update: {
      name: params.name.trim(),
      ...(params.regionId !== undefined ? { regionId: params.regionId } : {}),
      ...(params.timezone ? { timezone: params.timezone } : {}),
      ...(params.latitude !== undefined ? { latitude: params.latitude } : {}),
      ...(params.longitude !== undefined ? { longitude: params.longitude } : {}),
      ...(params.translations ? { translations: params.translations } : {}),
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.sortOrder !== undefined ? { sortOrder: params.sortOrder } : {}),
    },
  });
}
