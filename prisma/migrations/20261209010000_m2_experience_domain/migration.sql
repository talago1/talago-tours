-- CreateEnum
CREATE TYPE "ListingApprovalStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'REJECTED', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ExperiencePricingModel" AS ENUM ('PER_PERSON', 'PER_GROUP', 'PRIVATE_BOOKING', 'TIERED');

-- CreateEnum
CREATE TYPE "ExperienceAvailabilityMode" AS ENUM ('CAPACITY_TRACKED', 'MANUAL_CONTROL');

-- CreateEnum
CREATE TYPE "ExperienceBookingStatus" AS ENUM ('PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- CreateTable
CREATE TABLE "experiences" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "supplierId" TEXT,
    "createdById" TEXT,
    "lastEditedById" TEXT,
    "countryId" TEXT,
    "regionId" TEXT,
    "cityId" TEXT,
    "destinationId" TEXT,
    "category" TEXT NOT NULL DEFAULT 'TOURS',
    "durationMinutes" INTEGER NOT NULL DEFAULT 180,
    "languages" TEXT[] DEFAULT ARRAY['en']::TEXT[],
    "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "inclusions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "exclusions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "requirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "restrictions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "itineraryJson" JSONB,
    "meetingPoint" TEXT,
    "pickupNotes" TEXT,
    "cancellationPolicyText" TEXT,
    "coverImage" TEXT,
    "galleryImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "videoUrl" TEXT,
    "pricingModel" "ExperiencePricingModel" NOT NULL DEFAULT 'PER_PERSON',
    "availabilityMode" "ExperienceAvailabilityMode" NOT NULL DEFAULT 'CAPACITY_TRACKED',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "basePriceMinor" BIGINT NOT NULL,
    "childPriceMinor" BIGINT,
    "infantPriceMinor" BIGINT,
    "privatePriceMinor" BIGINT,
    "minGuests" INTEGER NOT NULL DEFAULT 1,
    "maxGuests" INTEGER NOT NULL DEFAULT 20,
    "bookingCutoffHours" INTEGER NOT NULL DEFAULT 0,
    "extrasJson" JSONB,
    "instantConfirm" BOOLEAN NOT NULL DEFAULT true,
    "approvalStatus" "ListingApprovalStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "requestedChanges" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experiences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experience_translations" (
    "id" TEXT NOT NULL,
    "experienceId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "description" TEXT NOT NULL,
    "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "inclusions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "exclusions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "itineraryJson" JSONB,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experience_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experience_schedule_slots" (
    "id" TEXT NOT NULL,
    "experienceId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL DEFAULT 0,
    "startTime" TEXT NOT NULL DEFAULT '09:00',
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "capacityOverride" INTEGER,
    "priceOverrideMinor" BIGINT,
    "validFrom" DATE,
    "validUntil" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experience_schedule_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experience_date_overrides" (
    "id" TEXT NOT NULL,
    "experienceId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "timeSlot" TEXT NOT NULL DEFAULT 'DEFAULT',
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "capacityOverride" INTEGER,
    "priceOverrideMinor" BIGINT,
    "reopenAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experience_date_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experience_bookings" (
    "id" TEXT NOT NULL,
    "bookingReference" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "experienceId" TEXT NOT NULL,
    "customerId" TEXT,
    "experienceTitleSnapshot" TEXT NOT NULL,
    "experienceSlugSnapshot" TEXT NOT NULL,
    "travelDate" DATE NOT NULL,
    "timeSlot" TEXT NOT NULL DEFAULT '09:00',
    "adultsCount" INTEGER NOT NULL DEFAULT 1,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "infantsCount" INTEGER NOT NULL DEFAULT 0,
    "selectedExtrasJson" JSONB,
    "pricingSnapshotJson" JSONB NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "totalAmountMinor" BIGINT NOT NULL,
    "paidAmountMinor" BIGINT NOT NULL DEFAULT 0,
    "remainingBalanceMinor" BIGINT NOT NULL DEFAULT 0,
    "platformFeeMinor" BIGINT NOT NULL DEFAULT 0,
    "supplierNetMinor" BIGINT NOT NULL DEFAULT 0,
    "affiliateCommissionMinor" BIGINT NOT NULL DEFAULT 0,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "customerEmail" TEXT,
    "pickupLocation" TEXT,
    "specialRequests" TEXT,
    "paymentMethod" TEXT NOT NULL DEFAULT 'PAY_ON_ARRIVAL',
    "status" "ExperienceBookingStatus" NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "expiresAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "experience_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "experiences_slug_key" ON "experiences"("slug");

-- CreateIndex
CREATE INDEX "experiences_approvalStatus_publishedAt_idx" ON "experiences"("approvalStatus", "publishedAt");

-- CreateIndex
CREATE INDEX "experiences_category_approvalStatus_idx" ON "experiences"("category", "approvalStatus");

-- CreateIndex
CREATE INDEX "experiences_supplierId_approvalStatus_idx" ON "experiences"("supplierId", "approvalStatus");

-- CreateIndex
CREATE INDEX "experiences_destinationId_idx" ON "experiences"("destinationId");

-- CreateIndex
CREATE INDEX "experiences_countryId_regionId_cityId_idx" ON "experiences"("countryId", "regionId", "cityId");

-- CreateIndex
CREATE INDEX "experiences_archivedAt_idx" ON "experiences"("archivedAt");

-- CreateIndex
CREATE INDEX "experience_translations_locale_idx" ON "experience_translations"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "experience_translations_experienceId_locale_key" ON "experience_translations"("experienceId", "locale");

-- CreateIndex
CREATE INDEX "experience_schedule_slots_experienceId_isClosed_idx" ON "experience_schedule_slots"("experienceId", "isClosed");

-- CreateIndex
CREATE UNIQUE INDEX "experience_schedule_slots_experienceId_dayOfWeek_startTime_key" ON "experience_schedule_slots"("experienceId", "dayOfWeek", "startTime");

-- CreateIndex
CREATE INDEX "experience_date_overrides_experienceId_date_idx" ON "experience_date_overrides"("experienceId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "experience_date_overrides_experienceId_date_timeSlot_key" ON "experience_date_overrides"("experienceId", "date", "timeSlot");

-- CreateIndex
CREATE UNIQUE INDEX "experience_bookings_bookingReference_key" ON "experience_bookings"("bookingReference");

-- CreateIndex
CREATE UNIQUE INDEX "experience_bookings_accessToken_key" ON "experience_bookings"("accessToken");

-- CreateIndex
CREATE UNIQUE INDEX "experience_bookings_idempotencyKey_key" ON "experience_bookings"("idempotencyKey");

-- CreateIndex
CREATE INDEX "experience_bookings_experienceId_travelDate_timeSlot_status_idx" ON "experience_bookings"("experienceId", "travelDate", "timeSlot", "status");

-- CreateIndex
CREATE INDEX "experience_bookings_customerId_createdAt_idx" ON "experience_bookings"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "experience_bookings_status_expiresAt_idx" ON "experience_bookings"("status", "expiresAt");

-- AddForeignKey
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "supplier_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_translations" ADD CONSTRAINT "experience_translations_experienceId_fkey" FOREIGN KEY ("experienceId") REFERENCES "experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_schedule_slots" ADD CONSTRAINT "experience_schedule_slots_experienceId_fkey" FOREIGN KEY ("experienceId") REFERENCES "experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_date_overrides" ADD CONSTRAINT "experience_date_overrides_experienceId_fkey" FOREIGN KEY ("experienceId") REFERENCES "experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_bookings" ADD CONSTRAINT "experience_bookings_experienceId_fkey" FOREIGN KEY ("experienceId") REFERENCES "experiences"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience_bookings" ADD CONSTRAINT "experience_bookings_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
