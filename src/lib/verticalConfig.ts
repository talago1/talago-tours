import type { ListingVertical, PrimaryTourStep, TourEditorSectionId } from '@/types/tourEditor';
import { PRIMARY_TOUR_STEPS } from '@/types/tourEditor';

export const STAY_AMENITY_GROUPS: { group: string; items: { id: string; label: string }[] }[] = [
  {
    group: 'Essentials',
    items: [
      { id: 'wifi', label: 'High-Speed Wi-Fi' },
      { id: 'ac', label: 'Air Conditioning' },
      { id: 'heating', label: 'Heating' },
      { id: 'washer', label: 'Washer' },
      { id: 'workspace', label: 'Dedicated Workspace' },
      { id: 'tv', label: 'Smart TV' },
    ],
  },
  {
    group: 'Kitchen & Dining',
    items: [
      { id: 'kitchen', label: 'Full Kitchen' },
      { id: 'coffee', label: 'Coffee Maker' },
      { id: 'fridge', label: 'Refrigerator' },
      { id: 'dishwasher', label: 'Dishwasher' },
    ],
  },
  {
    group: 'Outdoor & Leisure',
    items: [
      { id: 'private_pool', label: 'Private Pool' },
      { id: 'shared_pool', label: 'Shared Pool' },
      { id: 'beachfront', label: 'Beachfront / Sea Access' },
      { id: 'balcony', label: 'Balcony / Terrace' },
      { id: 'bbq', label: 'BBQ Grill' },
      { id: 'gym', label: 'Gym / Fitness' },
    ],
  },
  {
    group: 'Parking & Security',
    items: [
      { id: 'free_parking', label: 'Free Parking' },
      { id: 'smart_lock', label: 'Smart Lock / Self Check-in' },
      { id: 'security_24_7', label: '24/7 Security / Gate' },
      { id: 'smoke_alarm', label: 'Smoke & CO Alarm' },
    ],
  },
];

export const TRANSFER_PERKS: { id: string; label: string }[] = [
  { id: 'flight_tracking', label: 'Live Flight Tracking & Delay Wait' },
  { id: 'meet_greet', label: 'Meet & Greet Name Sign' },
  { id: 'ac', label: 'Air-Conditioned Vehicle' },
  { id: 'wifi', label: 'In-Car Wi-Fi' },
  { id: 'water', label: 'Complimentary Bottled Water' },
  { id: 'child_seat', label: 'Child / Booster Seat Available' },
];

export const STAY_PROPERTY_TYPES = [
  'Villa',
  'Apartment',
  'Boutique Hotel',
  'Resort Suite',
  'Chalet',
  'Loft',
  'Guesthouse',
];

export const TRANSFER_VEHICLE_CLASSES = [
  'Economy Sedan',
  'Comfort SUV',
  'VIP Van (Mercedes V-Class)',
  'Minibus (Up to 14 Pax)',
  'Luxury Limousine',
  'Private Speedboat Transfer',
];

export const SERVICE_CATEGORIES = [
  'Private Photographer',
  'VIP Concierge',
  'Private Chef',
  'Equipment Rental',
  'Babysitting / Nanny',
  'Business Interpreter',
  'In-Villa Spa & Wellness',
];

export interface VerticalLabels {
  priceLabel: string;
  priceHint: string;
  capacityLabel: string;
  durationLabel: string;
  entityNoun: string;
}

