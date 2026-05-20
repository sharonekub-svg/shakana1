import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { PrimaryBtn } from '@/components/primitives/Button';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useConfirmDelivery, useOrder, useRefundOrder, useUpdateDelivery, type DeliveryAction } from '@/api/orders';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';
import { formatAgorot } from '@/utils/format';
import type { Participant, ShippingStatus, TrackingEvent } from '@/types/domain';

function ShieldIcon({ size = 32, color = colors.primary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 2L3 6v6c0 5 4 9 9 10 5-1 9-5 9-10V6l-9-4z" />
      <Path d="M9 12l2 2 4-4" />
    </Svg>
  );
}

function ReceiptIcon({ size = 18, color = colors.ink3 }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
      <Path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
    </Svg>
  );
}

const statusLabelsHe: Record<ShippingStatus, string> = {
  not_shipped: 'ממתין לשליחה מהחנות',
  shipped: 'ההזמנה נשלחה',
  ready_for_pickup: 'מוכן לאיסוף',
  picked_up: 'נאסף',
  ready_for_distribution: 'מוכן לחלוקה',
};

const statusLabelsEn: Record<ShippingStatus, string> = {
  not_shipped: 'Awaiting shipment from store',
  shipped: 'Order shipped',
  ready_for_pickup: 'Ready for pickup',
  picked_up: 'Picked up',
  ready_for_distribution: 'Ready for distribution',
};

const nextActionsHe: Partial<Record<ShippingStatus, { action: DeliveryAction; label: string }>> = {
  not_shipped: { action: 'mark_shipped', label: 'סמן כנשלח' },
  shipped: { action: 'mark_ready_for_pickup', label: 'סמן כמוכן לאיסוף' },
  ready_for_pickup: { action: 'mark_picked_up', label: 'סמן כנאסף' },
  picked_up: { action: 'mark_ready_for_distribution', label: 'מוכן לחלוקה' },
};

const nextActionsEn: Partial<Record<ShippingStatus, { action: DeliveryAction; label: string }>> = {
  not_shipped: { action: 'mark_shipped', label: 'Mark as shipped' },
  shipped: { action: 'mark_ready_for_pickup', label: 'Mark as ready for pickup' },
  ready_for_pickup: { action: 'mark_picked_up', label: 'Mark as picked up' },
  picked_up: { action: 'mark_ready_for_distribution', label: 'Ready for distribution' },
};

const ESCROW_STEPS_EN = [
  { title: 'Payment received', desc: 'Your payment was held safely by Stripe.' },
  { title: 'Order placed', desc: 'The group order was placed with the store.' },
  { title: 'Shipping in progress', desc: 'Your order is on its way to the pickup point.' },
  { title: 'Confirm & release', desc: 'Once you confirm receipt, funds are released to the seller.' },
];

const ESCROW_STEPS_HE = [
  { title: 'תשלום התקבל', desc: 'התשלום שלך מוחזק בבטחה אצל Stripe.' },
  { title: 'ההזמנה בוצעה', desc: 'ההזמנה הקבוצתית בוצעה מול החנות.' },
  { title: 'משלוח בדרך', desc: 'ההזמנה בדרך לנקודת האיסוף.' },
  { title: 'אישור ושחרור', desc: 'לאחר אישור הקבלה, הכסף ישוחרר למוכר.' },
];

