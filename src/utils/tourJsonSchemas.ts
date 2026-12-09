import { z } from 'zod';

// Safe UUID generator helper for environments where crypto.randomUUID might not be available
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// ---------------------------------------------------------------------------
// Itinerary Step Schema (v2 — additive, all new fields optional)
// ---------------------------------------------------------------------------
export const ItineraryStepSchema = z.object({
  id: z.string().default(() => generateUUID()),
  timeTag: z.string().catch('').default(''),
  activity: z.string().catch('').default(''),
  inclusions: z.string().catch('').default(''),
  time: z.string().optional(),
  title: z.union([z.string(), z.record(z.string(), z.string()), z.any()]).optional(),
  iconToken: z.string().optional(),
  // v2 additions
  description: z.record(z.string(), z.string()).optional(),
  durationMinutes: z.number().nonnegative().optional(),
  location: z.string().catch('').optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  pointType: z
    .enum(['DEPARTURE', 'STOP', 'ACTIVITY', 'MEAL', 'ARRIVAL', 'TRANSFER'])
    .optional(),
  _v: z.number().optional(),
  // legacy fields
  checklist: z.array(z.string()).catch([]).default([]),
}).passthrough();

export type ItineraryStep = z.infer<typeof ItineraryStepSchema>;

export function safeParseItinerary(value: unknown): ItineraryStep[] {
  if (!value || !Array.isArray(value)) {
    return [];
  }
  const parsed = z.array(ItineraryStepSchema).safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Seeded Review Schema
// ---------------------------------------------------------------------------
export const SeededReviewSchema = z.object({
  id: z.string().optional(),
  customerName: z.string().catch('Verified Guest'),
  rating: z.number().catch(5),
  comment: z.string().catch(''),
  status: z.string().catch('APPROVED'),
  createdAt: z.string().optional(),
});

export type SeededReview = z.infer<typeof SeededReviewSchema>;

export function safeParseReviews(value: unknown): SeededReview[] {
  if (!value || !Array.isArray(value)) {
    return [];
  }
  const parsed = z.array(SeededReviewSchema).safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Tour Translation Schema
// Covers all fields defined in LocalizedTourContent (UnifiedTourEditor / tourEditor.ts)
// Uses .passthrough() so unknown extra fields do not fail validation.
// ---------------------------------------------------------------------------
export const TourTranslationSchema = z.object({
  title: z.string().catch(''),
  shortTitle: z.string().catch('').optional(),
  description: z.string().catch(''),
  cancellationPolicies: z.array(z.string()).catch([]).optional(),
  highlights: z.array(z.string()).catch([]).optional(),
  inclusions: z.array(z.string()).catch([]).optional(),
  exclusions: z.array(z.string()).catch([]).optional(),
  cardExcerpt: z.string().catch('').optional(),
  whatToBring: z.string().catch('').optional(),
  importantInfo: z.string().catch('').optional(),
  pickupDescription: z.string().catch('').optional(),
  cancellationPolicy: z.string().catch('').optional(),
  meetingPointInstructions: z.string().catch('').optional(),
  meetingPointLandmark: z.string().catch('').optional(),
  safetyGuidelines: z.array(z.string()).catch([]).optional(),
  requirements: z.string().catch('').optional(),
  accessibilityNotes: z.string().catch('').optional(),
  mobilityNotes: z.string().catch('').optional(),
  seoTitle: z.string().catch('').optional(),
  seoDescription: z.string().catch('').optional(),
  faqItems: z.array(z.object({
    question: z.string().default(''),
    answer: z.string().default(''),
  })).catch([]).optional(),
  itinerary: z.array(z.object({
    timeTag: z.string().optional(),
    title: z.string().default(''),
    description: z.string().default(''),
  })).catch([]).optional(),
  keyActivityDetails: z.array(z.object({
    id: z.string().default(''),
    title: z.string().default(''),
    value: z.string().default(''),
    description: z.string().optional(),
    icon: z.string().optional(),
  })).catch([]).optional(),
  bookingQuestions: z.array(z.object({
    id: z.string(),
    question: z.string(),
    options: z.array(z.string()).optional(),
  })).catch([]).optional(),
  routeStops: z.array(z.object({
    name: z.string().default(''),
    description: z.string().optional(),
  })).catch([]).optional(),
  assignedServices: z.array(z.string()).catch([]).optional(),
  hasGuide: z.boolean().catch(false).optional(),
  guideLanguages: z.array(z.string()).catch([]).optional(),
}).passthrough();

export type TourTranslation = z.infer<typeof TourTranslationSchema>;

export const TourTranslationsRecordSchema = z.record(z.string(), TourTranslationSchema);

export function safeParseTranslations(value: unknown): Record<string, TourTranslation> {
  if (!value || typeof value !== 'object') {
    return {};
  }
  const parsed = TourTranslationsRecordSchema.safeParse(value);
  if (parsed.success) {
    return parsed.data;
  }
  return {};
}

// ---------------------------------------------------------------------------
// Tour Addon Schema
// Matches TourAddon in src/types/tourBuilder.ts and tourEditor.ts
// ---------------------------------------------------------------------------
export const TourAddonSchema = z.object({
  id: z.string().default(() => generateUUID()),
  price: z.number().nonnegative(),
  priceType: z.enum(['per_person', 'flat']).default('per_person'),
  enabled: z.boolean().default(true),
  labels: z.record(z.string(), z.string()).catch({}),
  descriptions: z.record(z.string(), z.string()).catch({}),
}).passthrough();

export type TourAddon = z.infer<typeof TourAddonSchema>;

export function safeParseTourAddons(value: unknown): TourAddon[] {
  if (!value || !Array.isArray(value)) return [];
  const parsed = z.array(TourAddonSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

// ---------------------------------------------------------------------------
// Route Point Schema
// ---------------------------------------------------------------------------
export const RoutePointSchema = z.object({
  id: z.string().default(() => generateUUID()),
  name: z.string().catch(''),
  description: z.string().catch('').optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  durationMinutes: z.number().nonnegative().optional(),
  order: z.number().int().nonnegative(),
}).passthrough();

export type RoutePoint = z.infer<typeof RoutePointSchema>;

export function safeParseRoutePoints(value: unknown): RoutePoint[] {
  if (!value || !Array.isArray(value)) return [];
  const parsed = z.array(RoutePointSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

// ---------------------------------------------------------------------------
// Booking Question Schema
// ---------------------------------------------------------------------------
export const BookingQuestionSchema = z.object({
  id: z.string().default(() => generateUUID()),
  question: z.string().min(1),
  type: z.enum(['text', 'select', 'checkbox', 'date', 'phone']).default('text'),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(),
}).passthrough();

export type BookingQuestion = z.infer<typeof BookingQuestionSchema>;

export function safeParseBookingQuestions(value: unknown): BookingQuestion[] {
  if (!value || !Array.isArray(value)) return [];
  const parsed = z.array(BookingQuestionSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

// ---------------------------------------------------------------------------
// Meeting Point Schema
// ---------------------------------------------------------------------------
export const MeetingPointSchema = z.object({
  name: z.string().catch(''),
  address: z.string().catch('').optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  instructions: z.string().catch('').optional(),
  googleMapsUrl: z.string().optional(),
}).passthrough();

export type MeetingPoint = z.infer<typeof MeetingPointSchema>;

// ---------------------------------------------------------------------------
// Pickup Option Schema
// ---------------------------------------------------------------------------
export const PickupOptionSchema = z.object({
  id: z.string().default(() => generateUUID()),
  type: z.enum(['HOTEL', 'AIRPORT', 'PORT', 'CUSTOM', 'NONE']).default('HOTEL'),
  label: z.string().catch(''),
  description: z.string().catch('').optional(),
  additionalFee: z.number().nonnegative().optional(),
  enabled: z.boolean().default(true),
}).passthrough();

export type PickupOption = z.infer<typeof PickupOptionSchema>;

export function safeParsePickupOptions(value: unknown): PickupOption[] {
  if (!value || !Array.isArray(value)) return [];
  const parsed = z.array(PickupOptionSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}

// ---------------------------------------------------------------------------
// TourAvailability Schema (Phase 6)
// Mirrors the Prisma model TourAvailability.
// ---------------------------------------------------------------------------
export const AvailabilityStatusEnum = z.enum([
  'AVAILABLE',
  'SOLD_OUT',
  'CLOSED',
  'WEATHER_CANCELLED',
  'PRIVATE_EVENT',
  'BLACKOUT',
]);
export type AvailabilityStatusType = z.infer<typeof AvailabilityStatusEnum>;

export const TourAvailabilitySchema = z.object({
  id: z.string().optional(),
  tourId: z.string(),
  /** ISO date string (YYYY-MM-DD) */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  status: AvailabilityStatusEnum.default('AVAILABLE'),
  capacityOverride: z.number().int().nonnegative().nullable().optional(),
  adultPriceOverride: z.number().nonnegative().nullable().optional(),
  childPriceOverride: z.number().nonnegative().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export type TourAvailabilityEntry = z.infer<typeof TourAvailabilitySchema>;

// ---------------------------------------------------------------------------
// TourScheduleRule Schema (Phase 6)
// Mirrors the Prisma model TourScheduleRule.
// ---------------------------------------------------------------------------
export const TourScheduleRuleSchema = z.object({
  id: z.string().optional(),
  tourId: z.string(),
  /** ISO 1=Mon … 7=Sun, null = all days */
  dayOfWeek: z.number().int().min(1).max(7).nullable().optional(),
  isBlackout: z.boolean().default(false),
  validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  /** HH:mm */
  departureTime: z.string().optional().nullable(),
  notes: z.string().nullable().optional(),
});

export type TourScheduleRuleEntry = z.infer<typeof TourScheduleRuleSchema>;

// ---------------------------------------------------------------------------
// Cover Image Asset & Storage Reference Validation
// ---------------------------------------------------------------------------
export function isValidCoverImage(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined' || trimmed.startsWith('[object')) {
    return false;
  }
  // Must be a valid absolute HTTP(S) URL or relative media path
  const isHttpUrl = /^https?:\/\/[^\s$.?#].[^\s]*$/i.test(trimmed);
  const isRelativeMediaPath = /^\/(?:images|uploads|media|storage)\/[^\s]+$/i.test(trimmed);
  if (!isHttpUrl && !isRelativeMediaPath) {
    return false;
  }
  // Check image extension or storage endpoint pattern
  const hasImageExt = /\.(jpe?g|png|webp|avif|gif|svg)(\?.*)?$/i.test(trimmed);
  const isStorageReference = /(?:supabase\.co\/storage\/v1\/object\/public|talago-(?:tour-)?media|\/storage\/|\/media\/)/i.test(trimmed);
  return hasImageExt || isStorageReference;
}

// ---------------------------------------------------------------------------
// S2 Per-Type Listing Specs (zod-validated)
// ---------------------------------------------------------------------------

export const ExperienceSpecSchema = z.object({
  experienceType: z.enum(['TRIP', 'TOUR', 'TRANSFER', 'SERVICE']),
  meetingPointNote: z.string().optional(),
  durationMinutes: z.number().int().positive().optional(),
});

export const TransferSpecSchema = z.object({
  experienceType: z.literal('TRANSFER'),
  origin: z.string().min(1),
  destination: z.string().min(1),
  vehicleClass: z.string().min(1),
  roundTripSupported: z.boolean().default(true),
  maxPassengers: z.number().int().positive(),
});

export const ServiceSpecSchema = z.object({
  experienceType: z.literal('SERVICE'),
  pricingUnit: z.enum(['SESSION', 'UNIT', 'HOUR']).default('SESSION'),
});

export const StaySpecSchema = z.object({
  stayType: z.string().min(1),
  checkInTime: z.string().default('15:00'),
  checkOutTime: z.string().default('11:00'),
  minNights: z.number().int().positive().default(1),
  maxNights: z.number().int().positive().default(90),
  cleaningFeeMinor: z.number().int().nonnegative().default(0),
});

export function validateListingVerticalSpec(
  vertical: 'EXPERIENCE' | 'STAY',
  spec: unknown
) {
  if (vertical === 'STAY') return StaySpecSchema.safeParse(spec);
  const obj = (spec || {}) as Record<string, unknown>;
  if (obj.experienceType === 'TRANSFER') return TransferSpecSchema.safeParse(spec);
  if (obj.experienceType === 'SERVICE') return ServiceSpecSchema.safeParse(spec);
  return ExperienceSpecSchema.safeParse(spec);
}
