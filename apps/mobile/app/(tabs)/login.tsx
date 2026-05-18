import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';

export default function LoginTab() {
  const session = useAuthStore((s) => s.session);
  return <Redirect href={session ? '/profile' : '/(auth)/welcome'} />;
}
