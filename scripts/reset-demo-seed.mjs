import { PrismaClient, StayListingStatus, StayPropertyType, StayPurpose } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', direction: 'ltr', isDefault: true, isEnabled: true, sortOrder: 0 },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇪🇬', direction: 'rtl', isDefault: false, isEnabled: true, sortOrder: 1 },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 2 },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 3 },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 4 },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 5 },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: '🇵🇱', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 6 },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 7 },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: '🇺🇦', direction: 'ltr', isDefault: false, isEnabled: true, sortOrder: 8 },
];

async function main() {
  console.log('1. Clearing legacy catalog & business data...');
  await prisma.bookingMessage.deleteMany();
  await prisma.bookingConversation.deleteMany();
  await prisma.stayUnitDateLock.deleteMany();
  await prisma.stayBooking.deleteMany();
  await prisma.propertyEnquiry.deleteMany();
  await prisma.stayUnit.deleteMany();
  await prisma.stayTranslation.deleteMany();
  await prisma.stayProperty.deleteMany();

  await prisma.crewAssignment.deleteMany();
  await prisma.fleetAssignment.deleteMany();
  await prisma.tripExpense.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.abandonedCheckout.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.tourAvailability.deleteMany();
  await prisma.tourScheduleRule.deleteMany();
  await prisma.tourTimeSlot.deleteMany();
  await prisma.tourRedirect.deleteMany();
  await prisma.translationJob.deleteMany();
  await prisma.tour.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.zone.deleteMany();
  await prisma.destination.deleteMany();

  console.log('2. Seeding 9 dynamic languages (incl. uk & ar RTL)...');
  await prisma.language.createMany({ data: DEFAULT_LANGUAGES, skipDuplicates: true });

  console.log('3. Seeding 3 clean global destinations & zones...');
  const hurghada = await prisma.destination.create({
    data: {
      name: 'Hurghada',
      slug: 'hurghada',
      description: 'Crystal-clear Red Sea coral reefs, island charters, and desert adventures.',
      countryCode: 'EG',
      region: 'Africa',
      city: 'Hurghada',
      isVisible: true,
      imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80',
    },
  });
  const antalya = await prisma.destination.create({
    data: {
      name: 'Antalya',
      slug: 'antalya',
      description: 'Turquoise Mediterranean bays, cliffside resorts, and ancient Lycian heritage.',
      countryCode: 'TR',
      region: 'Europe',
      city: 'Antalya',
      isVisible: true,
      imageUrl: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=1200&q=80',
    },
  });
  const dubai = await prisma.destination.create({
    data: {
      name: 'Dubai',
      slug: 'dubai',
      description: 'Modern skyline marinas, luxury desert camps, and waterfront residences.',
      countryCode: 'AE',
      region: 'Middle East',
      city: 'Dubai',
      isVisible: true,
      imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&q=80',
    },
  });

  const zHurghada = await prisma.zone.create({ data: { name: 'Hurghada', destinationId: hurghada.id, location: 'Hurghada hotels & marina pickup zone' } });
  const zAntalya = await prisma.zone.create({ data: { name: 'Antalya', destinationId: antalya.id, location: 'Antalya center & Lara pickup zone' } });
  const zDubai = await prisma.zone.create({ data: { name: 'Dubai', destinationId: dubai.id, location: 'Dubai Marina & Downtown pickup zone' } });

  console.log('4. Seeding 6 clean demo Experiences...');
  const demoTours = [
    {
      slug: 'orange-bay-luxury-yacht-demo',
      destinationId: hurghada.id,
      zoneId: zHurghada.id,
      countryCode: 'EG',
      city: 'Hurghada',
      category: 'Sea',
      adultPrice: 65,
      basePriceUSD: 65,
      originalPrice: 85,
      durationHours: 7,
      isBestSeller: true,
      isFeatured: true,
      coverImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80',
        'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=1200&q=80',
      ],
      en: {
        title: 'Orange Bay Island & Coral Reef Yacht Day',
        cardExcerpt: 'Full-day Red Sea yacht cruise with two guided snorkeling stops and lunch onboard.',
        description: 'Sail across the turquoise waters of the Red Sea to Orange Bay Island. Enjoy two guided coral reef snorkeling stops, freshly prepared buffet lunch onboard, and hotel pickup.',
      },
      ar: {
        title: 'رحلة يخت جزيرة أورانج باي والشعاب المرجانية',
        cardExcerpt: 'رحلة بحرية كاملة في البحر الأحمر مع وقفتي سنوركلينج وغداء مفتوح.',
        description: 'استمتع برحلة يخت فاخرة إلى جزيرة أورانج باي مع وقفات سنوركلينج، غداء طازج على المركب، وتوصيل من وإلى الفندق.',
      },
    },
    {
      slug: 'sunset-desert-safari-demo',
      destinationId: hurghada.id,
      zoneId: zHurghada.id,
      countryCode: 'EG',
      city: 'Hurghada',
      category: 'Safari',
      adultPrice: 45,
      basePriceUSD: 45,
      durationHours: 5,
      isFeatured: true,
      coverImage: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1547234935-80c7145ec969?w=1200&q=80',
      ],
      en: {
        title: 'Sunset Quad Bike & Desert Camp Dinner',
        cardExcerpt: 'Ride across golden dunes at sunset and enjoy a traditional dinner under the stars.',
        description: 'Experience an adrenaline-filled quad bike ride through the Eastern Desert, followed by a panoramic sunset view, cultural tea welcome, and stargazing dinner.',
      },
      ar: {
        title: 'سفاري بيتش باجي عند الغروب وعشاء بدوي',
        cardExcerpt: 'مغامرة صحراوية وقت الغروب مع عشاء تقليدي تحت النجوم.',
        description: 'انطلق في جولة بالدفع الرباعي وسط الكثبان الرملية، وشاهد الغروب مع عشاء شرقي وأجواء صحراوية ساحرة.',
      },
    },
    {
      slug: 'antalya-old-town-waterfall-demo',
      destinationId: antalya.id,
      zoneId: zAntalya.id,
      countryCode: 'TR',
      city: 'Antalya',
      category: 'Cultural',
      adultPrice: 55,
      basePriceUSD: 55,
      originalPrice: 70,
      durationHours: 6,
      isBestSeller: true,
      coverImage: 'https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=1200&q=80',
      ],
      en: {
        title: 'Antalya Old Town, Duden Waterfalls & Boat Tour',
        cardExcerpt: 'Explore Kaleici harbor, cliffside waterfalls, and a scenic Mediterranean boat ride.',
        description: 'Discover the historic heart of Antalya with a local guide, walk through Kaleici old harbor, admire Duden waterfalls, and cruise along the coastline.',
      },
      ar: {
        title: 'جولة أنطاليا القديمة وشلالات دودن والمركب',
        cardExcerpt: 'استكشف كاليتشي والميناء القديم وشلالات دودن مع جولة بحرية.',
        description: 'جولة ثقافية متكاملة مع مرشد محلي لزيارة البلدة القديمة وشلالات دودن الشهيرة ورحلة قارب قصيرة.',
      },
    },
    {
      slug: 'dubai-marina-sunset-yacht-demo',
      destinationId: dubai.id,
      zoneId: zDubai.id,
      countryCode: 'AE',
      city: 'Dubai',
      category: 'Sea',
      adultPrice: 95,
      basePriceUSD: 95,
      durationHours: 3,
      isFeatured: true,
      coverImage: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=1200&q=80',
      galleryImages: [
        'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&q=80',
      ],
      en: {
        title: 'Dubai Marina & Palm Jumeirah Sunset Cruise',
        cardExcerpt: 'Twilight yacht tour past Ain Dubai, JBR, and Atlantis on Palm Jumeirah.',
        description: 'Unwind aboard a sleek yacht departing Dubai Marina as the skyline lights up at golden hour, passing iconic landmarks with refreshments included.',
      },
      ar: {
        title: 'رحلة يخت غروب دبي مارينا ونخلة جميرا',
        cardExcerpt: 'جولة بحرية فاخرة أمام عين دبي وأتلانتس وقت الغروب.',
        description: 'استمتع بأجمل إطلالة على أفق دبي من البحر وقت الغروب مع ضيافة خفيفة على متن اليخت.',
      },
    },
    {
      slug: 'red-sea-scuba-intro-demo',
      destinationId: hurghada.id,
      zoneId: zHurghada.id,
      countryCode: 'EG',
      city: 'Hurghada',
      category: 'Sea',
      adultPrice: 78,
      basePriceUSD: 78,
      durationHours: 6,
      coverImage: 'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?w=1200&q=80',
      galleryImages: [],
      en: {
        title: 'Beginner Red Sea Scuba Diving Experience',
        cardExcerpt: 'Two guided reef dives with certified instructors and full scuba equipment.',
        description: 'No license needed. Learn breathing basics in calm waters and explore vibrant Red Sea coral gardens alongside a certified instructor.',
      },
      ar: {
        title: 'تجربة الغوص للمبتدئين في البحر الأحمر',
        cardExcerpt: 'غطستان مع مدرب معتمد ومعدات غوص كاملة بدون خبرة مسبقة.',
        description: 'لا يشترط وجود رخصة غوص؛ تعلم الأساسيات واستكشف الشعاب المرجانية بأمان تام مع مدرب محترف.',
      },
    },
    {
      slug: 'dubai-old-souk-heritage-demo',
      destinationId: dubai.id,
      zoneId: zDubai.id,
      countryCode: 'AE',
      city: 'Dubai',
      category: 'Cultural',
      adultPrice: 40,
      basePriceUSD: 40,
      durationHours: 4,
      coverImage: 'https://images.unsplash.com/photo-1582672060674-bc2bd808a8b5?w=1200&q=80',
      galleryImages: [],
      en: {
        title: 'Old Dubai Heritage Walk & Creek Abra Ride',
        cardExcerpt: 'Discover Al Fahidi historical lanes, traditional abra crossing, and spice markets.',
        description: 'Step back in time with a guided walk through Al Fahidi district, cross Dubai Creek on a wooden abra boat, and sample local tea.',
      },
      ar: {
        title: 'جولة دبي التاريخية وركوب العبرة في الخور',
        cardExcerpt: 'اكتشف حي الفهيدي التاريخي وأسواق التوابل والذهب.',
        description: 'رحلة ثقافية مشياً على الأقدام في قلب دبي القديم مع تجربة عبور الخور بالقارب الخشبي التقليدي.',
      },
    },
  ];

  for (const t of demoTours) {
    await prisma.tour.create({
      data: {
        slug: t.slug,
        type: 'SHARED',
        maxCapacity: 20,
        destinationId: t.destinationId,
        zoneId: t.zoneId,
        countryCode: t.countryCode,
        city: t.city,
        category: t.category,
        adultPrice: t.adultPrice,
        basePriceUSD: t.basePriceUSD,
        durationHours: t.durationHours,
        isBestSeller: Boolean(t.isBestSeller),
        isFeatured: Boolean(t.isFeatured),
        isNew: true,
        status: 'ACTIVE',
        hotelPickupIncluded: true,
        allowPayAtLocation: true,
        allowDeposit: true,
        depositPercentage: 25,
        freeCancellationHours: 24,
        instantConfirmation: true,
        coverImage: t.coverImage,
        galleryImages: t.galleryImages,
        pickupTimes: ['08:30', '13:30'],
        highlights: ['Verified local operator', 'Hotel pickup included', 'Free cancellation up to 24h'],
        inclusions: ['Round-trip transfers', 'English-speaking guide', 'Bottled water'],
        exclusions: ['Personal expenses', 'Gratuities'],
        translations: {
          en: {
            title: t.en.title,
            cardExcerpt: t.en.cardExcerpt,
            description: t.en.description,
          },
          ar: {
            title: t.ar.title,
            cardExcerpt: t.ar.cardExcerpt,
            description: t.ar.description,
          },
        },
        itinerary: [
          { timeTag: '08:30', title: 'Hotel Pickup', description: 'Pickup from your hotel lobby in air-conditioned comfort.' },
          { timeTag: '09:30', title: 'Main Experience', description: 'Enjoy the guided highlights and photo stops.' },
          { timeTag: '14:30', title: 'Return Transfer', description: 'Relaxed drop-off back at your accommodation.' },
        ],
      },
    });
  }

  console.log('5. Seeding 4 clean demo Stays & Properties...');
  const demoStays = [
    {
      slug: 'azure-lagoon-resort-demo',
      purpose: StayPurpose.SHORT_TERM_STAY,
      propertyType: StayPropertyType.HOTEL,
      destinationId: hurghada.id,
      countryCode: 'EG',
      city: 'Hurghada',
      bedrooms: 1,
      bathrooms: 1,
      beds: 2,
      maxGuests: 3,
      areaSqm: 45,
      currency: 'USD',
      nightlyPriceMinor: BigInt(14000),
      coverImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=80',
      galleryImages: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200&q=80'],
      titleEn: 'Azure Lagoon Beachfront Resort',
      summaryEn: '5-star Red Sea resort with private sandy beach, infinity pools, and sea-view suites.',
      titleAr: 'منتجع أزور لاجون الشاطئي',
      summaryAr: 'منتجع فاخر على البحر الأحمر مع شاطئ خاص ومسابح مطلة على البحر.',
      units: [
        { name: 'Deluxe Sea View Room', roomCategory: 'Deluxe', roomSizeSqm: 42, bedConfig: '1 King Bed', maxAdults: 2, maxChildren: 1, mealPlan: 'BREAKFAST', priceMinor: BigInt(14000) },
        { name: 'Lagoon Family Suite', roomCategory: 'Suite', roomSizeSqm: 68, bedConfig: '1 King + 2 Twins', maxAdults: 4, maxChildren: 2, mealPlan: 'ALL_INCLUSIVE', priceMinor: BigInt(26000) },
      ],
    },
    {
      slug: 'turquoise-cliff-villa-demo',
      purpose: StayPurpose.SHORT_TERM_STAY,
      propertyType: StayPropertyType.VILLA,
      destinationId: antalya.id,
      countryCode: 'TR',
      city: 'Antalya',
      bedrooms: 4,
      bathrooms: 4,
      beds: 5,
      maxGuests: 8,
      areaSqm: 280,
      currency: 'USD',
      nightlyPriceMinor: BigInt(32000),
      coverImage: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&q=80',
      galleryImages: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&q=80'],
      titleEn: 'Turquoise Cliff Private Pool Villa',
      summaryEn: 'Panoramic sea-view villa with heated infinity pool, garden terrace, and private parking.',
      titleAr: 'فيلا خاصة بمسبح إنفينيتي مطلة على البحر',
      summaryAr: 'فيلا واسعة من 4 غرف نوم مع مسبح خاص وإطلالة بانورامية على المتوسط.',
      units: [
        { name: 'Entire 4-Bedroom Villa', roomCategory: 'Villa', roomSizeSqm: 280, bedConfig: '3 King + 2 Twin', maxAdults: 8, maxChildren: 2, mealPlan: 'ROOM_ONLY', priceMinor: BigInt(32000) },
      ],
    },
    {
      slug: 'dubai-marina-residence-rental-demo',
      purpose: StayPurpose.LONG_TERM_RENTAL,
      propertyType: StayPropertyType.APARTMENT,
      destinationId: dubai.id,
      countryCode: 'AE',
      city: 'Dubai',
      bedrooms: 2,
      bathrooms: 2,
      beds: 2,
      maxGuests: 4,
      areaSqm: 118,
      currency: 'USD',
      monthlyPriceMinor: BigInt(280000),
      coverImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80',
      galleryImages: [],
      titleEn: 'Marina Sky 2BR Furnished Residence',
      summaryEn: 'Modern furnished apartment for monthly stays with gym, pool, and direct metro access.',
      titleAr: 'شقة مفروشة غرفتين للإيجار الشهري - دبي مارينا',
      summaryAr: 'شقة عصرية مؤثثة بالكامل قريبة من المارينا والمواصلات.',
      units: [],
    },
    {
      slug: 'el-gouna-waterfront-villa-sale-demo',
      purpose: StayPurpose.PROPERTY_FOR_SALE,
      propertyType: StayPropertyType.VILLA,
      destinationId: hurghada.id,
      countryCode: 'EG',
      city: 'Hurghada',
      bedrooms: 3,
      bathrooms: 3,
      beds: 3,
      maxGuests: 6,
      areaSqm: 220,
      currency: 'USD',
      salePriceMinor: BigInt(49500000),
      coverImage: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80',
      galleryImages: [],
      titleEn: 'Red Sea Waterfront Villa (For Sale)',
      summaryEn: 'Turnkey 3-bedroom lagoon villa with private jetty — request viewing & floorplan.',
      titleAr: 'فيلا مطلة على اللاجون للبيع - البحر الأحمر',
      summaryAr: 'فيلا فاخرة 3 غرف نوم بمرسى خاص — احجز معاينة أو اطلب التفاصيل.',
      units: [],
    },
  ];

  for (const s of demoStays) {
    const created = await prisma.stayProperty.create({
      data: {
        slug: s.slug,
        purpose: s.purpose,
        propertyType: s.propertyType,
        destinationId: s.destinationId,
        countryCode: s.countryCode,
        city: s.city,
        bedrooms: s.bedrooms,
        bathrooms: s.bathrooms,
        beds: s.beds,
        maxGuests: s.maxGuests,
        areaSqm: s.areaSqm,
        currency: s.currency,
        nightlyPriceMinor: s.nightlyPriceMinor ?? null,
        monthlyPriceMinor: s.monthlyPriceMinor ?? null,
        salePriceMinor: s.salePriceMinor ?? null,
        coverImage: s.coverImage,
        galleryImages: s.galleryImages,
        amenities: ['High-Speed WiFi', 'Air Conditioning', 'Pool', 'Free Parking', 'Sea View'],
        safetyFeatures: ['Smoke Alarm', '24/7 Security / Gated'],
        houseRules: ['No smoking indoors', 'Check-in after 15:00'],
        instantConfirm: s.purpose === StayPurpose.SHORT_TERM_STAY,
        status: StayListingStatus.PUBLISHED,
        publishedAt: new Date(),
        translations: {
          create: [
            { locale: 'en', title: s.titleEn, summary: s.summaryEn, description: s.summaryEn },
            { locale: 'ar', title: s.titleAr, summary: s.summaryAr, description: s.summaryAr },
          ],
        },
      },
    });

    for (const u of s.units) {
      await prisma.stayUnit.create({
        data: {
          stayId: created.id,
          name: u.name,
          roomCategory: u.roomCategory,
          roomSizeSqm: u.roomSizeSqm,
          bedConfig: u.bedConfig,
          quantity: 4,
          maxGuests: u.maxAdults + u.maxChildren,
          maxAdults: u.maxAdults,
          maxChildren: u.maxChildren,
          mealPlan: u.mealPlan,
          amenities: ['Air Conditioning', 'High-Speed WiFi', 'Sea View'],
          photos: [s.coverImage],
          nightlyPriceMinor: u.priceMinor,
        },
      });
    }
  }

  console.log('Done! Clean demo catalog ready.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