export function getVerticalLabels(vertical: ListingVertical = 'EXPERIENCE'): VerticalLabels {
  switch (vertical) {
    case 'STAY':
      return {
        priceLabel: 'Nightly Base Rate (USD) *',
        priceHint: 'Base price per night before cleaning fee or discounts',
        capacityLabel: 'Max Guests',
        durationLabel: 'Min Stay (Nights)',
        entityNoun: 'Stay / Property',
      };
    case 'TRANSFER':
      return {
        priceLabel: 'One-Way Vehicle Rate (USD) *',
        priceHint: 'Flat vehicle price for a single one-way trip',
        capacityLabel: 'Max Passengers',
        durationLabel: 'Est. Transit (Hours)',
        entityNoun: 'Transfer / Ride',
      };
    case 'SERVICE':
      return {
        priceLabel: 'Base Service Rate (USD) *',
        priceHint: 'Price per session, hour, or package',
        capacityLabel: 'Max Clients',
        durationLabel: 'Included Hours',
        entityNoun: 'Local Service',
      };
    default:
      return {
        priceLabel: 'Adult Price (USD) *',
        priceHint: 'Standard per-adult ticket price',
        capacityLabel: 'Max Capacity',
        durationLabel: 'Duration (Hours)',
        entityNoun: 'Experience / Tour',
      };
  }
}

