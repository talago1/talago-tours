import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import { LANGUAGES, type LanguageCode } from '@/lib/i18n';
import { resolveServerLanguage } from '@/lib/i18n.server';

export type ContentBlock = { id: string; heading: string; body: string; visible: boolean; kind: 'TEXT' | 'FAQ' };
export type LocalizedContentPage = { title: string; intro: string; blocks: ContentBlock[] };
export type ManagedContentPage = { slug: string; label: string; visible: boolean; translations: Partial<Record<LanguageCode, LocalizedContentPage>> };

const page = (slug: string, label: string, title: string, intro: string, blocks: Array<[string, string, ('TEXT' | 'FAQ')?]>): ManagedContentPage => ({
  slug,
  label,
  visible: true,
  translations: {
    en: {
      title,
      intro,
      blocks: blocks.map(([heading, body, kind], index) => ({
        id: `${slug}-${index + 1}`,
        heading,
        body,
        kind: kind || 'TEXT',
        visible: true,
      })),
    },
  },
});

export const DEFAULT_CONTENT_PAGES: ManagedContentPage[] = [
  page(
    'about',
    'About TALAGO',
    'A Trusted Marketplace for Egypt’s Greatest Experiences',
    'TALAGO connects international travellers directly with vetted independent excursion operators, certified dive masters, desert safari specialists, and private transport providers across Egypt.',
    [
      [
        'What is TALAGO?',
        'TALAGO is a specialized tourism technology platform and marketplace based in Egypt. Rather than owning every vehicle or vessel directly, we partner with reputable, licensed local tour operators across Hurghada, Sharm El Sheikh, Luxor, Cairo, and Marsa Alam to provide curated, high-standard day tours and adventures.',
      ],
      [
        'How We Vet Local Operators',
        'Every operator listed on TALAGO undergoes a thorough onboarding check: verification of commercial operating credentials, vessel sea-worthiness / vehicle road-worthiness, qualified guides, passenger liability insurance, and commitment to transparent pricing and customer service standards.',
      ],
      [
        'Marketplace Guarantee & Traveler Protection',
        'Booking through TALAGO means you enjoy clear multilingual support, transparent pricing with no hidden tourist markups, instant digital vouchers, and dedicated customer concierge assistance before, during, and after your trip.',
      ],
      [
        'Our Local Footprint & Purpose',
        'We are proud to champion Egypt’s local tourism community, empowering independent captains, Bedouin guides, and cultural historians with modern technology while ensuring visitors receive authentic, safe, and unforgettable Red Sea and Nile experiences.',
      ],
    ]
  ),

  page(
    'terms',
    'Terms of Service',
    'Global Platform Terms of Service',
    'Please read these Terms of Service carefully before browsing or booking Experiences, Stays, Transfers, or Local Services on the TALAGO global marketplace.',
    [
      [
        '1. Acceptance of Terms & Global Marketplace Role',
        'TALAGO operates as a global online marketplace connecting travelers with vetted third-party tour operators, accommodation hosts, transfer fleets, and local service providers worldwide. By accessing or booking through TALAGO, you agree to these Terms of Service.',
      ],
      [
        '2. Marketplace Intermediary & Fulfillment',
        'Unless explicitly marked as TALAGO-operated, experiences, accommodations, private transfers, and concierge services are fulfilled by independent verified suppliers. TALAGO provides discovery, secure checkout, digital vouchers, customer support, and dispute mediation.',
      ],
      [
        '3. Accuracy of Listings & Operational Adjustments',
        'Suppliers are responsible for maintaining accurate availability, pricing, amenities, and requirements. Minor schedule adjustments may occur due to local weather, aviation delays, or municipal regulations, in which case free rescheduling or a full refund is offered.',
      ],
      [
        '4. Intellectual Property & Acceptable Use',
        'All branding, software, UI design, photography, and editorial content on TALAGO are protected by intellectual property laws. Automated scraping, unauthorized framing, or commercial exploitation without written consent is prohibited.',
      ],
      [
        '5. User Accounts, Reviews & Conduct',
        'Travelers, suppliers, and affiliate partners warrant that account details and reviews are accurate and genuine. TALAGO may suspend accounts or remove fraudulent, abusive, or misleading content.',
      ],
      [
        '6. Limitation of Liability',
        'To the maximum extent permitted by applicable law, TALAGO is not liable for indirect or incidental damages arising from third-party supplier defaults, severe weather, or force majeure events, provided TALAGO has acted with reasonable care.',
      ],
      [
        '7. Governing Law & Contact',
        'These Terms are governed by applicable international commercial principles and local consumer protection laws where services are rendered. For legal inquiries, contact support@talago-tours.com.',
      ],
    ]
  ),

  page(
    'booking-terms',
    'Booking Terms',
    'Global Booking Terms & Conditions',
    'These Booking Terms govern every reservation across Experiences, Stays, Transfers, and Local Services on the TALAGO marketplace.',
    [
      [
        '1. Forming the Booking Contract',
        'Your reservation is confirmed once checkout is completed and a digital booking confirmation and QR boarding pass or voucher is issued.',
      ],
      [
        '2. Pricing, Inclusions & Local Taxes',
        'The total price displayed at checkout includes all explicitly listed inclusions. Optional add-ons, zone transfer fees, or local municipal/tourism taxes are itemized transparently before confirmation.',
      ],
      [
        '3. Pickups, Check-In & Meeting Logistics',
        'For experiences and transfers with pickup included, exact pickup windows are confirmed via WhatsApp, in-app chat, or email prior to departure. For stays, check-in/check-out times are specified on the property listing.',
      ],
      [
        '4. Guest Requirements & Participant Declarations',
        'Travelers are responsible for reviewing age limits, passport/visa requirements, luggage allowances, and health advisories before booking.',
      ],
      [
        '5. Weather & Force Majeure Cancellations',
        'If an activity or transfer is cancelled due to severe weather, airspace/harbor closures, or official restrictions, travelers are offered a free reschedule or a 100% refund.',
      ],
      [
        '6. Digital Boarding Passes & Vouchers',
        'No paper printouts are required. Present your mobile QR boarding pass or booking reference to your host, guide, or driver.',
      ],
    ]
  ),

  page(
    'cancellation',
    'Cancellation Policy',
    'Cancellation, Changes & Refund Policy',
    'We believe booking your holiday experiences should be transparent and stress-free. Here is our straightforward cancellation and refund policy.',
    [
      [
        '1. Free Cancellation Window',
        'Most TALAGO experiences offer free cancellation up to 24 hours before the scheduled departure time (unless a specific tour listing explicitly indicates a 48-hour or non-refundable window). Cancellations within this window receive a 100% full refund.',
      ],
      [
        '2. Late Cancellations (Within 24 Hours)',
        'Cancellations made less than 24 hours prior to departure are subject to a 50% cancellation fee to cover committed transport, permits, and crew allocations. The remaining 50% can be refunded or credited toward another experience.',
      ],
      [
        '3. No-Show Policy',
        'If a guest fails to appear at the confirmed pickup location at the scheduled time without prior notification, the booking is classified as a no-show. In this event, 100% of the tour fee is non-refundable because vehicle seats, park tickets, and meals have already been committed.',
      ],
      [
        '4. Deposit Bookings',
        'For bookings secured with a deposit: if cancelled within the free window, the deposit is refunded in full. If cancelled after the free window, the deposit is retained as the cancellation fee, and the remaining cash balance on arrival is voided with no further debt.',
      ],
      [
        '5. Rescheduling & Guest Count Changes',
        'Date changes and participant adjustments are free of charge if requested at least 24 hours in advance, subject to operator availability. Any price difference between dates or seasons will be adjusted accordingly.',
      ],
      [
        '6. Operator or Weather Cancellations',
        'In the rare event that a tour is cancelled by the operator or authorities (such as Red Sea coast guard closure for small craft): guests receive an immediate 100% refund, or complimentary transfer to an alternative date or activity.',
      ],
      [
        '7. Refund Processing Times',
        'Refunds are processed to the original payment method. International credit/debit cards typically reflect in 5 to 10 business days depending on your bank. Local Egyptian cards via Paymob / Fawry typically reflect within 3 to 5 business days.',
      ],
      [
        '8. How to Request a Cancellation or Refund',
        'To cancel or modify, message our concierge team on WhatsApp or submit a request via our Support page with your 6-character booking reference code.',
      ],
    ]
  ),

  page(
    'privacy',
    'Privacy Policy',
    'Privacy & Personal Data Protection',
    'TALAGO is committed to protecting the privacy, confidentiality, and security of all travellers and website visitors.',
    [
      [
        '1. Personal Information We Collect',
        'We collect only data necessary to fulfill your bookings and communications: guest full name, email address, WhatsApp/mobile telephone number, hotel / room accommodation details for pickup, language preference, and booking history.',
      ],
      [
        '2. Payment Data Security (PCI-DSS Compliance)',
        'We do NOT store or process your credit/debit card numbers or security CVV codes on our servers. All digital transactions are securely tokenized and handled directly by certified payment gateways (Paymob / Fawry) complying with PCI-DSS Level 1 standards.',
      ],
      [
        '3. How We Use Your Information',
        'Your data is used strictly to issue booking vouchers, coordinate hotel pickups, send departure updates via WhatsApp or email, provide concierge support, and comply with Egyptian tourism and tax regulations.',
      ],
      [
        '4. Information Sharing with Local Operators',
        'To ensure safe dispatch, we share necessary operational details (guest name, pickup hotel, group size, and dietary/accessibility notes) with the specific local licensed operator assigned to your tour. We never sell, rent, or trade your personal data to marketing third parties.',
      ],
      [
        '5. WhatsApp & Communication Consent',
        'By providing your phone number during checkout, you consent to receive critical booking updates, driver ETA alerts, and digital vouchers via WhatsApp or SMS. You may opt out of promotional messages at any time by replying STOP or contacting support.',
      ],
      [
        '6. Data Retention & Traveler Rights',
        'You have the right to request access to, correction of, or deletion of your personal data stored on TALAGO, subject to regulatory tax audit retention rules. To exercise your rights, email: tala.tour@outlook.com.',
      ],
    ]
  ),

  page(
    'cookies',
    'Cookie Policy',
    'Cookie Policy & Browsing Preferences',
    'This Cookie Policy explains how TALAGO uses cookies and browser storage technologies to provide a smooth, personalized experience.',
    [
      [
        '1. What Are Cookies?',
        'Cookies and local storage are small text files stored on your browser when you visit websites. They help the platform remember your currency preference, selected language, and active booking cart.',
      ],
      [
        '2. Essential Cookies',
        'These cookies are strictly necessary for the website to function. They keep your shopping cart intact across pages, maintain secure checkout sessions, and remember your selected language (e.g. English, German, Russian).',
      ],
      [
        '3. Preference & Analytics Cookies',
        'We use lightweight performance cookies to understand which tours and destinations are most popular, identify slow pages, and improve navigation. No personal identifying information is sold to advertising networks.',
      ],
      [
        '4. Managing Your Cookie Preferences',
        'You can choose to disable or block cookies through your browser settings (Chrome, Safari, Firefox, Edge). Please note that disabling essential cookies may impact checkout functionality and language persistence.',
      ],
    ]
  ),

  page(
    'payments-and-pricing',
    'Payment & Pricing',
    'Payment Methods, Pricing & Transparency',
    'At TALAGO, transparency is our core principle. Learn about how prices are calculated, currency conversion, taxes, and accepted payment options.',
    [
      [
        '1. Multi-Currency Display & Transparent Rates',
        'Tours on TALAGO are denominated in USD or EGP as primary reference currencies and dynamically displayed in EUR, GBP, PLN, CHF, and other major currencies using current exchange rates. The final charge amount in your selected checkout currency is displayed clearly before you submit payment.',
      ],
      [
        '2. Deposit & Pay-on-Arrival Options',
        'Many experiences allow you to book with a modest online deposit (e.g. 15% to 30%), paying the remaining balance in cash (EUR, USD, GBP, or EGP) directly to your guide or driver on the day of departure. This gives you financial flexibility and peace of mind.',
      ],
      [
        '3. Pickup Zone Surcharges',
        'Standard hotel pickup within the main resort area (e.g. central Hurghada or central Sharm) is typically included. For outlying resorts (such as El Gouna, Makadi Bay, Sahl Hasheesh, Soma Bay, or Safaga), reasonable transfer surcharges set by operators are clearly shown during checkout before payment.',
      ],
      [
        '4. National Park & Environmental Fees',
        'Certain protected natural reserves (such as Ras Mohammed National Park or Giftun Island Marine Park) require government conservation entrance fees. Where applicable, our listings clearly specify whether park fees are included or payable in cash at the marina gate.',
      ],
      [
        '5. Accepted Payment Methods',
        'We accept major international credit and debit cards (Visa, Mastercard), local Egyptian debit/Meeza cards, and digital wallets through our licensed payment partner Paymob. All online payments are protected with 3D-Secure authentication.',
      ],
    ]
  ),

  page(
    'faq',
    'FAQ',
    'Frequently Asked Questions',
    'Clear answers about booking Experiences, Stays, Transfers, and Local Services worldwide on TALAGO.',
    [
      [
        'How do pickups and transfers work?',
        'For experiences and airport transfers with pickup included, your driver or guide meets you at your hotel lobby, airport arrivals hall, or designated meeting point. Exact pickup details are confirmed via WhatsApp, in-app chat, and email.',
        'FAQ',
      ],
      [
        'Do I need to print my ticket or boarding pass?',
        'No printing is necessary. TALAGO is 100% digital — simply present your mobile QR boarding pass or add your booking directly to Apple/Google Calendar.',
        'FAQ',
      ],
      [
        'Can I cancel or reschedule if my plans change?',
        'Yes. Most listings feature free cancellation up to 24 hours before departure or check-in. You can manage your booking, update hotel pickup details, or request cancellation from your booking page.',
        'FAQ',
      ],
      [
        'What currencies and payment methods are supported?',
        'You can browse in multiple global currencies (USD, EUR, GBP, EGP, PLN, RUB, and more) and pay online by card, reserve with a deposit, or choose Pay on Arrival where supported.',
        'FAQ',
      ],
      [
        'How can hotels, tour operators, and drivers list on TALAGO?',
        'Visit our Supplier & Host Portal (/supplier) to create a business profile, undergo verification, and publish Experiences, Stays, Transfers, or Local Services globally.',
        'FAQ',
      ],
      [
        'Does TALAGO offer a Travel Agent & Affiliate Program?',
        'Yes! Travel agents, concierges, and creators can register in our Affiliate Hub (/affiliate) to get unique referral links and earn commissions on every confirmed booking.',
        'FAQ',
      ],
    ]
  ),

  page(
    'safety-policies',
    'Safety Policies',
    'Global Safety & Quality Standards',
    'Traveler safety and service reliability are core requirements for every supplier operating on TALAGO worldwide.',
    [
      [
        '1. Supplier Verification & Licensing',
        'All tour operators, accommodation hosts, transfer fleets, and service providers must hold valid local operating permits, commercial registrations, and passenger or guest liability coverage.',
      ],
      [
        '2. Marine, Adventure & Fleet Standards',
        'Vessels, off-road vehicles, and transfer fleets must carry certified safety gear, life jackets, first-aid kits, and maintain regular mechanical inspections.',
      ],
      [
        '3. Stay & Accommodation Hygiene Standards',
        'Partner hotels, villas, and apartments commit to verified cleanliness, accurate amenity disclosures, secure check-in procedures, and 24/7 emergency contact availability.',
      ],
      [
        '4. Health, Age & Accessibility Transparency',
        'Every listing clearly discloses fitness requirements, age minimums, and accessibility details before checkout so travelers can book with confidence.',
      ],
    ]
  ),

  page(
    'concierge-help',
    'Concierge Help',
    '24/7 Global Concierge & Trip Planning',
    'Need help coordinating multi-city itineraries, group transfers, private charters, or custom stays? Our multilingual concierge team is ready to assist.',
    [
      [
        'Tailored Multi-Vertical Itineraries',
        'Combine stays, airport transfers, guided tours, and VIP local services into one seamless trip across any destination on TALAGO.',
      ],
      [
        'Private Groups & Corporate Retreats',
        'Planning a family reunion, VIP celebration, or corporate retreat? Our team coordinates private yachts, boutique villa buyouts, and dedicated fleet logistics.',
      ],
      [
        'Direct Concierge Channels',
        'Reach us anytime via Live Chat, WhatsApp, or the Support page in 8 languages.',
      ],
    ]
  ),

  page(
    'partner-terms',
    'Partner Terms',
    'Global Supplier & Host Agreement',
    'Terms and operational standards governing tour operators, accommodation hosts, transfer fleets, and service providers on the TALAGO marketplace.',
    [
      [
        '1. Supplier Onboarding & Verification',
        'Suppliers must provide accurate business details, hold all required local licenses and insurance, and complete TALAGO verification before publishing live inventory.',
      ],
      [
        '2. Fulfillment & Accuracy Commitments',
        'Suppliers agree to honor confirmed bookings, maintain accurate calendars and pricing, and deliver services matching the published listing description and inclusions.',
      ],
      [
        '3. Platform Commission & Payout Schedule',
        'TALAGO processes customer payments and remits supplier net earnings after deducting the agreed platform fee, subject to the configured payout hold window following service completion.',
      ],
      [
        '4. Guest Safety & Environmental Compliance',
        'Suppliers must comply with all local safety regulations, fair labor standards, and environmental conservation rules in their operating destination.',
      ],
    ]
  ),

  page(
    'affiliate-terms',
    'Affiliate Terms',
    'Travel Agent & Affiliate Program Terms',
    'Rules and commission structure governing travel agents, content creators, and referral partners promoting TALAGO worldwide.',
    [
      [
        '1. Enrollment & Referral Attribution',
        'Approved affiliates receive a unique referral code (?ref=CODE) with a 30-day attribution window. Confirmed, non-cancelled bookings attributed to your link earn the configured commission rate.',
      ],
      [
        '2. Eligible Verticals & Commission Calculation',
        'Commissions apply across Experiences, Stays, Transfers, and Local Services based on net booking value (excluding taxes or refunded amounts).',
      ],
      [
        '3. Payouts & Thresholds',
        'Approved commissions become eligible for withdrawal after trip completion and the standard verification hold window via Bank Transfer, Wise, or PayPal.',
      ],
      [
        '4. Brand & Advertising Guidelines',
        'Affiliates may not bid on TALAGO brand keywords in paid search or misrepresent themselves as official TALAGO employees without prior written approval.',
      ],
    ]
  ),
];

