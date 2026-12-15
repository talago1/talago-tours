-- CreateEnum
CREATE TYPE "ConversionStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'REJECTED');

-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('REQUESTED', 'APPROVED', 'PAID', 'REJECTED');

-- CreateEnum
CREATE TYPE "PaymentRecordStatus" AS ENUM ('INITIATED', 'VERIFIED', 'FAILED', 'REFUNDED');

-- CreateTable
CREATE TABLE "affiliate_clicks" (
    "id" TEXT NOT NULL,
    "affiliateId" TEXT NOT NULL,
    "referralCode" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "landingPath" TEXT,
    "userAgentHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "affiliate_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliate_conversions" (
    "id" TEXT NOT NULL,
    "affiliateId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "bookingReference" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "bookingAmountMinor" BIGINT NOT NULL,
    "commissionAmountMinor" BIGINT NOT NULL,
    "status" "ConversionStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "affiliate_conversions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_withdrawals" (
    "id" TEXT NOT NULL,
    "ownerType" TEXT NOT NULL,
    "supplierId" TEXT,
    "affiliateId" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "amountMinor" BIGINT NOT NULL,
    "payoutMethod" TEXT NOT NULL,
    "payoutReference" TEXT,
    "status" "PayoutStatus" NOT NULL DEFAULT 'REQUESTED',
    "processedById" TEXT,
    "processedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_withdrawals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_records" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "bookingReference" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerReference" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "amountMinor" BIGINT NOT NULL,
    "status" "PaymentRecordStatus" NOT NULL DEFAULT 'INITIATED',
    "verifiedViaWebhook" BOOLEAN NOT NULL DEFAULT false,
    "webhookPayloadJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refund_records" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "amountMinor" BIGINT NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "processedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refund_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_threads" (
    "id" TEXT NOT NULL,
    "customerId" TEXT,
    "supplierId" TEXT,
    "domain" TEXT,
    "bookingId" TEXT,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_messages" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "senderType" TEXT NOT NULL,
    "senderId" TEXT,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "affiliate_clicks_affiliateId_createdAt_idx" ON "affiliate_clicks"("affiliateId", "createdAt");

-- CreateIndex
CREATE INDEX "affiliate_clicks_referralCode_ipHash_createdAt_idx" ON "affiliate_clicks"("referralCode", "ipHash", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "affiliate_conversions_idempotencyKey_key" ON "affiliate_conversions"("idempotencyKey");

-- CreateIndex
CREATE INDEX "affiliate_conversions_affiliateId_status_idx" ON "affiliate_conversions"("affiliateId", "status");

-- CreateIndex
CREATE INDEX "affiliate_conversions_domain_bookingId_idx" ON "affiliate_conversions"("domain", "bookingId");

-- CreateIndex
CREATE INDEX "payout_withdrawals_ownerType_status_idx" ON "payout_withdrawals"("ownerType", "status");

-- CreateIndex
CREATE INDEX "payout_withdrawals_supplierId_idx" ON "payout_withdrawals"("supplierId");

-- CreateIndex
CREATE INDEX "payout_withdrawals_affiliateId_idx" ON "payout_withdrawals"("affiliateId");

-- CreateIndex
CREATE INDEX "payment_records_domain_bookingId_idx" ON "payment_records"("domain", "bookingId");

-- CreateIndex
CREATE INDEX "payment_records_providerReference_idx" ON "payment_records"("providerReference");

-- CreateIndex
CREATE INDEX "refund_records_paymentId_idx" ON "refund_records"("paymentId");

-- CreateIndex
CREATE INDEX "platform_threads_customerId_lastMessageAt_idx" ON "platform_threads"("customerId", "lastMessageAt");

-- CreateIndex
CREATE INDEX "platform_threads_supplierId_lastMessageAt_idx" ON "platform_threads"("supplierId", "lastMessageAt");

-- CreateIndex
CREATE INDEX "platform_threads_status_lastMessageAt_idx" ON "platform_threads"("status", "lastMessageAt");

-- CreateIndex
CREATE INDEX "platform_messages_threadId_createdAt_idx" ON "platform_messages"("threadId", "createdAt");

-- AddForeignKey
ALTER TABLE "affiliate_clicks" ADD CONSTRAINT "affiliate_clicks_affiliateId_fkey" FOREIGN KEY ("affiliateId") REFERENCES "affiliate_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_conversions" ADD CONSTRAINT "affiliate_conversions_affiliateId_fkey" FOREIGN KEY ("affiliateId") REFERENCES "affiliate_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_withdrawals" ADD CONSTRAINT "payout_withdrawals_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "supplier_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_withdrawals" ADD CONSTRAINT "payout_withdrawals_affiliateId_fkey" FOREIGN KEY ("affiliateId") REFERENCES "affiliate_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refund_records" ADD CONSTRAINT "refund_records_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payment_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_threads" ADD CONSTRAINT "platform_threads_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_threads" ADD CONSTRAINT "platform_threads_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "supplier_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_messages" ADD CONSTRAINT "platform_messages_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "platform_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