export function getVerticalSteps(vertical: ListingVertical = 'EXPERIENCE'): PrimaryTourStep[] {
  if (vertical === 'STAY') {
    return [
      {
        stepNumber: 1,
        id: 'step-basics',
        title: '1. Property Identity & Location',
        shortLabel: 'Property & Location',
        description: 'Property type, rooms, beds, destination, and address',
        sectionIds: ['basic-info', 'destination-location', 'operator'],
      },
      {
        stepNumber: 2,
        id: 'step-program',
        title: '2. Amenities & Facilities',
        shortLabel: 'Amenities',
        description: 'Wi-Fi, pool, kitchen, parking, and property highlights',
        sectionIds: ['activities'],
      },
      {
        stepNumber: 3,
        id: 'step-rules',
        title: '3. House Rules & Check-in',
        shortLabel: 'House Rules',
        description: 'Check-in/out times, pet & smoking rules, safety & FAQs',
        sectionIds: ['important-info', 'accessibility', 'safety', 'faqs'],
      },
      {
        stepNumber: 4,
        id: 'step-pricing',
        title: '4. Nightly Pricing & Fees',
        shortLabel: 'Nightly Pricing',
        description: 'Nightly rate, cleaning fee, weekly/monthly discounts, deposits',
        sectionIds: ['pricing', 'addons'],
      },
      {
        stepNumber: 5,
        id: 'step-logistics',
        title: '5. Stay Capacity & Calendar',
        shortLabel: 'Stay Limits',
        description: 'Max guests, min/max nights, and availability rules',
        sectionIds: ['availability'],
      },
      {
        stepNumber: 6,
        id: 'step-media',
        title: '6. Property Photos & Media',
        shortLabel: 'Photos & Media',
        description: 'Cover photo, rooms gallery, and video tour',
        sectionIds: ['media'],
      },
      {
        stepNumber: 7,
        id: 'step-policies-seo',
        title: '7. Cancellation, i18n & SEO',
        shortLabel: 'Policies & SEO',
        description: 'Cancellation policy, guest questions, and multi-language SEO',
        sectionIds: ['cancellation', 'booking-questions', 'seo'],
      },
      {
        stepNumber: 8,
        id: 'step-review',
        title: '8. Review & Publish Stay',
        shortLabel: 'Review & Publish',
        description: 'Completeness check and publish status',
        sectionIds: ['completeness', 'publishing', 'advanced'],
      },
    ];
  }

  if (vertical === 'TRANSFER') {
    return [
      {
        stepNumber: 1,
        id: 'step-basics',
        title: '1. Route & Vehicle Identity',
        shortLabel: 'Route & Vehicle',
        description: 'Vehicle class, origin airport/city, destination, and luggage limits',
        sectionIds: ['basic-info', 'destination-location', 'operator'],
      },
      {
        stepNumber: 2,
        id: 'step-program',
        title: '2. Included Transfer Perks',
        shortLabel: 'Transfer Perks',
        description: 'Flight tracking, meet & greet, free wait time, inclusions',
        sectionIds: ['inclusions', 'exclusions'],
      },
      {
        stepNumber: 3,
        id: 'step-rules',
        title: '3. Luggage & Wait Policies',
        shortLabel: 'Policies & FAQs',
        description: 'Wait time policy, child seats, and traveler instructions',
        sectionIds: ['important-info', 'safety', 'faqs'],
      },
      {
        stepNumber: 4,
        id: 'step-pricing',
        title: '4. One-Way & Round-Trip Pricing',
        shortLabel: 'Transfer Pricing',
        description: 'Flat vehicle rates, round-trip discount, and extras',
        sectionIds: ['pricing', 'addons'],
      },
      {
        stepNumber: 5,
        id: 'step-logistics',
        title: '5. Fleet & Cutoff Window',
        shortLabel: 'Fleet & Timing',
        description: 'Max passengers, advance booking cutoff, vehicle notes',
        sectionIds: ['availability', 'transportation'],
      },
      {
        stepNumber: 6,
        id: 'step-media',
        title: '6. Vehicle Photos',
        shortLabel: 'Photos & Media',
        description: 'Exterior, interior, and luggage space photos',
        sectionIds: ['media'],
      },
      {
        stepNumber: 7,
        id: 'step-policies-seo',
        title: '7. Cancellation, i18n & SEO',
        shortLabel: 'Policies & SEO',
        description: 'Cancellation rules, flight number questions, and SEO',
        sectionIds: ['cancellation', 'booking-questions', 'seo'],
      },
      {
        stepNumber: 8,
        id: 'step-review',
        title: '8. Review & Publish Transfer',
        shortLabel: 'Review & Publish',
        description: 'Final review and publish toggle',
        sectionIds: ['completeness', 'publishing', 'advanced'],
      },
    ];
  }

  if (vertical === 'SERVICE') {
    return [
      {
        stepNumber: 1,
        id: 'step-basics',
        title: '1. Service Identity & Coverage',
        shortLabel: 'Service & Area',
        description: 'Service category, billing model, deliverables, and city',
        sectionIds: ['basic-info', 'destination-location', 'operator'],
      },
      {
        stepNumber: 2,
        id: 'step-program',
        title: '2. Scope & Deliverables',
        shortLabel: 'Deliverables',
        description: 'What is included, excluded, and client deliverables',
        sectionIds: ['inclusions', 'exclusions', 'activities'],
      },
      {
        stepNumber: 3,
        id: 'step-rules',
        title: '3. Service Requirements & FAQs',
        shortLabel: 'Rules & FAQs',
        description: 'Client prep, lead time, and frequently asked questions',
        sectionIds: ['important-info', 'requirements', 'faqs'],
      },
      {
        stepNumber: 4,
        id: 'step-pricing',
        title: '4. Service Rates & Add-ons',
        shortLabel: 'Service Pricing',
        description: 'Base rate per unit/hour and optional upgrades',
        sectionIds: ['pricing', 'addons'],
      },
      {
        stepNumber: 5,
        id: 'step-logistics',
        title: '5. Availability & Cutoff',
        shortLabel: 'Availability',
        description: 'Daily capacity and advance notice window',
        sectionIds: ['availability', 'schedule'],
      },
      {
        stepNumber: 6,
        id: 'step-media',
        title: '6. Portfolio & Media',
        shortLabel: 'Photos & Media',
        description: 'Cover photo and portfolio gallery',
        sectionIds: ['media'],
      },
      {
        stepNumber: 7,
        id: 'step-policies-seo',
        title: '7. Cancellation, Briefs & SEO',
        shortLabel: 'Policies & SEO',
        description: 'Custom client brief questions and SEO',
        sectionIds: ['cancellation', 'booking-questions', 'seo'],
      },
      {
        stepNumber: 8,
        id: 'step-review',
        title: '8. Review & Publish Service',
        shortLabel: 'Review & Publish',
        description: 'Final review and publish toggle',
        sectionIds: ['completeness', 'publishing', 'advanced'],
      },
    ];
  }

  return PRIMARY_TOUR_STEPS;
}

export function isSectionRelevantForVertical(
  sectionId: TourEditorSectionId,
  vertical: ListingVertical = 'EXPERIENCE'
): boolean {
  const steps = getVerticalSteps(vertical);
  return steps.some((s) => s.sectionIds.includes(sectionId));
}
