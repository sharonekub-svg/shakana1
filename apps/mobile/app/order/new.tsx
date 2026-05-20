import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { colors } from '@/theme/tokens';

export default function OrderNewRedirect() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const navigated = useRef(false);

  useEffect(() => {
    if (navigated.current) return;
    navigated.current = true;
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') query.set(key, value);
    }
    const suffix = query.toString();
    const href = (suffix ? `/new-order?${suffix}` : '/new-order') as Href;
    router.replace(href);
  }, [router, params]);

  return (
    <View style={styles.loading}>
      <ActivityIndicator size="small" color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPage,
  },
});
