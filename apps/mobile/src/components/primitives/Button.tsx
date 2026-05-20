import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

type Props = {
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  label: string;
  testID?: string;
};

export function PrimaryBtn({ onPress, disabled, loading, label, testID }: Props) {
  const isOff = disabled || loading;
  return (
    <Pressable
      testID={testID}
      onPress={isOff ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff }}
      style={({ pressed }) => [
        styles.primary,
        shadow.cta,
        isOff && styles.primaryOff,
        pressed && !isOff && { transform: [{ scale: 0.97 }], opacity: 0.82 },
      ]}
    >
      {loading && <ActivityIndicator size="small" color={colors.ink3} style={{ marginEnd: 8 }} />}
      <Text style={[styles.primaryLabel, isOff && { color: colors.ink3 }]}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryBtn({
  label,
  onPress,
  testID,
  leading,
}: {
  label: string;
  onPress?: () => void;
  testID?: string;
  leading?: React.ReactNode;
}) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.secondary,
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      {leading ? <View style={{ marginEnd: 10 }}>{leading}</View> : null}
      <Text style={styles.secondaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function TextBtn({
  label,
  onPress,
  small = false,
}: {
  label: string;
  onPress?: () => void;
  small?: boolean;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Text
        style={{
          color: colors.primary,
          fontSize: small ? 12 : 14,
          fontFamily: fontFamily.bodySemi,
          paddingVertical: 8,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function PillCta({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress?: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        shadow.cta,
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <Text style={styles.pillLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    width: '100%',
    height: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: 20,
  },
  primaryOff: { backgroundColor: colors.line2, shadowOpacity: 0 },
  primaryLabel: {
    color: colors.primaryInk,
    fontSize: 16,
    fontFamily: fontFamily.bodyBold,
    letterSpacing: 0.2,
  },
  secondary: {
    width: '100%',
    height: 50,
    borderRadius: radii.pill,
    backgroundColor: 'transparent',
    borderColor: colors.line2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: 18,
  },
  secondaryLabel: {
    color: colors.ink,
    fontSize: 16,
    fontFamily: fontFamily.bodyBold,
  },
  pill: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignSelf: 'center',
  },
  pillLabel: {
    color: colors.primaryInk,
    fontSize: 15,
    fontFamily: fontFamily.bodyBold,
  },
});
