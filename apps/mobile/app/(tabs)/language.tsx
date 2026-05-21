import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

export default function LanguageTab() {
  const router = useRouter();
  const navigated = useRef(false);
  useEffect(() => {
    if (navigated.current) return;
    navigated.current = true;
    router.replace('/(tabs)/building');
  }, [router]);
  return <View />;
}
