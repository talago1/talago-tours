import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { assertDevDb } from './assert-dev-db.mjs';

assertDevDb({ requireBackup: true });

const prisma = new PrismaClient();

async function main() {
  const cleared = {};

  // Delete transactional & test data in FK-safe order.
  // KEEP: Tour, TourAvailability, TourScheduleRule, TourTimeSlot, Destination, Zone,
  //       PromoCode, BlogPost, ExternalReviewProfile, CrewMember, FleetAsset,
  //       NewsletterSubscription (until owner confirms), and SystemSetting config keys.
  cleared.preBookingMessage = (await prisma.preBookingMessage.deleteMany()).count;
  cleared.preBookingThread = (await prisma.preBookingThread.deleteMany()).count;
  cleared.bookingMessage = (await prisma.bookingMessage.deleteMany()).count;
  cleared.bookingConversation = (await prisma.bookingConversation.deleteMany()).count;
  cleared.listingQuestion = (await prisma.listingQuestion.deleteMany()).count;
  cleared.notificationLog = (await prisma.notificationLog.deleteMany()).count;
  cleared.abandonedCheckout = (await prisma.abandonedCheckout.deleteMany()).count;
  cleared.affiliateReferral = (await prisma.affiliateReferral.deleteMany()).count;
  cleared.payoutRequest = (await prisma.payoutRequest.deleteMany()).count;
  cleared.crewAssignment = (await prisma.crewAssignment.deleteMany()).count;
  cleared.fleetAssignment = (await prisma.fleetAssignment.deleteMany()).count;
  cleared.tripExpense = (await prisma.tripExpense.deleteMany()).count;
  cleared.transaction = (await prisma.transaction.deleteMany()).count;
  cleared.review = (await prisma.review.deleteMany()).count;
  cleared.booking = (await prisma.booking.deleteMany()).count;
  cleared.customerProfile = (await prisma.customerProfile.deleteMany()).count;
  cleared.translationJob = (await prisma.translationJob.deleteMany()).count;
  cleared.tourRedirect = (await prisma.tourRedirect.deleteMany()).count;

  // Clear ephemeral auth nonces in SystemSetting (keep all config settings & uploaded_assets)
  cleared.ephemeralAuthNonces = (
    await prisma.systemSetting.deleteMany({
      where: {
        OR: [
          { key: { startsWith: 'tg_pkce_' } },
          { key: { startsWith: 'wa_auth_' } },
        ],
      },
    })
  ).count;

  // Clear any SYNTH-* records in kept tables just in case
  cleared.synthTours = (
    await prisma.tour.deleteMany({
      where: {
        OR: [
          { id: { startsWith: 'SYNTH' } },
          { slug: { startsWith: 'synth' } },
        ],
      },
    })
  ).count;

  console.log('[p0-wipe] Cleared counts:', JSON.stringify(cleared, null, 2));
}

main()
  .catch((err) => {
    console.error('[p0-wipe] FAILED:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
