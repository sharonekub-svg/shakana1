const required = (name: string, value: string | undefined): string => {
  if (!value) {
    // Warn in all environments so missing keys surface in Sentry breadcrumbs.
    console.warn(`[env] Missing ${name}. Set it in .env / EAS secrets.`);
    return '';
  }
  return value;
};

const optional = (value: string | undefined): string => value ?? '';

export const env = {
  supabaseUrl: required('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: required('EXPO_PUBLIC_SUPABASE_ANON_KEY', process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY),
  stripePublishableKey: optional(process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY),
  stripeMerchantId: process.env.EXPO_PUBLIC_STRIPE_MERCHANT_ID ?? 'merchant.app.shakana',
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
  posthogKey: process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '',
  posthogHost: process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com',
  appScheme: process.env.EXPO_PUBLIC_APP_SCHEME ?? 'shakana',
  universalHost: process.env.EXPO_PUBLIC_UNIVERSAL_LINK_HOST ?? 'shakana1.vercel.app',
  // This investor prototype must always keep the local demo flow available.
  // Real auth can still run, but demo entry cannot depend on Supabase/OAuth setup.
  enableDemo: true,
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
} as const;
