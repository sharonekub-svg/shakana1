import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

export default function HowItWorksTab() {
  const router = useRouter();
  const navigated = useRef(false);
  useEffect(() => {
    if (navigated.current) return;
    navigated.current = true;
    router.replace('/how-it-works');
  }, [router]);
  return <View />;
}
