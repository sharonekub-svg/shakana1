import { useEffect } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useGoogleSignIn } from '@/api/auth';
import { useAuthStore } from '@/stores/authStore';
import { initDemoCommerceSync, useDemoCommerceStore } from '@/stores/demoCommerceStore';
import { useUiStore } from '@/stores/uiStore';
import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { env } from '@/lib/env';

const TERMS_URL = 'https://shakana.app/legal/terms';
const PRIVACY_URL = 'https://shakana.app/legal/privacy';

const D = {
  bg:      colors.bg,       // #F4ECDE cream
  paper:   colors.s1,       // #FBF5EA
  ink:     colors.tx,       // #2B1A18
  mu:      colors.mu,       // #5B423F
  mu2:     colors.mu2,      // #927874
  primary: colors.acc,      // #6E3437 burgundy
  br:      colors.br,
  card:    colors.card,
} as const;

function GoogleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill={D.ink} />
      <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill={D.ink} />
      <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill={D.ink} />
      <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill={D.primary} />
    </Svg>
  );
}

function AppleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill={D.ink}>
      <Path d="M16 11c0-2 1.5-3 1.5-3-1-1.5-2.5-1.5-3-1.5-1.3-.1-2.5.8-3.2.8-.6 0-1.6-.7-2.7-.7C7 6.6 5 8.5 5 12c0 4 3 8 4.5 8 .8 0 1.5-.6 2.5-.6 1 0 1.5.6 2.5.6 1.6 0 3-2.6 3.5-3.5-2-1-2-4.5-2-5.5z" />
      <Path d="M14 5c.6-.7.9-1.7.8-2.5-.8 0-1.8.5-2.4 1.2-.6.6-1 1.6-.8 2.5.8.1 1.8-.5 2.4-1.2z" />
    </Svg>
  );
}

function SparkIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={D.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
    </Svg>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ recovered?: string }>();
  const session = useAuthStore((s) => s.session);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setDemoRole = useDemoCommerceStore((s) => s.setDemoRole);
  const setDemoMode = useDemoCommerceStore((s) => s.setDemoMode);
  const googleSignIn = useGoogleSignIn();
  const pushToast = useUiStore((s) => s.pushToast);

  useEffect(() => { initDemoCommerceSync(); }, []);

  useEffect(() => {
    if (!hydrated || !session || params.recovered === '1') return;
    router.replace('/(tabs)/merchant');
  }, [hydrated, params.recovered, router, session]);

  const openDemo = () => {
    setDemoMode(true);
    setDemoRole('user');
    router.replace('/(tabs)/merchant');
  };

  const handleGoogle = () => {
    googleSignIn.mutate(undefined, {
      onError: (e) => pushToast(e instanceof Error ? e.message : 'Sign-in error', 'error'),
    });
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.container}>

        {/* Logo */}
        <View style={s.logoRow}>
          <Text style={s.logo}>shakana</Text>
        </View>

        {/* Title */}
        <View style={s.titleBlock}>
          <Text style={s.title}>Sign in.</Text>
          <Text style={s.subtitle}>Pick how you'd like to continue.</Text>
        </View>

        {/* Auth buttons */}
        <View style={s.buttons}>
          <Pressable
            style={({ pressed }) => [s.phoneBtn, pressed && { opacity: 0.88 }]}
            onPress={() => router.push('/(auth)/phone')}
            accessibilityRole="button"
            accessibilityLabel="Continue with phone number"
          >
            <Text style={s.phoneBtnText}>📱  Continue with phone</Text>
          </Pressable>

          <View style={s.socialRow}>
            <Pressable
              style={({ pressed }) => [s.socialBtn, pressed && { opacity: 0.75 }]}
              onPress={handleGoogle}
              disabled={googleSignIn.isPending}
              accessibilityRole="button"
              accessibilityLabel="Continue with Google"
            >
              <GoogleIcon />
              <Text style={s.socialBtnText}>
                {googleSignIn.isPending ? 'Opening...' : 'Google'}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [s.socialBtn, pressed && { opacity: 0.75 }]}
              accessibilityRole="button"
              accessibilityLabel="Continue with Apple"
            >
              <AppleIcon />
              <Text style={s.socialBtnText}>Apple</Text>
            </Pressable>
          </View>
        </View>

        {/* Demo / "just looking?" */}
        {env.enableDemo ? (
          <>
            <View style={s.divider}>
              <View style={s.divLine} />
              <Text style={s.divText}>just looking?</Text>
              <View style={s.divLine} />
            </View>

            <View style={s.demoCard}>
              <View style={s.demoIconWrap}>
                <SparkIcon />
              </View>
              <View style={s.demoInfo}>
                <Text style={s.demoTitle}>Try the demo</Text>
                <Text style={s.demoSub}>Browse with sample data · no signup</Text>
              </View>
              <Pressable
                style={({ pressed }) => [s.openBtn, pressed && { opacity: 0.85 }]}
                onPress={openDemo}
                accessibilityRole="button"
              >
                <Text style={s.openBtnText}>Open</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        <View style={s.flex1} />

        {/* Legal */}
        <Text style={s.legal}>
          By continuing you agree to our{' '}
          <Text style={s.legalLink} onPress={() => Linking.openURL(TERMS_URL)}>
            Terms
          </Text>
          {' & '}
          <Text style={s.legalLink} onPress={() => Linking.openURL(PRIVACY_URL)}>
            Privacy
          </Text>
          .
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: D.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
  },
  flex1: { flex: 1 },

  logoRow: {
    paddingVertical: 10,
  },
  logo: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: D.primary,
    letterSpacing: 0.5,
  },

  titleBlock: {
    marginTop: 44,
    gap: 8,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    lineHeight: 38,
    color: D.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: D.mu,
    lineHeight: 20,
  },

  buttons: {
    marginTop: 32,
    gap: 12,
  },
  phoneBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: D.paper,
  },

  socialRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    height: 50,
    borderRadius: 999,
    backgroundColor: D.card,
    borderWidth: 1,
    borderColor: D.br,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  socialBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: D.ink,
  },

  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    marginBottom: 4,
  },
  divLine: {
    flex: 1,
    height: 1,
    backgroundColor: D.br,
  },
  divText: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: D.mu2,
    letterSpacing: 0.2,
  },

  demoCard: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: D.card,
    borderWidth: 1.5,
    borderColor: D.br,
    borderStyle: 'dashed',
  },
  demoIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.accLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoInfo: {
    flex: 1,
    gap: 3,
  },
  demoTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: D.ink,
  },
  demoSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: D.mu2,
  },
  openBtn: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: D.paper,
  },

  legal: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: D.mu2,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  legalLink: {
    fontFamily: fontFamily.bodySemi,
    color: D.primary,
  },
});
