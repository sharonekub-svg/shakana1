import { Stack } from 'expo-router';
import { colors } from '@/theme/tokens';

const STACK_OPTIONS = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.bg },
  animation: 'slide_from_right' as const,
};

export default function AuthLayout() {
  return <Stack screenOptions={STACK_OPTIONS} />;
}