function normalise(pages: unknown): ManagedContentPage[] {
  if (!Array.isArray(pages)) return DEFAULT_CONTENT_PAGES;

  const mapBySlug = new Map<string, ManagedContentPage>();
  for (const def of DEFAULT_CONTENT_PAGES) {
    mapBySlug.set(def.slug, { ...def });
  }

  for (const raw of pages) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const slug = typeof item.slug === 'string' ? item.slug.trim() : '';
    if (!slug) continue;

    const fallback = mapBySlug.get(slug) || {
      slug,
      label: typeof item.label === 'string' ? item.label : slug,
      visible: true,
      translations: { en: { title: '', intro: '', blocks: [] } },
    };

    const rawTranslations = (item.translations && typeof item.translations === 'object')
      ? item.translations as Record<string, unknown>
      : {};

    const cleanBlockList = (blocks: unknown[]): ContentBlock[] => {
      return blocks.map((b, idx) => {
        const blk = (b && typeof b === 'object') ? b as Record<string, unknown> : {};
        return {
          id: typeof blk.id === 'string' && blk.id ? blk.id : `${slug}-${Date.now()}-${idx}`,
          heading: typeof blk.heading === 'string' ? blk.heading : '',
          body: typeof blk.body === 'string' ? blk.body : '',
          visible: blk.visible !== false,
          kind: blk.kind === 'FAQ' ? 'FAQ' : 'TEXT',
        };
      });
    };

    const cleanTranslations: Partial<Record<LanguageCode, LocalizedContentPage>> = {};

    // 1. English (primary)
    const rawEn = (rawTranslations.en && typeof rawTranslations.en === 'object')
      ? rawTranslations.en as Record<string, unknown>
      : null;

    const enTitle = typeof rawEn?.title === 'string' ? rawEn.title : (typeof item.title === 'string' ? item.title : fallback.translations.en?.title || '');
    const enIntro = typeof rawEn?.intro === 'string' ? rawEn.intro : (typeof item.intro === 'string' ? item.intro : fallback.translations.en?.intro || '');
    const enBlocksRaw = Array.isArray(rawEn?.blocks) ? rawEn.blocks : (Array.isArray(item.blocks) ? item.blocks : fallback.translations.en?.blocks || []);

    cleanTranslations.en = {
      title: enTitle,
      intro: enIntro,
      blocks: cleanBlockList(enBlocksRaw),
    };

    // 2. Other languages — only store if provided, do NOT inject English clones
    for (const lang of LANGUAGES) {
      if (lang === 'en') continue;
      const rawLang = (rawTranslations[lang] && typeof rawTranslations[lang] === 'object')
        ? rawTranslations[lang] as Record<string, unknown>
        : null;

      if (!rawLang) continue;

      cleanTranslations[lang] = {
        title: typeof rawLang.title === 'string' ? rawLang.title : '',
        intro: typeof rawLang.intro === 'string' ? rawLang.intro : '',
        blocks: Array.isArray(rawLang.blocks) ? cleanBlockList(rawLang.blocks) : [],
      };
    }

    mapBySlug.set(slug, {
      slug,
      label: typeof item.label === 'string' && item.label ? item.label : fallback.label,
      visible: item.visible !== false,
      translations: cleanTranslations,
    });
  }

  return Array.from(mapBySlug.values());
}

