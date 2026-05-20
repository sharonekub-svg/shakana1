import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useOrder } from '@/api/orders';
import { formatAgorot } from '@/utils/format';
import { useUiStore } from '@/stores/uiStore';
import { useState } from 'react';

function CheckmarkSvg() {
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44" fill="none">
      <Path
        d="M8 22l10 10 18-20"
        stroke={colors.primaryInk}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24" fill={filled ? colors.gold : 'none'} stroke={filled ? colors.gold : colors.line2} strokeWidth={1.5}>
      <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </Svg>
  );
}

export default function Complete() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading } = useOrder(id);
  const pushToast = useUiStore((s) => s.pushToast);
  const [rating, setRating] = useState(0);

  if (isLoading || !data) {
    return (
      <ScreenBase style={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </ScreenBase>
    );
  }

  const openProduct = async () => {
    try {
      await Linking.openURL(data.order.product_url);
    } catch {
      pushToast('Could not open the product page.', 'error');
    }
  };

  const participantCount = data.participants.length;
  const estimatedShipping = data.order.estimated_shipping_agorot ?? 3000;
  const splitShipping = Math.round(estimatedShipping / Math.max(1, participantCount));
  const shippingSaved = Math.max(0, estimatedShipping - splitShipping);
  const totalPaid = data.order.product_price_agorot;

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* Decorative blob bottom-left */}
      <View style={styles.blobBottomLeft} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Centered content */}
        <View style={styles.centerContent}>
          <View style={styles.successCircle}>
            <CheckmarkSvg />
          </View>
          <Text style={styles.title}>Order complete!</Text>
          <Text style={styles.sub}>
            Your shipment arrived and all members confirmed receipt. Great group buy!
          </Text>

          {/* Summary card */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{participantCount} items received</Text>
              <Text style={styles.summaryValue}>{formatAgorot(totalPaid)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping (split ÷ {participantCount})</Text>
              <Text style={styles.summaryValue}>{formatAgorot(splitShipping)}</Text>
            </View>
            {shippingSaved > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Saved with group</Text>
                <Text style={[styles.summaryValue, styles.summaryValueLeaf]}>− {formatAgorot(shippingSaved)}</Text>
              </View>
            )}
            <View style={styles.summaryDivider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabelBold}>Paid</Text>
              <Text style={styles.summaryTotal}>{formatAgorot(totalPaid)}</Text>
            </View>
          </View>

          {/* Rating */}
          <View style={styles.ratingSection}>
            <Text style={styles.ratingQuestion}>How was your group experience?</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  accessibilityRole="button"
                  onPress={() => setRating(star)}
                >
                  <StarIcon filled={star <= rating} />
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Done button */}
      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/orders')}
          style={styles.doneBtn}
        >
          <Text style={styles.doneBtnText}>Done</Text>
        </Pressable>
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  blobBottomLeft: {
    position: 'absolute',
    bottom: -60,
    left: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.bgTint,
    opacity: 0.5,
  },
  scroll: {
    paddingHorizontal: 28,
    paddingTop: 48,
  },
  centerContent: {
    alignItems: 'center',
    gap: 16,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.leaf,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.leaf,
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 12,
  },
  sub: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.ink3,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 16,
    gap: 10,
    ...shadow.card,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
  },
  summaryLabelBold: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink,
  },
  summaryValue: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  summaryValueLeaf: {
    color: colors.leaf,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 2,
  },
  summaryTotal: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
  },
  ratingSection: {
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  ratingQuestion: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 36,
    backgroundColor: colors.bgPage,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  doneBtn: {
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  doneBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.3,
  },
});
