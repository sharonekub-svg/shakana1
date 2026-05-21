import { Stack } from 'expo-router';

const STACK_OPTIONS = { headerShown: false };

export default function OrderLayout() {
  return <Stack screenOptions={STACK_OPTIONS} />;
}
