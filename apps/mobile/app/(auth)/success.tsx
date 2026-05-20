import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { consumePendingInvite } from '@/lib/deeplinks';
import { consumePendingSharedProduct, peekPendingSharedProduct } from '@/lib/sharedProduct';
import { useLocale } from '@/i18n/locale';

function CheckIcon() {
  return (
    <Svg width={56} height={56} viewBox="0 0 44 44" fill="none">
      <Path
        d="M10 22l8 8 16-18"
        stroke={colors.primaryInk}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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

export default function Success() {
  const router = useRouter();
  const name = useAuthStore((s) => s.profile?.first_name ?? '');
  const { t } = useLocale();

  useEffect(() => {
    const timer = setTimeout(() => {
      (async () => {
        const pendingInvite = await consumePendingInvite();
        if (pendingInvite) {
          router.replace((/^\d{4}$/.test(pendingInvite) ? `/user?join=${pendingInvite}` : `/join/${pendingInvite}`) as any);
          return;
        }
        const shared = await peekPendingSharedProduct();
        if (shared) {
          await consumePendingSharedProduct().catch(() => {});
          router.replace({
            pathname: '/order/new',
            params: {
              url: shared.url,
              title: shared.title,
              source: shared.source,
            },
          });
          return;
        }
        router.replace('/how-it-works?onboarding=1');
      })().catch(() => {
        router.replace('/how-it-works?onboarding=1');
      });
    }, 2200);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <ScreenBase style={styles.screen}>
      <View style={styles.blob1} />
      <View style={styles.blob2} />

      <View style={styles.center}>
        <View style={styles.successCircle}>
          <CheckIcon />
        </View>

        <Text style={styles.title}>
          {t('auth.success.title', { first: name ? `, ${name}` : '' })}
        </Text>
        <Text style={styles.subtitle}>{t('auth.success.subtitle')}</Text>

        <View style={styles.giftCard}>
          <View style={styles.giftIcon}>
            <SparkIcon />
          </View>
          <View style={styles.giftText}>
            <Text style={styles.giftTitle}>Welcome gift</Text>
            <Text style={styles.giftSub}>₪10 off your first group order</Text>
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.btnPrimary, pressed && { opacity: 0.88 }]}
          onPress={() => router.replace('/how-it-works?onboarding=1')}
          accessibilityRole="button"
        >
          <Text style={styles.btnPrimaryLabel}>Explore stores</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btnGhost, pressed && { opacity: 0.75 }]}
          onPress={() => router.replace('/how-it-works?onboarding=1')}
          accessibilityRole="button"
        >
          <Text style={styles.btnGhostLabel}>See how it works</Text>
        </Pressable>
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 20,
    paddingBottom: 36,
  },
  blob1: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.bgTint,
    opacity: 0.5,
    top: -60,
    right: -60,
  },
  blob2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.bgSoft,
    opacity: 0.6,
    bottom: 100,
    left: -40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 8,
  },
  successCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 34,
    color: colors.ink,
    textAlign: 'center',
    lineHeight: 40,
    marginTop: 8,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink2,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },
  giftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgPaper,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    alignSelf: 'stretch',
    marginTop: 8,
  },
  giftIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftText: {
    flex: 1,
    gap: 2,
  },
  giftTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  giftSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
  },
  footer: {
    gap: 10,
    paddingTop: 8,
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
});