const getCachedManagedContentPages = unstable_cache(
  async (): Promise<ManagedContentPage[]> => {
    const record = await prisma.systemSetting.findUnique({ where: { key: 'content_pages' } });
    return record ? normalise(parseSettingValue(record.value, DEFAULT_CONTENT_PAGES)) : DEFAULT_CONTENT_PAGES;
  },
  ['managed-content-pages'],
  { revalidate: 300, tags: ['content-pages'] }
);

export async function getManagedContentPages(): Promise<ManagedContentPage[]> {
  return getCachedManagedContentPages();
}

export async function getManagedContentPage(
  slug: string,
  language: LanguageCode = resolveServerLanguage(),
): Promise<ManagedContentPage & LocalizedContentPage> {
  const pages = await getManagedContentPages();
  const page = pages.find((item) => item.slug === slug) || DEFAULT_CONTENT_PAGES[0];
  const english = page.translations.en || { title: page.label, intro: '', blocks: [] };

  if (language === 'en') {
    return { ...page, ...english };
  }

  const localized = page.translations[language];
  if (!localized) {
    // Untranslated language cleanly falls back to English
    return { ...page, ...english };
  }

  return {
    ...page,
    title: localized.title?.trim() ? localized.title : english.title,
    intro: localized.intro?.trim() ? localized.intro : english.intro,
    blocks: localized.blocks && localized.blocks.length > 0 ? localized.blocks : english.blocks,
  };
}

export async function saveManagedContentPages(pages: ManagedContentPage[]) {
  return prisma.systemSetting.upsert({
    where: { key: 'content_pages' },
    create: { key: 'content_pages', value: serializeSettingValue(pages) },
    update: { value: serializeSettingValue(pages) },
  });
}
