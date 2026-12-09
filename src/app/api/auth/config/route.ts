import { NextResponse } from 'next/server';
import { getAuthMethodsConfig } from '@/lib/platformConfig';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const methods = await getAuthMethodsConfig();
    return NextResponse.json({
      methods,
      googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null,
      telegramBotUsername:
        process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || process.env.TELEGRAM_BOT_USERNAME || null,
    });
  } catch {
    return NextResponse.json({
      methods: {
        emailPassword: true,
        google: true,
        telegram: true,
        magicLink: true,
        whatsappOtp: true,
        emailVerificationRequired: false,
        phoneVerificationRequired: false,
      },
      googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || null,
      telegramBotUsername:
        process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || process.env.TELEGRAM_BOT_USERNAME || null,
    });
  }
}
