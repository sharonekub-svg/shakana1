import { useEffect } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGoogleSignIn } from '@/api/auth';
import { useAuthStore } from '@/stores/authStore';
import { initDemoCommerceSync, useDemoCommerceStore } from '@/stores/demoCommerceStore';
import { useUiStore } from '@/stores/uiStore';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

import { env } from '@/lib/env';

function GoogleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill={colors.ink} />
      <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill={colors.ink} />
      <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill={colors.ink} />
      <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill={colors.error} />
    </Svg>
  );
}

function AppleIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill={colors.ink}>
      <Path d="M16 11c0-2 1.5-3 1.5-3-1-1.5-2.5-1.5-3-1.5-1.3-.1-2.5.8-3.2.8-.6 0-1.6-.7-2.7-.7C7 6.6 5 8.5 5 12c0 4 3 8 4.5 8 .8 0 1.5-.6 2.5-.6 1 0 1.5.6 2.5.6 1.6 0 3-2.6 3.5-3.5-2-1-2-4.5-2-5.5z" />
      <Path d="M14 5c.6-.7.9-1.7.8-2.5-.8 0-1.8.5-2.4 1.2-.6.6-1 1.6-.8 2.5.8.1 1.8-.5 2.4-1.2z" />
    </Svg>
  );
}

function SparkIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primaryInk} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
    </Svg>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ recovered?: string }>();
  const { language, setLanguage } = useLocale();
  const isHebrew = language === 'he';
  const session = useAuthStore((state) => state.session);
  const hydrated = useAuthStore((state) => state.hydrated);
  const setDemoRole = useDemoCommerceStore((state) => state.setDemoRole);
  const setDemoMode = useDemoCommerceStore((state) => state.setDemoMode);
  const resetDemo = useDemoCommerceStore((state) => state.resetDemo);
  const googleSignIn = useGoogleSignIn();
  const pushToast = useUiStore((state) => state.pushToast);

  useEffect(() => { initDemoCommerceSync(); }, []);

  useEffect(() => {
    if (!hydrated || !session || params.recovered === '1') return;
    router.replace('/user');
  }, [hydrated, params.recovered, router, session]);

  const openDemoUser = () => {
    if (env.enableDemo) {
      setDemoMode(true);
      setDemoRole('user');
      router.replace('/user');
      return;
    }
    router.push('/(auth)/phone');
  };

  const continueAsUser = () => {
    openDemoUser();
  };
  const continueAsStore = () => {
    if (!env.enableDemo) return;
    setDemoMode(true); setDemoRole('store'); router.replace('/store');
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        <View style={s.blobTopRight} />

        <View style={s.headingBlock}>
          <Text style={s.heading}>{isHebrew ? 'כניסה.' : 'Sign in.'}</Text>
          <Text style={s.headingSub}>
            {isHebrew ? 'בחרו איך להמשיך.' : "Pick how you'd like to continue."}
          </Text>
        </View>

        <View style={s.ctaGroup}>
          <Pressable
            style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.88 }]}
            onPress={() => {
              if (env.enableDemo) { openDemoUser(); return; }
              router.push('/(auth)/phone');
            }}
            accessibilityRole="button"
          >
            <Text style={s.btnPrimaryLabel}>📱 {isHebrew ? 'המשך עם טלפון' : 'Continue with phone'}</Text>
          </Pressable>

          <View style={s.socialRow}>
            <Pressable
              style={({ pressed }) => [s.socialBtn, pressed && { opacity: 0.75 }]}
              onPress={() => {
                if (env.enableDemo) { openDemoUser(); return; }
                googleSignIn.mutate(undefined, {
                  onError: (e) => pushToast(e instanceof Error ? e.message : isHebrew ? 'שגיאה בכניסה' : 'Sign-in error', 'error'),
                });
              }}
              disabled={googleSignIn.isPending}
              accessibilityRole="button"
            >
              <GoogleIcon />
              <Text style={s.socialBtnLabel}>Google</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [s.socialBtn, pressed && { opacity: 0.75 }]}
              accessibilityRole="button"
            >
              <AppleIcon />
              <Text style={s.socialBtnLabel}>Apple</Text>
            </Pressable>
          </View>
        </View>

        <View style={s.dividerRow}>
          <View style={s.divLine} />
          <Text style={s.divLabel}>{isHebrew ? 'רק מסתכל?' : 'just looking?'}</Text>
          <View style={s.divLine} />
        </View>

        {env.enableDemo ? (
          <Pressable
            style={({ pressed }) => [s.demoCard, pressed && { opacity: 0.9 }]}
            onPress={continueAsUser}
            accessibilityRole="button"
          >
            <View style={s.demoIcon}>
              <SparkIcon />
            </View>
            <View style={s.demoText}>
              <Text style={s.demoTitle}>{isHebrew ? 'נסו את הדמו' : 'Try the demo'}</Text>
              <Text style={s.demoSub}>{isHebrew ? 'גלשו ללא כניסה' : 'Browse without signing in'}</Text>
            </View>
            <View style={s.openPill}>
              <Text style={s.openPillLabel}>{isHebrew ? 'פתח' : 'Open'}</Text>
            </View>
          </Pressable>
        ) : null}

        <View style={s.spacer} />

        <Text style={s.terms}>
          {isHebrew
            ? 'בכניסה אתם מסכימים לתנאי השימוש ומדיניות הפרטיות.'
            : 'By continuing you agree to our Terms of Service and Privacy Policy.'}
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgPage },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 20,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  blobTopRight: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.bgTint,
    opacity: 0.6,
    top: -60,
    right: -80,
  },
  headingBlock: {
    marginTop: 36,
    gap: 8,
  },
  heading: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    color: colors.ink,
    lineHeight: 36,
  },
  headingSub: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink2,
    lineHeight: 20,
  },
  ctaGroup: {
    gap: 10,
  },
  btnPrimary: {
    height: 52,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  btnPrimaryLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.primaryInk,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
  },
  socialBtnLabel: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  divLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
  },
  divLabel: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: colors.line2,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 14,
    backgroundColor: colors.bgPaper,
  },
  demoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoText: {
    flex: 1,
    gap: 2,
  },
  demoTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  demoSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
  },
  openPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  openPillLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primaryInk,
  },
  spacer: { flex: 1, minHeight: 16 },
  terms: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
});
