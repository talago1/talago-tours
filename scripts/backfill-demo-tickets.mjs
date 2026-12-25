import { PrismaClient, TicketPricingMode } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tours = await prisma.tour.findMany({
    select: {
      id: true,
      slug: true,
      adultPrice: true,
      originalPrice: true,
      ticketTypes: { select: { id: true } },
    },
  });

  let created = 0;
  for (const tour of tours) {
    if (tour.ticketTypes.length > 0) continue;
    const priceMinor = BigInt(Math.round((tour.adultPrice || 50) * 100));
    const originalPriceMinor =
      tour.originalPrice && tour.originalPrice > (tour.adultPrice || 0)
        ? BigInt(Math.round(tour.originalPrice * 100))
        : null;

    await prisma.experienceTicketType.create({
      data: {
        tourId: tour.id,
        name: { en: 'Standard', ar: 'تذكرة قياسية' },
        description: {
          en: 'Full guided experience with included transfers.',
          ar: 'التجربة الكاملة شاملة التوصيل والإرشاد.',
        },
        pricingMode: TicketPricingMode.PER_PERSON,
        peoplePerTicket: 1,
        priceMinor,
        originalPriceMinor,
        currency: 'USD',
        minAge: null,
        maxAge: null,
        minQty: 1,
        maxQty: 20,
        seatsConsumed: 1,
        isDefault: true,
        isActive: true,
        sortOrder: 0,
      },
    });
    created += 1;

    // Add a dynamic group/private option as an example on each tour
    await prisma.experienceTicketType.create({
      data: {
        tourId: tour.id,
        name: { en: 'Private Group (up to 4)', ar: 'حجز خاص (حتى 4 أفراد)' },
        description: {
          en: 'One flat price covering up to 4 guests privately.',
          ar: 'سعر واحد يشمل حتى 4 أفراد بشكل خاص.',
        },
        pricingMode: TicketPricingMode.PER_GROUP,
        peoplePerTicket: 4,
        priceMinor: priceMinor * BigInt(3),
        originalPriceMinor: null,
        currency: 'USD',
        minAge: null,
        maxAge: null,
        minQty: 1,
        maxQty: 3,
        seatsConsumed: 4,
        isDefault: false,
        isActive: true,
        sortOrder: 1,
      },
    });
    created += 1;
  }

  console.log(`Backfilled ${created} dynamic ticket tiers across ${tours.length} tours.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
