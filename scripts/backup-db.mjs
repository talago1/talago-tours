import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TABLES = [
  'promoCode',
  'destination',
  'zone',
  'tour',
  'booking',
  'review',
  'transaction',
  'customerProfile',
  'tourTimeSlot',
  'notificationLog',
  'systemSetting',
  'mediaAsset',
  'newsletterSubscription',
  'crewMember',
  'fleetAsset',
  'crewAssignment',
  'fleetAssignment',
  'tripExpense',
  'blogPost',
  'abandonedCheckout',
  'tourRedirect',
  'bookingConversation',
  'bookingMessage',
  'tourAvailability',
  'tourScheduleRule',
  'translationJob',
  'externalReviewProfile',
  'supplierProfile',
  'affiliateProfile',
  'affiliateReferral',
  'payoutRequest',
  'listingQuestion',
  'preBookingThread',
  'preBookingMessage',
];

async function main() {
  const dateTag = new Date().toISOString().slice(0, 10);
  const outDir = path.join(process.cwd(), 'backups', `pre-reset-${dateTag}`);
  fs.mkdirSync(outDir, { recursive: true });

  const manifest = { createdAt: new Date().toISOString(), tables: {} };

  for (const model of TABLES) {
    const rows = await prisma[model].findMany();
    const expectedCount = await prisma[model].count();
    if (rows.length !== expectedCount) {
      throw new Error(`Row count mismatch on ${model}: fetched ${rows.length} vs count ${expectedCount}`);
    }
    fs.writeFileSync(path.join(outDir, `${model}.json`), JSON.stringify(rows, null, 2), 'utf8');
    manifest.tables[model] = rows.length;
  }

  fs.writeFileSync(path.join(outDir, '_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[backup-db] Verified backup written to ${outDir}`);
  console.log(JSON.stringify(manifest.tables, null, 2));
}

main()
  .catch((err) => {
    console.error('[backup-db] FAILED:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
