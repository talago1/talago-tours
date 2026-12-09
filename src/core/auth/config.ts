import { isFeatureEnabled } from '@/core/flags/featureFlags';

export interface AuthMethodsAvailability {
  emailPassword: boolean;
  google: boolean;
  phone: boolean;
  whatsappOtp: boolean;
  telegram: boolean;
}

export async function getAuthMethodsAvailability(): Promise<AuthMethodsAvailability> {
  const [emailPassword, google, phone, whatsappOtp, telegram] = await Promise.all([
    isFeatureEnabled('auth.email_password'),
    isFeatureEnabled('auth.google'),
    isFeatureEnabled('auth.phone'),
    isFeatureEnabled('auth.whatsapp_otp'),
    isFeatureEnabled('auth.telegram'),
  ]);

  return {
    emailPassword,
    google,
    phone,
    whatsappOtp,
    telegram,
  };
}
