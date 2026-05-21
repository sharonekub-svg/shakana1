import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { consumePendingInvite } from '@/lib/deeplinks';
import { consumePendingSharedProduct, peekPendingSharedProduct } from '@/lib/sharedProduct';

const D = {
  bg:      colors.bg,
  paper:   colors.s1,
  ink:     colors.tx,
  mu:      colors.mu,
  mu2:     colors.mu2,
  primary: colors.acc,
  br:      colors.br,
  accLight: colors.accLight,
} as const;

export default function Success() {
  const router = useRouter();
  const name = useAuthStore((s) => s.profile?.first_name ?? '');
  const building = useAuthStore((s) => s.profile?.building ?? 'your building');
  const city = useAuthStore((s) => s.profile?.city ?? '');
  const [navigating, setNavigating] = useState(false);

  const handleExplore = async () => {
    if (navigating) return;
    setNavigating(true);
    const pendingInvite = await consumePendingInvite();
    if (pendingInvite) {
      router.replace((/^\d{4}$/.test(pendingInvite) ? `/join/${pendingInvite}` : `/join/${pendingInvite}`) as any);
      return;
    }
    const shared = await peekPendingSharedProduct();
    if (shared) {
      await consumePendingSharedProduct().catch(() => {});
      router.replace({ pathname: '/order/new', params: { url: shared.url, title: shared.title, source: shared.source } });
      return;
    }
    router.replace('/(tabs)/merchant');
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      {/* Blobs */}
      <View style={s.blobTopRight} />
      <View style={s.blobBottomLeft} />

      <View style={s.container}>
        <View style={s.flex1}>
          {/* Check circle */}
          <View style={s.checkCircle}>
            <Svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="#FBF5EA" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M5 12l4 4L19 6" />
            </Svg>
          </View>

          {/* Heading */}
          <Text style={s.title}>
            {name ? `You're all set,\n${name}.` : "You're all set."}
          </Text>
          <Text style={s.sub}>
            {`We've added you to `}
            <Text style={s.subBold}>{`${building}${city ? ` · ${city}` : ''}`}</Text>
            {`. Neighbors are already saving on shipping.`}
          </Text>

          {/* Welcome gift card */}
          <View style={s.giftCard}>
            <View style={s.giftIcon}>
              <Text style={{ fontSize: 18 }}>✨</Text>
            </View>
            <View style={s.giftInfo}>
              <Text style={s.giftLabel}>Welcome gift</Text>
              <Text style={s.giftValue}>₪10 off your first group order</Text>
            </View>
          </View>
        </View>

        {/* Buttons */}
        <View style={s.buttons}>
          <Pressable
            style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.88 }, navigating && { opacity: 0.6 }]}
            onPress={handleExplore}
            disabled={navigating}
            accessibilityRole="button"
          >
            <Text style={s.btnPrimaryText}>Explore stores</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.btnGhost, pressed && { opacity: 0.7 }]}
            onPress={() => router.replace('/(tabs)/hiw' as any)}
            accessibilityRole="button"
          >
            <Text style={s.btnGhostText}>See how it works</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: D.bg },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 36,
  },
  flex1: { flex: 1, alignItems: 'center', textAlign: 'center' as any },

  blobTopRight: {
    position: 'absolute',
    top: -130,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#E6CFC9',
  },
  blobBottomLeft: {
    position: 'absolute',
    bottom: -80,
    left: -90,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#B58787',
    opacity: 0.4,
  },

  checkCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: D.primary,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.35,
    shadowRadius: 40,
    elevation: 14,
    marginTop: 12,
  },

  title: {
    fontFamily: fontFamily.display,
    fontSize: 34,
    lineHeight: 38,
    color: D.ink,
    textAlign: 'center',
    marginTop: 30,
  },
  sub: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: D.mu,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 14,
    maxWidth: 280,
  },
  subBold: { fontFamily: fontFamily.bodyBold, color: D.ink },

  giftCard: {
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: D.paper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: D.br,
    width: '100%',
  },
  giftIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftInfo: { flex: 1 },
  giftLabel: { fontFamily: fontFamily.body, fontSize: 12, color: D.mu2 },
  giftValue: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: D.ink, marginTop: 1 },

  buttons: { gap: 10 },
  btnPrimary: {
    height: 50,
    borderRadius: 999,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: '#FBF5EA' },
  btnGhost: {
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhostText: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: D.mu },
});
