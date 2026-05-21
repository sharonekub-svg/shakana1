import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { useAuthStore } from '@/stores/authStore';
import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

function SpinnerRing() {
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48" fill="none">
      <Circle cx={24} cy={24} r={20} stroke="rgba(251,245,234,0.18)" strokeWidth={3} />
      <Circle
        cx={24}
        cy={24}
        r={20}
        stroke="rgba(251,245,234,0.75)"
        strokeWidth={3}
        strokeDasharray="32 94"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function Index() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const hydrated = useAuthStore((s) => s.hydrated);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (!hydrated || redirectedRef.current) return;
    redirectedRef.current = true;
    router.replace(session ? '/(tabs)/merchant' : '/(auth)/welcome');
  }, [hydrated, router, session]);

  return (
    <View style={styles.container}>
      {/* Decorative blobs */}
      <View style={styles.blobTopRight} />
      <View style={styles.blobBottomLeft} />

      <View style={styles.content}>
        <Text style={styles.wordmark}>shakana</Text>
        <Text style={styles.tagline}>buy together · save together</Text>
        <View style={styles.spinnerWrap}>
          <SpinnerRing />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.acc,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  blobTopRight: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(251,245,234,0.06)',
  },
  blobBottomLeft: {
    position: 'absolute',
    bottom: -100,
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(251,245,234,0.05)',
  },
  content: {
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    fontFamily: fontFamily.display,
    fontSize: 56,
    color: colors.s1,
    letterSpacing: 2,
  },
  tagline: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
    color: 'rgba(251,245,234,0.65)',
  },
  spinnerWrap: {
    marginTop: 28,
    opacity: 0.9,
  },
});
