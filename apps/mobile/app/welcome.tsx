import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';

export default function SplashScreen() {
  const router = useRouter();
  const hydrated = useAuthStore((state) => state.hydrated);
  const session = useAuthStore((state) => state.session);
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, [spin]);

  useEffect(() => {
    if (!hydrated) return;
    if (session) {
      router.replace('/user');
    } else {
      router.replace('/(auth)/welcome');
    }
  }, [hydrated, router, session]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <View style={s.blob1} />
      <View style={s.blob2} />
      <View style={s.center}>
        <Text style={s.wordmark}>shakana</Text>
        <Text style={s.subtitle}>BUY TOGETHER · SAVE TOGETHER</Text>
        <Animated.View style={[s.spinner, { transform: [{ rotate }] }]} />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  blob1: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#FFFFFF',
    opacity: 0.06,
    top: -60,
    right: -60,
  },
  blob2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#FFFFFF',
    opacity: 0.04,
    bottom: 80,
    left: -40,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: fontFamily.display,
    fontSize: 56,
    color: colors.primaryInk,
    letterSpacing: -1,
  },
  subtitle: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 12,
    color: colors.primaryInk,
    opacity: 0.7,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 10,
  },
  spinner: {
    marginTop: 80,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: 'rgba(251,245,234,0.25)',
    borderTopColor: colors.primaryInk,
  },
});
