import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseSettingValue, serializeSettingValue } from '@/lib/systemSettings';
import type { PartnerApplication } from '@/app/api/public/partners/apply/route';
import { logger } from '@/lib/logger';

const SETTINGS_KEY = 'partner_applications';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: 'Application ID required' }, { status: 400 });
    }

    const record = await prisma.systemSetting.findUnique({
      where: { key: SETTINGS_KEY },
    });

    const applications: PartnerApplication[] = record
      ? parseSettingValue<PartnerApplication[]>(record.value, [])
      : [];

    let targetApp: PartnerApplication | undefined;
    const updated = applications.map((app) => {
      if (app.id === id) {
        targetApp = { ...app, status: 'APPROVED' };
        return targetApp;
      }
      return app;
    });

    if (!targetApp) {
      return NextResponse.json({ error: 'Partner application not found' }, { status: 404 });
    }

    await prisma.systemSetting.upsert({
      where: { key: SETTINGS_KEY },
      create: {
        key: SETTINGS_KEY,
        value: serializeSettingValue(updated),
      },
      update: {
        value: serializeSettingValue(updated),
      },
    });

    // Send WhatsApp notification if Green API credentials are configured
    try {
      const instanceId = process.env.GREEN_API_ID;
      const token = process.env.GREEN_API_TOKEN;
      if (instanceId && token && targetApp.phone) {
        const cleaned = targetApp.phone.replace(/[\s\-()]/g, '');
        const phone = cleaned.startsWith('+') ? cleaned.substring(1) : cleaned;
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://talago-tours.vercel.app';
        const message = `🎉 *Congratulations ${targetApp.contactName}!*

Your partnership application for *${targetApp.companyName}* has been officially APPROVED by Talago. 🌊

You can now access the Partner Portal to publish and manage your travel experiences:
👉 ${baseUrl}/supplier

Welcome to the Talago Supplier Network!
— Talago Operations`;

        fetch(`https://api.green-api.com/waInstance${instanceId}/sendMessage/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: `${phone}@c.us`, message }),
        }).catch((e) => logger.info('[partner-wa-notice] could not send wa', { message: e.message }));
      }
    } catch (waErr) {
      logger.info('[partner-approve] wa dispatch notice', { error: String(waErr) });
    }

    return NextResponse.json({
      success: true,
      message: `Partner application for ${targetApp.companyName} has been approved.`,
      application: targetApp,
    });
  } catch (err: any) {
    console.error('[partner-approve] error:', err);
    return NextResponse.json({ error: 'Failed to approve application' }, { status: 500 });
  }
}