export default function Escrow() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading } = useOrder(id);
  const userId = useAuthStore((s) => s.user?.id);
  const confirm = useConfirmDelivery();
  const updateDelivery = useUpdateDelivery();
  const refund = useRefundOrder();
  const pushToast = useUiStore((s) => s.pushToast);
  const { language } = useLocale();
  const isHe = language === 'he';
  const statusLabels = isHe ? statusLabelsHe : statusLabelsEn;
  const nextActions = isHe ? nextActionsHe : nextActionsEn;
  const [confirmRefund, setConfirmRefund] = useState(false);

  const order = data?.order;
  const participants = data?.participants ?? [];
  const trackingEvents = data?.trackingEvents ?? [];
  const paidCount = participants.filter((p) => p.status === 'paid').length;
  const total = order?.max_participants ?? 0;
  const allPaid = total > 0 && paidCount >= total;
  const shippingStatus = order?.shipping_status ?? 'not_shipped';
  const isCreator = Boolean(order && userId === order.creator_id);
  const isPickupManager = Boolean(order && userId === order.pickup_responsible_user_id);
  const canManageDelivery = isCreator || isPickupManager;
  const me = participants.find((p) => p.user_id === userId);
  const allDelivered = participants.filter((p) => p.status === 'paid').every((p) => Boolean(p.delivered_to_user_at));
  const allReceived = participants.filter((p) => p.status === 'paid').every((p) => Boolean(p.received_confirmed_at));

  const createdAt = order?.created_at ? new Date(order.created_at) : null;
  const refundDeadline = createdAt ? new Date(createdAt.getTime() + 14 * 24 * 60 * 60 * 1000) : null;
  const daysLeft = refundDeadline ? Math.ceil((refundDeadline.getTime() - Date.now()) / (24 * 60 * 60 * 1000)) : 0;
  const withinRefundWindow = daysLeft > 0;

  const runAction = async (action: DeliveryAction, participantId?: string) => {
    if (!order) return;
    try {
      await updateDelivery.mutateAsync({ orderId: order.id, action, participantId });
      pushToast(isHe ? 'הסטטוס עודכן.' : 'Status updated.', 'success');
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : isHe ? 'לא הצלחנו לעדכן את הסטטוס.' : 'Could not update status.',
        'error',
      );
    }
  };

  const onReceived = async () => {
    if (!order) return;
    try {
      const result = await confirm.mutateAsync(order.id);
      if (result.completed) {
        router.replace(`/order/${order.id}/complete`);
      } else {
        pushToast(
          isHe ? 'אישור קבלה נשמר. ממתין לשאר הקבוצה.' : 'Delivery confirmed. Waiting for the rest of the group.',
          'success',
        );
      }
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : isHe ? 'לא הצלחנו לאשר קבלה.' : 'Could not confirm delivery.',
        'error',
      );
    }
  };

  const onCancelOrder = async () => {
    if (!order) return;
    try {
      await refund.mutateAsync(order.id);
      pushToast(
        isHe ? 'ההזמנה בוטלה. ההחזרים מתבצעים.' : 'Order cancelled. Refunds in progress.',
        'success',
      );
      router.replace('/(tabs)/orders');
    } catch (e) {
      pushToast(
        e instanceof Error ? e.message : isHe ? 'לא הצלחנו לבטל את ההזמנה.' : 'Could not cancel the order.',
        'error',
      );
    }
  };

  if (isLoading || !order) {
    return (
      <ScreenBase style={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </ScreenBase>
    );
  }

  const next = nextActions[shippingStatus];
  const canConfirmReceived =
    me?.status === 'paid' && Boolean(me.delivered_to_user_at) && !me.received_confirmed_at;

  const escrowSteps = isHe ? ESCROW_STEPS_HE : ESCROW_STEPS_EN;
  const STATUS_ORDER: ShippingStatus[] = ['not_shipped', 'shipped', 'ready_for_pickup', 'picked_up', 'ready_for_distribution'];
  const currentStepIdx = STATUS_ORDER.indexOf(shippingStatus);

  const orderRef = `SH·${order.id.slice(0, 4).toUpperCase()}`;

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* TopBar */}
      <View style={styles.header}>
        <BackBtn onPress={() => router.replace('/(tabs)/orders')} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{isHe ? 'נאמנות' : 'Escrow'}</Text>
          <Text style={styles.headerSub}>{isHe ? `הזמנה ${orderRef}` : `Order ${orderRef}`}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Hero card */}
        <View style={styles.heroCard}>
          <View style={styles.shieldCircle}>
            <ShieldIcon size={32} color={colors.primary} />
          </View>
          <Text style={styles.heroTitle}>{isHe ? 'הכסף שלך בטוח.' : 'Your money is safe.'}</Text>
          <Text style={styles.heroPara}>
            {isHe
              ? `${formatAgorot(order.product_price_agorot)} מוחזקים בנאמנות אצל Stripe. הכסף ישוחרר למוכר רק לאחר שתאשר קבלת ההזמנה.`
              : `${formatAgorot(order.product_price_agorot)} is held in escrow by Stripe. Funds will only be released to the seller after you confirm receipt.`}
          </Text>
        </View>

        {/* How escrow works */}
        <View style={styles.stepsSection}>
          <Text style={styles.stepsLabel}>{isHe ? 'איך הנאמנות עובדת' : 'HOW ESCROW WORKS'}</Text>
          <View style={styles.stepsList}>
            {escrowSteps.map((step, i) => {
              const isDone = i < currentStepIdx + 1;
              const isActive = i === currentStepIdx;
              return (
                <View key={i} style={styles.stepRow}>
                  <View style={[
                    styles.stepCircle,
                    isDone && styles.stepCircleDone,
                    isActive && styles.stepCircleActive,
                  ]}>
                    <Text style={[
                      styles.stepNum,
                      isDone && styles.stepNumDone,
                    ]}>{i + 1}</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={[styles.stepTitle, !isDone && styles.stepTitlePending]}>{step.title}</Text>
                    <Text style={styles.stepDesc}>{step.desc}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Shipping status / delivery management */}
        {canManageDelivery && next ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'סטטוס משלוח' : 'SHIPPING STATUS'}</Text>
            <Text style={styles.cardTitle}>{statusLabels[shippingStatus]}</Text>
            <TrackingTimeline events={trackingEvents} shippingStatus={shippingStatus} statusLabels={statusLabels} isHe={isHe} />
            <PrimaryBtn
              label={next.label}
              onPress={() => runAction(next.action)}
              loading={updateDelivery.isPending}
              disabled={!allPaid}
            />
          </View>
        ) : null}

        {/* Distribution */}
        {shippingStatus === 'ready_for_distribution' ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'חלוקה' : 'DISTRIBUTION'}</Text>
            <Text style={styles.cardTitle}>
              {isHe ? 'העבר פריטים למשתתפים' : 'Hand out items to participants'}
            </Text>
            {participants.filter((p) => p.status === 'paid').map((p, index) => (
              <ParticipantDeliveryRow
                key={p.id}
                participant={p}
                index={index}
                isMe={p.user_id === userId}
                canManage={canManageDelivery}
                loading={updateDelivery.isPending}
                isHe={isHe}
                onMarkDelivered={() => runAction('mark_delivered_to_user', p.id)}
              />
            ))}
            {canConfirmReceived ? (
              <PrimaryBtn
                label={isHe ? 'קיבלתי את הפריט שלי' : 'I received my item'}
                onPress={onReceived}
                loading={confirm.isPending}
              />
            ) : null}
            {allDelivered && !allReceived ? (
              <Text style={styles.bodyText}>
                {isHe
                  ? 'כל הפריטים נמסרו. ממתין לאישור קבלה מכל המשתתפים.'
                  : 'All items handed out. Waiting for everyone to confirm receipt.'}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Cancel & refund */}
        {isCreator && order.status !== 'completed' && order.status !== 'cancelled' ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'ביטול והחזר' : 'CANCEL & REFUND'}</Text>
            <Text style={styles.cardTitle}>
              {withinRefundWindow
                ? isHe
                  ? daysLeft === 1 ? 'נותר יום אחד לביטול' : `נותרו ${daysLeft} ימים לביטול`
                  : daysLeft === 1 ? '1 day left to cancel' : `${daysLeft} days left to cancel`
                : isHe ? 'חלון הביטול הסתיים' : 'Cancellation window has closed'}
            </Text>
            {withinRefundWindow ? (
              <>
                <Text style={styles.bodyText}>
                  {isHe ? 'ניתן לבטל עד 14 ימים מיצירת ההזמנה.' : 'You can cancel up to 14 days after creating the order.'}
                  {shippingStatus !== 'not_shipped'
                    ? isHe ? ' ההזמנה כבר בדרך — ביטול אפשרי וכל הכסף יוחזר.' : ' The order is already on its way — cancellation is still possible and everyone will be refunded.'
                    : isHe ? ' כל הכסף יוחזר לכל המשתתפים.' : ' Everyone will be refunded in full.'}
                </Text>
                {!confirmRefund ? (
                  <Pressable style={styles.cancelBtn} onPress={() => setConfirmRefund(true)}>
                    <Text style={styles.cancelBtnText}>
                      {isHe ? 'בטל הזמנה והחזר כספי' : 'Cancel order & refund'}
                    </Text>
                  </Pressable>
                ) : (
                  <View style={{ gap: 10 }}>
                    <Text style={[styles.bodyText, { color: colors.error }]}>
                      {isHe
                        ? 'בטוח? לא ניתן לבטל את הפעולה. כל המשתתפים יזוכו במלואם.'
                        : 'Are you sure? This cannot be undone. Every participant will be refunded in full.'}
                    </Text>
                    <PrimaryBtn
                      label={isHe ? 'כן, בטל והחזר' : 'Yes, cancel and refund'}
                      onPress={onCancelOrder}
                      loading={refund.isPending}
                    />
                    <Pressable style={styles.cancelBtn} onPress={() => setConfirmRefund(false)}>
                      <Text style={styles.cancelBtnText}>{isHe ? 'חזור' : 'Back'}</Text>
                    </Pressable>
                  </View>
                )}
              </>
            ) : (
              <Text style={styles.bodyText}>
                {isHe
                  ? `חלון הביטול הסתיים ב-${refundDeadline?.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })}.\nלמקרים חריגים פנה לתמיכה.`
                  : `The 14-day cancellation window closed on ${refundDeadline?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.\nContact support for exceptional cases.`}
              </Text>
            )}
          </View>
        ) : null}

        <View style={{ flex: 1 }} />
      </ScrollView>

      {/* View receipt button */}
      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(tabs)/orders')}
          style={styles.receiptBtn}
        >
          <ReceiptIcon size={18} color={colors.primary} />
          <Text style={styles.receiptBtnText}>{isHe ? 'צפה בקבלה' : 'View receipt'}</Text>
        </Pressable>
      </View>
    </ScreenBase>
  );
}

