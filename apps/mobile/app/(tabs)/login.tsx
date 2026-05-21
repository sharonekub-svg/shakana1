import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function LoginTab() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const navigated = useRef(false);
  useEffect(() => {
    if (navigated.current) return;
    navigated.current = true;
    router.replace(session ? '/profile' : '/(auth)/welcome');
  }, [router, session]);
  return <View />;
}
