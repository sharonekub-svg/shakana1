import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily } from '@/theme/fonts';

type Props = {
  eyebrow?: string;
  title?: string;
  message?: string;
  detail?: string;
  actionLabel?: string;
  secondaryLabel?: string;
  onAction?: () => void;
  onSecondary?: () => void;
};

export function ErrorRecoveryState({
  eyebrow = 'SHAKANA',
  title = 'Something went wrong',
  message = 'We could not complete this step. Check your connection and try again.',
  detail,
  actionLabel = 'Try again',
  secondaryLabel,
  onAction,
  onSecondary,
}: Props) {
  return (
    <View style={styles.screen}>
      <View style={styles.algorithm}>
        <View style={styles.nodeLarge} />
        <View style={styles.nodeSmall} />
        <View style={styles.trackOne} />
        <View style={styles.trackTwo} />
        <View style={styles.trackThree} />
      </View>

      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{eyebrow}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.primary, pressed && { opacity: 0.82, transform: [{ scale: 0.98 }] }]}
        >
          <Text style={styles.primaryText}>{actionLabel}</Text>
        </Pressable>
        {secondaryLabel ? (
          <Pressable
            accessibilityRole="button"
            onPress={onSecondary}
            style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.72 }]}
          >
            <Text style={styles.secondaryText}>{secondaryLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: 520,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  algorithm: {
    position: 'absolute',
    width: 320,
    height: 320,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.08,
  },
  nodeLarge: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 2,
    borderColor: '#000000',
  },
  nodeSmall: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#000000',
  },
  trackOne: {
    position: 'absolute',
    width: 280,
    height: 1,
    backgroundColor: '#000000',
    transform: [{ rotate: '18deg' }],
  },
  trackTwo: {
    position: 'absolute',
    width: 250,
    height: 1,
    backgroundColor: '#000000',
    transform: [{ rotate: '-28deg' }],
  },
  trackThree: {
    position: 'absolute',
    width: 1,
    height: 280,
    backgroundColor: '#000000',
    transform: [{ rotate: '8deg' }],
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    padding: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E6E6',
    alignItems: 'center',
    gap: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 18 },
    elevation: 5,
  },
  badge: {
    minHeight: 34,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  badgeText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2,
    color: '#FFFFFF',
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    lineHeight: 31,
    color: '#000000',
    textAlign: 'center',
  },
  message: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    lineHeight: 23,
    color: '#4A4A4A',
    textAlign: 'center',
  },
  detail: {
    width: '100%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F4F4F4',
    color: '#111111',
    fontFamily: fontFamily.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  primary: {
    minHeight: 50,
    minWidth: 150,
    borderRadius: 999,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  primaryText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  secondary: {
    minHeight: 42,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: '#000000',
    textDecorationLine: 'underline',
  },
});
