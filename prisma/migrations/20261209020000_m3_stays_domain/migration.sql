-- CreateEnum
CREATE TYPE "StayPurpose" AS ENUM ('SHORT_TERM_STAY', 'LONG_TERM_RENTAL', 'PROPERTY_FOR_SALE');

-- CreateEnum
CREATE TYPE "StayPropertyType" AS ENUM ('APARTMENT', 'STUDIO', 'ROOM', 'HOTEL', 'VILLA', 'CHALET', 'HOLIDAY_HOME');

-- CreateEnum
CREATE TYPE "StayBookingStatus" AS ENUM ('PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "PropertyEnquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'VIEWING_SCHEDULED', 'CLOSED');

-- CreateTable
CREATE TABLE "stay_properties" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "supplierId" TEXT,
    "createdById" TEXT,
    "lastEditedById" TEXT,
    "purpose" "StayPurpose" NOT NULL DEFAULT 'SHORT_TERM_STAY',
    "propertyType" "StayPropertyType" NOT NULL DEFAULT 'APARTMENT',
    "countryId" TEXT,
    "regionId" TEXT,
    "cityId" TEXT,
    "destinationId" TEXT,
    "address" TEXT,
    "addressVisibility" TEXT NOT NULL DEFAULT 'CITY_ONLY',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "bedrooms" INTEGER NOT NULL DEFAULT 1,
    "bathrooms" INTEGER NOT NULL DEFAULT 1,
    "beds" INTEGER NOT NULL DEFAULT 1,
    "maxGuests" INTEGER NOT NULL DEFAULT 2,
    "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "facilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "houseRules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "checkInTime" TEXT NOT NULL DEFAULT '15:00',
    "checkOutTime" TEXT NOT NULL DEFAULT '11:00',
    "minNights" INTEGER NOT NULL DEFAULT 1,
    "maxNights" INTEGER,
    "rentalTermMonths" INTEGER,
    "cancellationPolicyText" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "nightlyPriceMinor" BIGINT,
    "monthlyPriceMinor" BIGINT,
    "salePriceMinor" BIGINT,
    "depositAmountMinor" BIGINT,
    "coverImage" TEXT,
    "galleryImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "instantConfirm" BOOLEAN NOT NULL DEFAULT false,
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

    CONSTRAINT "stay_properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stay_translations" (
    "id" TEXT NOT NULL,
    "stayId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "description" TEXT NOT NULL,
    "houseRulesText" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stay_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stay_units" (
    "id" TEXT NOT NULL,
    "stayId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unitType" TEXT NOT NULL DEFAULT 'ENTIRE_UNIT',
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "maxGuests" INTEGER NOT NULL DEFAULT 2,
    "bedrooms" INTEGER NOT NULL DEFAULT 1,
    "bathrooms" INTEGER NOT NULL DEFAULT 1,
    "beds" INTEGER NOT NULL DEFAULT 1,
    "nightlyPriceMinor" BIGINT,
    "monthlyPriceMinor" BIGINT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stay_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stay_unit_date_locks" (
    "id" TEXT NOT NULL,
    "stayId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "priceOverrideMinor" BIGINT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stay_unit_date_locks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stay_bookings" (
    "id" TEXT NOT NULL,
    "bookingReference" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "stayId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "customerId" TEXT,
    "stayTitleSnapshot" TEXT NOT NULL,
    "staySlugSnapshot" TEXT NOT NULL,
    "unitNameSnapshot" TEXT NOT NULL,
    "checkInDate" DATE NOT NULL,
    "checkOutDate" DATE NOT NULL,
    "nights" INTEGER NOT NULL,
    "guestsCount" INTEGER NOT NULL DEFAULT 1,
    "unitsCount" INTEGER NOT NULL DEFAULT 1,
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
    "policyAccepted" BOOLEAN NOT NULL DEFAULT true,
    "specialRequests" TEXT,
    "paymentMethod" TEXT NOT NULL DEFAULT 'PAY_ON_ARRIVAL',
    "status" "StayBookingStatus" NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "expiresAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stay_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_enquiries" (
    "id" TEXT NOT NULL,
    "enquiryReference" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "stayId" TEXT NOT NULL,
    "customerId" TEXT,
    "stayTitleSnapshot" TEXT NOT NULL,
    "staySlugSnapshot" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "customerEmail" TEXT,
    "message" TEXT NOT NULL,
    "requestViewing" BOOLEAN NOT NULL DEFAULT false,
    "preferredViewingDate" DATE,
    "status" "PropertyEnquiryStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_enquiries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stay_properties_slug_key" ON "stay_properties"("slug");

-- CreateIndex
CREATE INDEX "stay_properties_purpose_approvalStatus_publishedAt_idx" ON "stay_properties"("purpose", "approvalStatus", "publishedAt");

-- CreateIndex
CREATE INDEX "stay_properties_propertyType_approvalStatus_idx" ON "stay_properties"("propertyType", "approvalStatus");

-- CreateIndex
CREATE INDEX "stay_properties_supplierId_approvalStatus_idx" ON "stay_properties"("supplierId", "approvalStatus");

-- CreateIndex
CREATE INDEX "stay_properties_destinationId_idx" ON "stay_properties"("destinationId");

-- CreateIndex
CREATE INDEX "stay_properties_countryId_regionId_cityId_idx" ON "stay_properties"("countryId", "regionId", "cityId");

-- CreateIndex
CREATE INDEX "stay_properties_archivedAt_idx" ON "stay_properties"("archivedAt");

-- CreateIndex
CREATE INDEX "stay_translations_locale_idx" ON "stay_translations"("locale");

-- CreateIndex
CREATE UNIQUE INDEX "stay_translations_stayId_locale_key" ON "stay_translations"("stayId", "locale");

-- CreateIndex
CREATE INDEX "stay_units_stayId_isActive_idx" ON "stay_units"("stayId", "isActive");

-- CreateIndex
CREATE INDEX "stay_unit_date_locks_stayId_date_idx" ON "stay_unit_date_locks"("stayId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "stay_unit_date_locks_unitId_date_key" ON "stay_unit_date_locks"("unitId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "stay_bookings_bookingReference_key" ON "stay_bookings"("bookingReference");

-- CreateIndex
CREATE UNIQUE INDEX "stay_bookings_accessToken_key" ON "stay_bookings"("accessToken");

-- CreateIndex
CREATE UNIQUE INDEX "stay_bookings_idempotencyKey_key" ON "stay_bookings"("idempotencyKey");

-- CreateIndex
CREATE INDEX "stay_bookings_unitId_checkInDate_checkOutDate_status_idx" ON "stay_bookings"("unitId", "checkInDate", "checkOutDate", "status");

-- CreateIndex
CREATE INDEX "stay_bookings_stayId_status_idx" ON "stay_bookings"("stayId", "status");

-- CreateIndex
CREATE INDEX "stay_bookings_customerId_createdAt_idx" ON "stay_bookings"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "stay_bookings_status_expiresAt_idx" ON "stay_bookings"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "property_enquiries_enquiryReference_key" ON "property_enquiries"("enquiryReference");

-- CreateIndex
CREATE UNIQUE INDEX "property_enquiries_accessToken_key" ON "property_enquiries"("accessToken");

-- CreateIndex
CREATE INDEX "property_enquiries_stayId_status_idx" ON "property_enquiries"("stayId", "status");

-- CreateIndex
CREATE INDEX "property_enquiries_customerId_createdAt_idx" ON "property_enquiries"("customerId", "createdAt");

-- AddForeignKey
ALTER TABLE "stay_properties" ADD CONSTRAINT "stay_properties_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "supplier_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_properties" ADD CONSTRAINT "stay_properties_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_properties" ADD CONSTRAINT "stay_properties_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_properties" ADD CONSTRAINT "stay_properties_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_properties" ADD CONSTRAINT "stay_properties_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_translations" ADD CONSTRAINT "stay_translations_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "stay_properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_units" ADD CONSTRAINT "stay_units_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "stay_properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_unit_date_locks" ADD CONSTRAINT "stay_unit_date_locks_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "stay_properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_unit_date_locks" ADD CONSTRAINT "stay_unit_date_locks_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "stay_units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_bookings" ADD CONSTRAINT "stay_bookings_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "stay_properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_bookings" ADD CONSTRAINT "stay_bookings_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "stay_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stay_bookings" ADD CONSTRAINT "stay_bookings_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_enquiries" ADD CONSTRAINT "property_enquiries_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "stay_properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_enquiries" ADD CONSTRAINT "property_enquiries_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