const STATUS_ORDER_TIMELINE = ['shipped', 'ready_for_pickup', 'picked_up', 'ready_for_distribution'];

function TrackingTimeline({
  events,
  shippingStatus,
  statusLabels,
  isHe,
}: {
  events: TrackingEvent[];
  shippingStatus: ShippingStatus;
  statusLabels: Record<ShippingStatus, string>;
  isHe: boolean;
}) {
  const fmt = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(isHe ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  if (events.length === 0) {
    const pendingLabels = STATUS_ORDER_TIMELINE.filter(
      (s) => STATUS_ORDER_TIMELINE.indexOf(s) > STATUS_ORDER_TIMELINE.indexOf(shippingStatus),
    );
    const doneLabels = STATUS_ORDER_TIMELINE.filter(
      (s) => STATUS_ORDER_TIMELINE.indexOf(s) <= STATUS_ORDER_TIMELINE.indexOf(shippingStatus),
    );
    const allLabels = [...doneLabels, ...pendingLabels];
    return (
      <View style={tlStyles.timeline}>
        {allLabels.map((s) => {
          const done = doneLabels.includes(s);
          return (
            <View key={s} style={tlStyles.timelineRow}>
              <View style={[tlStyles.dot, done && tlStyles.dotOn]} />
              <Text style={[tlStyles.timelineText, done && tlStyles.timelineTextOn]}>
                {statusLabels[s as ShippingStatus] ?? s}
              </Text>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={tlStyles.timeline}>
      {events.map((ev, i) => (
        <View key={ev.id} style={tlStyles.timelineEventRow}>
          <View style={tlStyles.timelineStem}>
            <View style={tlStyles.dotOn} />
            {i < events.length - 1 ? <View style={tlStyles.stemLine} /> : null}
          </View>
          <View style={tlStyles.timelineEventContent}>
            <Text style={tlStyles.timelineTextOn}>{ev.label}</Text>
            {ev.location ? <Text style={tlStyles.timelineMeta}>{ev.location}</Text> : null}
            {ev.note ? <Text style={tlStyles.timelineNote}>{ev.note}</Text> : null}
            <Text style={tlStyles.timelineTime}>{fmt(ev.at)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function ParticipantDeliveryRow({
  participant,
  index,
  isMe,
  canManage,
  loading,
  isHe,
  onMarkDelivered,
}: {
  participant: Participant;
  index: number;
  isMe: boolean;
  canManage: boolean;
  loading: boolean;
  isHe: boolean;
  onMarkDelivered: () => void;
}) {
  const delivered = Boolean(participant.delivered_to_user_at);
  const received = Boolean(participant.received_confirmed_at);
  return (
    <View style={tlStyles.participantRow}>
      <View style={{ flex: 1 }}>
        <Text style={tlStyles.participantTitle}>
          {isMe ? (isHe ? 'אתה' : 'You') : isHe ? `משתתף ${index + 1}` : `Participant ${index + 1}`}
        </Text>
        <Text style={tlStyles.participantState}>
          {received
            ? isHe ? 'קבלה אושרה' : 'Receipt confirmed'
            : delivered
            ? isHe ? 'נמסר, ממתין לאישור' : 'Handed over, awaiting confirmation'
            : isHe ? 'טרם נמסר' : 'Not yet handed over'}
        </Text>
      </View>
      {canManage && !delivered ? (
        <PrimaryBtn label={isHe ? 'נמסר' : 'Handed over'} onPress={onMarkDelivered} loading={loading} />
      ) : null}
    </View>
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
    paddingBottom: 100,
    gap: 16,
  },
  heroCard: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    gap: 12,
    ...shadow.card,
  },
  shieldCircle: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 2,
  },
  heroPara: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 300,
  },
  stepsSection: {
    gap: 10,
  },
  stepsLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  stepsList: {
    gap: 18,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
  },
  stepCircleDone: {
    backgroundColor: colors.bgTint,
    borderColor: colors.primary,
  },
  stepCircleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...shadow.cta,
  },
  stepNum: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink3,
  },
  stepNumDone: {
    color: colors.primary,
  },
  stepContent: {
    flex: 1,
    paddingTop: 6,
    gap: 3,
  },
  stepTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  stepTitlePending: {
    color: colors.ink3,
  },
  stepDesc: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
    lineHeight: 16,
  },
  card: {
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.line2,
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    ...shadow.card,
  },
  cardKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.primary,
    textTransform: 'uppercase',
  },
  cardTitle: {
    fontFamily: fontFamily.display,
    fontSize: 21,
    color: colors.ink,
  },
  bodyText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
    lineHeight: 20,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: colors.bgPaper,
  },
  cancelBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink3,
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
  receiptBtn: {
    height: 52,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  receiptBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primary,
  },
});

const tlStyles = StyleSheet.create({
  timeline: { gap: 10 },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 11, height: 11, borderRadius: 999, backgroundColor: colors.line2 },
  dotOn: { width: 11, height: 11, borderRadius: 999, backgroundColor: colors.leaf },
  timelineText: { fontFamily: fontFamily.body, color: colors.ink3, fontSize: 13 },
  timelineTextOn: { color: colors.ink, fontFamily: fontFamily.bodySemi, fontSize: 14 },
  timelineEventRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  timelineStem: { alignItems: 'center', paddingTop: 2 },
  stemLine: { width: 2, flex: 1, minHeight: 16, backgroundColor: colors.leaf, opacity: 0.3, marginTop: 4 },
  timelineEventContent: { flex: 1, gap: 2, paddingBottom: 12 },
  timelineMeta: { fontFamily: fontFamily.bodySemi, fontSize: 12, color: colors.primary },
  timelineNote: { fontFamily: fontFamily.body, fontSize: 12, color: colors.ink3, lineHeight: 18 },
  timelineTime: { fontFamily: fontFamily.body, fontSize: 11, color: colors.ink3, marginTop: 2 },
  participantRow: {
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    backgroundColor: colors.bgSoft,
  },
  participantTitle: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: colors.ink },
  participantState: { fontFamily: fontFamily.body, fontSize: 12, color: colors.ink3, marginTop: 3 },
});
