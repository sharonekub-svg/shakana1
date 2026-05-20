import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fontFamily } from '@/theme/fonts';
import { colors } from '@/theme/tokens';
import { useGoogleSignIn } from '@/api/auth';
import { useLocale } from '@/i18n/locale';
import { useUiStore } from '@/stores/uiStore';

const TERMS_URL = 'https://shakana.app/legal/terms';
const PRIVACY_URL = 'https://shakana.app/legal/privacy';

const SCREEN_OPTIONS = { contentStyle: { backgroundColor: colors.bgPage }, headerShown: false };

function ShoppingBagIcon() {
  return (
    <Svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke={colors.primaryInk} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <Line x1="3" y1="6" x2="21" y2="6" />
      <Path d="M16 10a4 4 0 01-8 0" />
    </Svg>
  );
}

const AVATAR_DATA = [
  { initials: 'M', color: colors.bgTint, top: 20, left: 20 },
  { initials: 'R', color: colors.bgSoft, top: 20, right: 20 },
  { initials: 'A', color: colors.mauve, bottom: 20, left: 60 },
];

export default function AuthWelcome() {
  const router = useRouter();
  const googleMut = useGoogleSignIn();
  const pushToast = useUiStore((s) => s.pushToast);
  const { language, t } = useLocale();
  const isHe = language === 'he';

  const copy = isHe
    ? {
        tagline: 'שָׁכָנָה',
        headline: 'קנו ביחד,\nחלקו את המשלוח.',
        subtitle: 'פתחו הזמנה קבוצתית, הזמינו שכנים וחסכו על עלויות המשלוח ביחד.',
        cta: 'המשך',
        account: 'יש לי כבר חשבון',
        terms: 'בהמשך אתם מסכימים לתנאי השימוש ומדיניות הפרטיות.',
      }
    : {
        tagline: 'SHAKANA',
        headline: 'Shop together,\nsplit the shipping.',
        subtitle: 'Start a group order, invite your neighbors, and split shipping costs — everyone saves.',
        cta: 'Continue',
        account: 'I already have an account',
        terms: 'By continuing you agree to our Terms of Service and Privacy Policy.',
      };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <Stack.Screen options={SCREEN_OPTIONS} />

      <View style={s.blob1} />
      <View style={s.blob2} />

      <View style={s.container}>
        <Text style={s.tagline}>{copy.tagline}</Text>

        <View style={s.illustrationWrap}>
          <View style={s.illustrationInner}>
            {AVATAR_DATA.map((av, i) => (
              <View
                key={i}
                style={[
                  s.avatar,
                  { backgroundColor: av.color },
                  av.top !== undefined ? { top: av.top } : {},
                  av.bottom !== undefined ? { bottom: av.bottom } : {},
                  av.left !== undefined ? { left: av.left } : {},
                  (av as any).right !== undefined ? { right: (av as any).right } : {},
                ]}
              >
                <Text style={s.avatarInitial}>{av.initials}</Text>
              </View>
            ))}
            <View style={s.centerBag}>
              <ShoppingBagIcon />
            </View>
          </View>
        </View>

        <View style={s.textBlock}>
          <Text style={s.headline}>{copy.headline}</Text>
          <Text style={s.subtitle}>{copy.subtitle}</Text>
        </View>

        <View style={s.spacer} />

        <View style={s.ctas}>
          <Pressable
            style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.88 }]}
            onPress={() => router.push('/(auth)/phone')}
            accessibilityRole="button"
          >
            <Text style={s.btnPrimaryLabel}>{copy.cta}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.btnGhost, pressed && { opacity: 0.75 }]}
            onPress={() => router.push('/login')}
            accessibilityRole="button"
          >
            <Text style={s.btnGhostLabel}>{copy.account}</Text>
          </Pressable>
        </View>

        <Text style={s.legal}>
          {t('landing.legal') ?? 'By continuing you agree to our '}
          <Text style={s.legalLink} onPress={() => Linking.openURL(TERMS_URL)}>
            {t('common.terms') ?? 'Terms'}
          </Text>
          {'  '}
          <Text style={s.legalLink} onPress={() => Linking.openURL(PRIVACY_URL)}>
            {t('common.privacy') ?? 'Privacy'}
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgPage,
  },
  blob1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: colors.bgTint,
    opacity: 0.5,
    top: -80,
    right: -80,
  },
  blob2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.bgSoft,
    opacity: 0.6,
    bottom: 120,
    left: -60,
  },
  container: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 36,
    alignItems: 'center',
  },
  tagline: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    letterSpacing: 3.5,
    textTransform: 'uppercase',
    color: colors.primary,
    textAlign: 'center',
    marginTop: 4,
  },
  illustrationWrap: {
    marginTop: 28,
    width: 260,
    height: 220,
  },
  illustrationInner: {
    width: 260,
    height: 220,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.ink,
  },
  centerBag: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    alignItems: 'center',
    gap: 10,
    marginTop: 28,
    paddingHorizontal: 8,
  },
  headline: {
    fontFamily: fontFamily.display,
    fontSize: 34,
    color: colors.ink,
    textAlign: 'center',
    lineHeight: 40,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink2,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
  spacer: { flex: 1 },
  ctas: {
    width: '100%',
    gap: 10,
    paddingHorizontal: 0,
  },
  btnPrimary: {
    height: 52,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.primaryInk,
  },
  btnGhost: {
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line2,
    backgroundColor: colors.bgPaper,
  },
  btnGhostLabel: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 15,
    color: colors.ink2,
  },
  legal: {
    fontSize: 12,
    color: colors.ink3,
    textAlign: 'center',
    fontFamily: fontFamily.body,
    lineHeight: 18,
    marginTop: 14,
  },
  legalLink: {
    color: colors.primary,
    fontFamily: fontFamily.bodySemi,
  },
});
