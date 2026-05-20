import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { usePayForOrder } from '@/api/payments';
import { useOrder } from '@/api/orders';
import { calcCommission, formatAgorot } from '@/utils/format';
import { useUiStore } from '@/stores/uiStore';
import { usePaymentSettingsStore } from '@/stores/paymentSettingsStore';
import { useAuthStore } from '@/stores/authStore';
import { useLocale } from '@/i18n/locale';

function ShieldCheckIcon({ size = 22, color = colors.primary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2L3 6v6c0 5 4 9 9 10 5-1 9-5 9-10V6l-9-4z" />
      <Path d="M9 12l2 2 4-4" />
    </Svg>
  );
}

function LockIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.ink3} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2z" />
      <Path d="M7 11V7a5 5 0 0110 0v4" />
    </Svg>
  );
}

const TOTAL_STEPS = 3;

export default function Pay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const [guaranteeOpen, setGuaranteeOpen] = useState(false);
  const { data } = useOrder(id);
  const userId = useAuthStore((s) => s.user?.id);
  const pay = usePayForOrder(String(id));
  const pushToast = useUiStore((s) => s.pushToast);
  const paymentSettings = usePaymentSettingsStore((s) => s.settings);
  const loadPayments = usePaymentSettingsStore((s) => s.load);
  const paymentsHydrated = usePaymentSettingsStore((s) => s.hydrated);

  const order = data?.order;
  const me = data?.participants.find((p) => p.user_id === userId);
  const allItems = data?.items ?? [];
  const myItems = allItems.filter((item) => item.participant_id === me?.id);
  const myItemsAgorot = myItems.reduce((sum, item) => sum + Math.max(0, item.price_agorot ?? 0), 0);
  const groupTotalAgorot = allItems.reduce((sum, item) => sum + Math.max(0, item.price_agorot ?? 0), 0);
  const participantCount = data?.participants.length ?? 1;
  const readyPaymentMethods = Object.entries(paymentSettings).filter(([, method]) => method.enabled && method.link.trim().length > 0);
  const hasPaymentOption = readyPaymentMethods.length > 0;

  const breakdown = order && myItemsAgorot > 0
    ? calcCommission(myItemsAgorot, groupTotalAgorot, order.store_key ?? 'manual')
    : null;
  const amountAgorot = breakdown?.totalAgorot ?? me?.amount_agorot ?? 0;
  const canPay = Boolean(order && me && amountAgorot > 0);

  const estimatedShipping =
    typeof order?.estimated_shipping_agorot === 'number' && order.estimated_shipping_agorot > 0
      ? order.estimated_shipping_agorot
      : 3000;
  const splitShippingAgorot = Math.round(estimatedShipping / Math.max(1, participantCount));
  const productOnlyAgorot = amountAgorot - splitShippingAgorot;
  const groupDiscount = breakdown ? Math.max(0, myItemsAgorot - breakdown.totalAgorot + splitShippingAgorot) : 0;

  useEffect(() => {
    if (pay.isSuccess) router.replace(`/order/${id}/escrow`);
  }, [pay.isSuccess, id, router]);

  useEffect(() => {
    if (!paymentsHydrated) void loadPayments();
  }, [loadPayments, paymentsHydrated]);

  const go = async () => {
    if (!me) {
      pushToast('You need to join this order before paying.', 'error');
      router.replace(`/order/${id}`);
      return;
    }
    if (!hasPaymentOption) {
      pushToast('Add Bit, PayBox, Venmo, or another payment option first.', 'error');
      router.push('/profile/payment');
      return;
    }
    try {
      await pay.mutateAsync();
    } catch (e) {
      pushToast(e instanceof Error ? e.message : 'Payment failed.', 'error');
    }
  };

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <BackBtn onPress={() => router.back()} />
        <Text style={styles.headerKicker}>SHAKANA</Text>
        <View style={{ width: 40 }} />
      </View>

      {!order ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Step indicator */}
          <View style={styles.stepRow}>
            {Array.from({ length: TOTAL_STEPS }, (_, i) => (
              <View key={i} style={[styles.stepDot, i + 1 <= TOTAL_STEPS && styles.stepDotActive, i + 1 === TOTAL_STEPS && styles.stepDotCurrent]} />
            ))}
            <Text style={styles.stepLabel}>STEP {TOTAL_STEPS} OF {TOTAL_STEPS}</Text>
          </View>

          {/* Title */}
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Review & pay</Text>
            <Text style={styles.subtitle}>
              {order.store_label ? `${order.store_label} · ` : ''}{order.product_title ?? 'Your order'}
            </Text>
          </View>

          {/* Items list */}
          <View style={styles.itemsCard}>
            <Text style={styles.itemsCardTitle}>Your items</Text>
            {myItems.length === 0 ? (
              <View style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{order.product_title ?? 'Main product'}</Text>
                </View>
                <View style={styles.privateBadge}>
                  <LockIcon />
                  <Text style={styles.privateBadgeText}>PRIVATE</Text>
                </View>
                <Text style={styles.itemPrice}>{formatAgorot(order.product_price_agorot)}</Text>
              </View>
            ) : myItems.map((item, i) => (
              <View key={item.id} style={[styles.itemRow, i > 0 && styles.itemRowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName} numberOfLines={1}>{item.title}</Text>
                  {item.size ? <Text style={styles.itemMeta}>{item.size}</Text> : null}
                </View>
                <View style={styles.privateBadge}>
                  <LockIcon />
                  <Text style={styles.privateBadgeText}>PRIVATE</Text>
                </View>
                <Text style={styles.itemPrice}>{formatAgorot(item.price_agorot)}</Text>
              </View>
            ))}
          </View>

          {/* Cost breakdown */}
          <View style={styles.breakdownCard}>
            <Text style={styles.breakdownTitle}>Cost breakdown</Text>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Product price</Text>
              <Text style={styles.breakdownValue}>{formatAgorot(myItemsAgorot || order.product_price_agorot)}</Text>
            </View>
            {groupDiscount > 0 ? (
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, styles.breakdownLabelGreen]}>Group discount</Text>
                <Text style={[styles.breakdownValue, styles.breakdownValueGreen]}>−{formatAgorot(groupDiscount)}</Text>
              </View>
            ) : null}
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Split shipping ({participantCount} neighbors)</Text>
              <Text style={styles.breakdownValue}>{formatAgorot(splitShippingAgorot)}</Text>
            </View>
            <View style={styles.breakdownDivider} />
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabelTotal}>Total</Text>
              <Text style={styles.breakdownValueTotal}>{formatAgorot(amountAgorot)}</Text>
            </View>
          </View>

          {/* Payment methods */}
          {!hasPaymentOption ? (
            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>Payment option required</Text>
              <Text style={styles.warningBody}>
                Add Bit, PayBox, Venmo, or another payment option to continue.
              </Text>
              <Pressable onPress={() => router.push('/profile/payment')} style={styles.warningBtn} accessibilityRole="button">
                <Text style={styles.warningBtnText}>Set up payment</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.methodsCard}>
              <Text style={styles.methodsTitle}>Pay via</Text>
              {readyPaymentMethods.map(([key, method]) => (
                <Pressable
                  key={key}
                  style={styles.methodRow}
                  accessibilityRole="button"
                  onPress={() => {
                    if (/^https?:\/\//i.test(method.link)) void Linking.openURL(method.link);
                  }}
                >
                  <Text style={styles.methodName}>{key.toUpperCase()}</Text>
                  <Text style={styles.methodLink} numberOfLines={1}>{method.link}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* Escrow guarantee */}
          <Pressable
            accessibilityRole="button"
            onPress={() => setGuaranteeOpen(true)}
            style={({ pressed }) => [styles.guaranteeCard, pressed && { opacity: 0.92 }]}
          >
            <View style={styles.guaranteeIcon}>
              <ShieldCheckIcon size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.guaranteeTitle}>
                {isHe ? 'מוגן בנאמנות Stripe' : 'Protected by Stripe escrow'}
              </Text>
              <Text style={styles.guaranteeBody}>
                {isHe
                  ? 'אם המוצר לא יגיע — תקבל החזר מלא. המוכר עוד לא קיבל כסף.'
                  : "If your item doesn't arrive, you get a full refund. The seller hasn't been paid yet."}
              </Text>
            </View>
            <Text style={styles.guaranteeChevron}>{isHe ? '‹' : '›'}</Text>
          </Pressable>

          {/* Fine print */}
          <View style={styles.finePrintRow}>
            <LockIcon />
            <Text style={styles.finePrint}>
              Your order details are private. Neighbors only see the group total. Minimum 5 neighbors required for free shipping.
            </Text>
          </View>

          {/* CTA */}
          <Pressable
            accessibilityRole="button"
            onPress={() => void go()}
            disabled={(!canPay && hasPaymentOption) || pay.isPending}
            style={({ pressed }) => [
              styles.payBtn,
              (!canPay && hasPaymentOption) && styles.payBtnDisabled,
              pressed && canPay && { opacity: 0.92 },
            ]}
          >
            <Text style={styles.payBtnText}>
              {pay.isPending
                ? 'Processing...'
                : !hasPaymentOption
                  ? 'Add payment option'
                  : `Pay ${formatAgorot(amountAgorot)} & join group`}
            </Text>
          </Pressable>

        </ScrollView>
      )}

      <Modal visible={guaranteeOpen} transparent animationType="fade" onRequestClose={() => setGuaranteeOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setGuaranteeOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalIconWrap}>
              <ShieldCheckIcon size={32} color={colors.primary} />
            </View>
            <Text style={styles.modalTitle}>
              {isHe ? 'איך הכסף שלך מוגן' : 'How your money is protected'}
            </Text>
            <View style={{ gap: 14 }}>
              {(isHe
                ? [
                    { n: '1', t: 'הכסף מועבר ל-Stripe', b: 'התשלום נשמר בנאמנות אצל Stripe — לא אצל שכנה, לא אצל מארגן ההזמנה.' },
                    { n: '2', t: 'ההזמנה נשלחת', b: 'המוכר מקבל את ההזמנה ושולח. אם הוא לא שולח — הכסף לא משוחרר.' },
                    { n: '3', t: 'אישור קבלה', b: 'אחרי שתאשר באפליקציה שהמוצר הגיע — Stripe משחרר את התשלום למוכר.' },
                    { n: '4', t: 'בעיה? החזר מלא', b: 'אם המוצר לא מגיע או פגום — פותח דיווח. הכסף חוזר אליך כי המוכר עוד לא קיבל אותו.' },
                  ]
                : [
                    { n: '1', t: 'Money goes to Stripe', b: 'Your payment is held in escrow by Stripe — not by Shakana, not by the order organiser.' },
                    { n: '2', t: 'Order ships', b: 'The seller receives the order and ships it. If they never ship, the money is never released.' },
                    { n: '3', t: 'You confirm receipt', b: 'When you confirm in the app that the item arrived, Stripe releases payment to the seller.' },
                    { n: '4', t: 'Problem? Full refund', b: "If the item never arrives or is damaged, you file a dispute. You get refunded because the seller hasn't been paid yet." },
                  ]
              ).map((step) => (
                <View key={step.n} style={styles.modalStep}>
                  <View style={styles.modalStepNum}>
                    <Text style={styles.modalStepNumText}>{step.n}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.modalStepTitle}>{step.t}</Text>
                    <Text style={styles.modalStepBody}>{step.b}</Text>
                  </View>
                </View>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setGuaranteeOpen(false)}
              style={({ pressed }) => [styles.modalCta, pressed && { opacity: 0.92 }]}
            >
              <Text style={styles.modalCtaText}>{isHe ? 'הבנתי' : 'Got it'}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerKicker: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 48,
    gap: 16,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.line,
  },
  stepDotActive: {
    backgroundColor: colors.primary,
    opacity: 0.4,
  },
  stepDotCurrent: {
    opacity: 1,
    width: 22,
    borderRadius: 4,
  },
  stepLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.6,
    color: colors.mauve,
    marginLeft: 4,
  },
  titleBlock: { gap: 6 },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
    lineHeight: 20,
  },
  itemsCard: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 0,
    ...shadow.card,
  },
  itemsCardTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
    marginBottom: 14,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  itemRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  itemName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink,
  },
  itemMeta: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    marginTop: 2,
  },
  privateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.bgSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  privateBadgeText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
    color: colors.ink3,
  },
  itemPrice: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink,
  },
  breakdownCard: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 12,
    ...shadow.card,
  },
  breakdownTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  breakdownLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
    flex: 1,
  },
  breakdownLabelGreen: {
    color: colors.leaf,
  },
  breakdownValue: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  breakdownValueGreen: {
    color: colors.leaf,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 2,
  },
  breakdownLabelTotal: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.ink,
    flex: 1,
  },
  breakdownValueTotal: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.ink,
  },
  warningCard: {
    backgroundColor: colors.bgPage,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 8,
  },
  warningTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink,
  },
  warningBody: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
    lineHeight: 20,
  },
  warningBtn: {
    marginTop: 4,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
  },
  warningBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primaryInk,
  },
  methodsCard: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 10,
    ...shadow.card,
  },
  methodsTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  methodRow: {
    gap: 4,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  methodName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  methodLink: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.primary,
  },
  finePrintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
  },
  finePrint: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.mauve,
    lineHeight: 18,
    flex: 1,
  },
  payBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 4,
    ...shadow.cta,
  },
  payBtnDisabled: {
    backgroundColor: colors.line2,
  },
  payBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
  guaranteeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgTint,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.mauve,
    padding: 14,
  },
  guaranteeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.bgPaper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guaranteeTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
    marginBottom: 3,
  },
  guaranteeBody: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    lineHeight: 17,
  },
  guaranteeChevron: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 20,
    color: colors.ink3,
    paddingHorizontal: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(43,26,24,0.55)',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.bgPaper,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 18,
  },
  modalIconWrap: {
    alignSelf: 'flex-start',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    color: colors.ink,
  },
  modalStep: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  modalStepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalStepNumText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primaryInk,
  },
  modalStepTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  modalStepBody: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
    lineHeight: 19,
  },
  modalCta: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 6,
  },
  modalCtaText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
  },
});
