import { useEffect, useRef } from 'react';
import { useRootNavigationState, useRouter } from 'expo-router';

import { useAuthStore } from '@/stores/authStore';

export default function MissingRouteFallback() {
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const session = useAuthStore((s) => s.session);
  const redirectedRef = useRef(false);

  useEffect(() => {
    if (!rootNavigationState?.key || redirectedRef.current) return;
    redirectedRef.current = true;
    router.replace(session ? '/(tabs)/building' : '/welcome');
  }, [rootNavigationState?.key, router, session]);

  return null;
}

