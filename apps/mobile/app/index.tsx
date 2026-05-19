import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRootNavigationState, useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { colors } from '@/theme/tokens';

export default function Index() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const session = useAuthStore((s) => s.session);
  const hydrated = useAuthStore((s) => s.hydrated);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (!rootNavigationState?.key || !hydrated || redirectedRef.current) return;
    redirectedRef.current = true;
    router.replace(session ? '/(tabs)/building' : '/how-it-works');
  }, [hydrated, rootNavigationState?.key, router, session]);

  return (
    <View style={styles.loading}>
      <ActivityIndicator size="small" color={colors.mu} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
