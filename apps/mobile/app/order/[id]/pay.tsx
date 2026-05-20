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

function ShieldIcon({ size = 24, color = colors.primary }: { size?: number; color?: string }) {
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

function RadioCircle({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected && <View style={styles.radioDot} />}
    </View>
  );
}

const TOTAL_STEPS = 3;

export default function Pay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const [guaranteeOpen, setGuaranteeOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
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
  const groupDiscount = breakdown ? Math.max(0, myItemsAgorot - breakdown.totalAgorot + splitShippingAgorot) : 0;

  useEffect(() => {
    if (pay.isSuccess) router.replace(`/order/${id}/escrow`);
  }, [pay.isSuccess, id, router]);

  useEffect(() => {
    if (!paymentsHydrated) void loadPayments();
  }, [loadPayments, paymentsHydrated]);

  useEffect(() => {
    const first = readyPaymentMethods[0];
    if (first && !selectedMethod) {
      setSelectedMethod(first[0]);
    }
  }, [readyPaymentMethods, selectedMethod]);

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

  const orderName = order?.product_title ?? (isHe ? 'הזמנה' : 'Order');
  const groupName = order?.store_label ? `${order.store_label} group` : (isHe ? 'קבוצה' : 'group');

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* TopBar */}
      <View style={styles.header}>
        <BackBtn onPress={() => router.back()} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{isHe ? 'שלם פריטים' : 'Pay your items'}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {groupName} · {formatAgorot(amountAgorot)}
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {!order ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Payment method heading */}
          <Text style={styles.methodHeading}>{isHe ? 'אמצעי תשלום' : 'Payment method'}</Text>

          {/* Payment methods list */}
          {!hasPaymentOption ? (
            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>{isHe ? 'נדרש אמצעי תשלום' : 'Payment option required'}</Text>
              <Text style={styles.warningBody}>
                {isHe ? 'הוסף Bit, PayBox, Venmo, או אמצעי תשלום אחר כדי להמשיך.' : 'Add Bit, PayBox, Venmo, or another payment option to continue.'}
              </Text>
              <Pressable onPress={() => router.push('/profile/payment')} style={styles.warningBtn} accessibilityRole="button">
                <Text style={styles.warningBtnText}>{isHe ? 'הגדר תשלום' : 'Set up payment'}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.methodsList}>
              {readyPaymentMethods.map(([key, method]) => {
                const isSelected = selectedMethod === key;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    onPress={() => {
                      setSelectedMethod(key);
                      if (/^https?:\/\//i.test(method.link)) void Linking.openURL(method.link);
                    }}
                    style={[styles.methodCard, isSelected && styles.methodCardSelected]}
                  >
                    <View style={styles.methodIcon}>
                      <Text style={styles.methodIconText}>{key.slice(0, 2).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.methodName}>{key.toUpperCase()}</Text>
                      <Text style={styles.methodSub} numberOfLines={1}>{method.link}</Text>
                    </View>
                    <RadioCircle selected={isSelected} />
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Escrow info */}
          <Pressable
            accessibilityRole="button"
            onPress={() => setGuaranteeOpen(true)}
            style={styles.escrowCard}
          >
            <View style={styles.escrowIconWrap}>
              <ShieldIcon size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.escrowTitle}>
                {isHe ? 'מוחזק בנאמנות.' : 'Held in escrow.'}
              </Text>
              <Text style={styles.escrowBody}>
                {isHe
                  ? 'הכסף מועבר ל-Stripe — לא למוכר — עד לאישור קבלה.'
                  : 'Money goes to Stripe — not the seller — until delivery is confirmed.'}
              </Text>
            </View>
          </Pressable>

          {/* Cost breakdown */}
          <View style={styles.breakdownCard}>
            <Text style={styles.breakdownTitle}>{isHe ? 'פירוט עלויות' : 'Cost breakdown'}</Text>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>{isHe ? 'מחיר מוצר' : 'Product price'}</Text>
              <Text style={styles.breakdownValue}>{formatAgorot(myItemsAgorot || order.product_price_agorot)}</Text>
            </View>
            {groupDiscount > 0 ? (
              <View style={styles.breakdownRow}>
                <Text style={[styles.breakdownLabel, { color: colors.leaf }]}>{isHe ? 'הנחת קבוצה' : 'Group discount'}</Text>
                <Text style={[styles.breakdownValue, { color: colors.leaf }]}>−{formatAgorot(groupDiscount)}</Text>
              </View>
            ) : null}
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {isHe ? `משלוח מפוצל (${participantCount} שכנים)` : `Split shipping (${participantCount} neighbors)`}
              </Text>
              <Text style={styles.breakdownValue}>{formatAgorot(splitShippingAgorot)}</Text>
            </View>
            <View style={styles.breakdownDivider} />
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabelBold}>{isHe ? 'סה״כ' : 'Total'}</Text>
              <Text style={styles.breakdownTotal}>{formatAgorot(amountAgorot)}</Text>
            </View>
          </View>

          {/* Fine print */}
          <View style={styles.finePrintRow}>
            <LockIcon />
            <Text style={styles.finePrint}>
              {isHe
                ? 'פרטי ההזמנה שלך פרטיים. שכנים רואים רק את הסכום הכולל.'
                : 'Your order details are private. Neighbors only see the group total.'}
            </Text>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void go()}
          disabled={(!canPay && hasPaymentOption) || pay.isPending}
          style={[
            styles.payBtn,
            (!canPay && hasPaymentOption) && styles.payBtnDisabled,
          ]}
        >
          <Text style={styles.payBtnText}>
            {pay.isPending
              ? (isHe ? 'מעבד...' : 'Processing...')
              : !hasPaymentOption
                ? (isHe ? 'הוסף אמצעי תשלום' : 'Add payment option')
                : `${isHe ? 'אשר והצטרף ·' : 'Confirm & join ·'} ${formatAgorot(amountAgorot)}`}
          </Text>
        </Pressable>
      </View>

      {/* Guarantee Modal */}
      <Modal visible={guaranteeOpen} transparent animationType="fade" onRequestClose={() => setGuaranteeOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setGuaranteeOpen(false)}>
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalIconWrap}>
              <ShieldIcon size={32} color={colors.primary} />
            </View>
            <Text style={styles.modalTitle}>
              {isHe ? 'איך הכסף שלך מוגן' : 'How your money is protected'}
            </Text>
            <View style={{ gap: 14 }}>
              {(isHe
                ? [
                    { n: '1', t: 'הכסף מועבר ל-Stripe', b: 'התשלום נשמר בנאמנות אצל Stripe.' },
                    { n: '2', t: 'ההזמנה נשלחת', b: 'המוכר מקבל את ההזמנה ושולח. אם הוא לא שולח — הכסף לא משוחרר.' },
                    { n: '3', t: 'אישור קבלה', b: 'אחרי שתאשר שהמוצר הגיע — Stripe משחרר את התשלום למוכר.' },
                    { n: '4', t: 'בעיה? החזר מלא', b: 'אם המוצר לא מגיע — הכסף חוזר אליך.' },
                  ]
                : [
                    { n: '1', t: 'Money goes to Stripe', b: 'Your payment is held in escrow by Stripe — not by Shakana.' },
                    { n: '2', t: 'Order ships', b: "If they never ship, the money is never released." },
                    { n: '3', t: 'You confirm receipt', b: 'When you confirm the item arrived, Stripe releases payment to the seller.' },
                    { n: '4', t: 'Problem? Full refund', b: "If the item never arrives, you file a dispute and get refunded." },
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
              style={styles.modalCta}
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
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  headerSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    marginTop: 1,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 14,
  },
  methodHeading: {
    fontFamily: fontFamily.display,
    fontSize: 17,
    color: colors.ink,
    marginBottom: -4,
  },
  methodsList: {
    gap: 8,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    padding: 12,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  methodCardSelected: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  methodIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodIconText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    color: colors.ink2,
  },
  methodName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  methodSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
    marginTop: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.line2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  escrowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgTint,
    borderRadius: 22,
    padding: 14,
  },
  escrowIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgPaper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escrowTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primary,
    marginBottom: 2,
  },
  escrowBody: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 17,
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
  breakdownLabelBold: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.ink,
    flex: 1,
  },
  breakdownValue: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 2,
  },
  breakdownTotal: {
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
  finePrintRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  finePrint: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    lineHeight: 18,
    flex: 1,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
    backgroundColor: colors.bgPage,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  payBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 16,
    alignItems: 'center',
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
