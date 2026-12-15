import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isFeatureEnabled } from '@/core/flags/featureFlags';
import { requireAuth } from '@/core/auth/rbac';
import { parseMoneyToMinor } from '@/core/money/money';
import { createExperienceDraft } from '@/domains/experiences/experienceService';
import { createStayDraft } from '@/domains/stays/stayService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isFeatureEnabled('portal.supplier'))) {
    return NextResponse.json({ error: 'Supplier portal is currently disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth || !auth.userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const supplier = await prisma.supplierProfile.findUnique({
    where: { userId: auth.userId },
  });

  if (!supplier) {
    return NextResponse.json({ supplier: null });
  }

  const [experiences, stays, expBookings, stayBookings, enquiries] = await Promise.all([
    prisma.experience.findMany({
      where: { supplierId: supplier.id, archivedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: { translations: { where: { locale: 'en' }, take: 1 } },
    }),
    prisma.stayProperty.findMany({
      where: { supplierId: supplier.id, archivedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: { translations: { where: { locale: 'en' }, take: 1 } },
    }),
    prisma.experienceBooking.findMany({
      where: { experience: { supplierId: supplier.id } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.stayBooking.findMany({
      where: { stay: { supplierId: supplier.id } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.propertyEnquiry.findMany({
      where: { stay: { supplierId: supplier.id } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  return NextResponse.json({
    supplier,
    experiences: experiences.map((e) => ({
      ...e,
      basePriceMinor: e.basePriceMinor.toString(),
      childPriceMinor: e.childPriceMinor?.toString() ?? null,
      infantPriceMinor: e.infantPriceMinor?.toString() ?? null,
      privatePriceMinor: e.privatePriceMinor?.toString() ?? null,
    })),
    stays: stays.map((s) => ({
      ...s,
      nightlyPriceMinor: s.nightlyPriceMinor?.toString() ?? null,
      monthlyPriceMinor: s.monthlyPriceMinor?.toString() ?? null,
      salePriceMinor: s.salePriceMinor?.toString() ?? null,
      depositAmountMinor: s.depositAmountMinor?.toString() ?? null,
    })),
    experienceBookings: expBookings.map((b) => ({
      ...b,
      totalAmountMinor: b.totalAmountMinor.toString(),
      paidAmountMinor: b.paidAmountMinor.toString(),
      remainingBalanceMinor: b.remainingBalanceMinor.toString(),
      platformFeeMinor: b.platformFeeMinor.toString(),
      supplierNetMinor: b.supplierNetMinor.toString(),
      affiliateCommissionMinor: b.affiliateCommissionMinor.toString(),
    })),
    stayBookings: stayBookings.map((b) => ({
      ...b,
      totalAmountMinor: b.totalAmountMinor.toString(),
      paidAmountMinor: b.paidAmountMinor.toString(),
      remainingBalanceMinor: b.remainingBalanceMinor.toString(),
      platformFeeMinor: b.platformFeeMinor.toString(),
      supplierNetMinor: b.supplierNetMinor.toString(),
      affiliateCommissionMinor: b.affiliateCommissionMinor.toString(),
    })),
    enquiries,
  });
}

export async function POST(request: NextRequest) {
  if (!(await isFeatureEnabled('portal.supplier'))) {
    return NextResponse.json({ error: 'Supplier portal is currently disabled' }, { status: 403 });
  }

  const auth = await requireAuth(request);
  if (!auth || !auth.userId) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body?.action === 'registerSupplier') {
      const businessName = typeof body?.businessName === 'string' ? body.businessName.trim() : '';
      if (!businessName) {
        return NextResponse.json({ error: 'businessName is required' }, { status: 400 });
      }
      const supplier = await prisma.supplierProfile.upsert({
        where: { userId: auth.userId },
        create: {
          userId: auth.userId,
          businessName,
          contactEmail: body?.contactEmail ?? null,
          contactPhone: body?.contactPhone ?? null,
          countryCode: body?.countryCode ?? null,
          status: 'PENDING',
        },
        update: {
          businessName,
          contactEmail: body?.contactEmail ?? undefined,
          contactPhone: body?.contactPhone ?? undefined,
        },
      });
      return NextResponse.json({ supplier }, { status: 201 });
    }

    const supplier = await prisma.supplierProfile.findUnique({
      where: { userId: auth.userId },
    });
    if (!supplier || supplier.status !== 'APPROVED') {
      return NextResponse.json(
        { error: 'Approved supplier profile required to create listings' },
        { status: 403 },
      );
    }

    if (body?.action === 'createExperienceDraft') {
      const currency = (body.currency || 'USD').toUpperCase();
      const created = await createExperienceDraft({
        slug: String(body.slug),
        supplierId: supplier.id,
        actorId: auth.userId,
        category: body.category || 'TOURS',
        durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : 180,
        currency,
        basePriceMinor: parseMoneyToMinor(body.basePrice || '0', currency),
        pricingModel: body.pricingModel || 'PER_PERSON',
        availabilityMode: body.availabilityMode || 'CAPACITY_TRACKED',
        maxGuests: body.maxGuests ? Number(body.maxGuests) : 20,
        translation: {
          locale: 'en',
          title: String(body.title || ''),
          description: String(body.description || ''),
        },
      });
      return NextResponse.json(
        {
          experience: {
            ...created,
            basePriceMinor: created.basePriceMinor.toString(),
            childPriceMinor: created.childPriceMinor?.toString() ?? null,
            infantPriceMinor: created.infantPriceMinor?.toString() ?? null,
            privatePriceMinor: created.privatePriceMinor?.toString() ?? null,
          },
        },
        { status: 201 },
      );
    }

    if (body?.action === 'createStayDraft') {
      const currency = (body.currency || 'USD').toUpperCase();
      const purpose = body.purpose || 'SHORT_TERM_STAY';
      const stay = await createStayDraft({
        slug: String(body.slug),
        supplierId: supplier.id,
        actorId: auth.userId,
        purpose,
        propertyType: body.propertyType || 'APARTMENT',
        bedrooms: body.bedrooms ? Number(body.bedrooms) : 1,
        bathrooms: body.bathrooms ? Number(body.bathrooms) : 1,
        maxGuests: body.maxGuests ? Number(body.maxGuests) : 2,
        currency,
        nightlyPriceMinor: body.nightlyPrice
          ? parseMoneyToMinor(body.nightlyPrice, currency)
          : null,
        monthlyPriceMinor: body.monthlyPrice
          ? parseMoneyToMinor(body.monthlyPrice, currency)
          : null,
        salePriceMinor: body.salePrice
          ? parseMoneyToMinor(body.salePrice, currency)
          : null,
        translation: {
          locale: 'en',
          title: String(body.title || ''),
          description: String(body.description || ''),
        },
      });
      return NextResponse.json({ stay }, { status: 201 });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Supplier operation failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
