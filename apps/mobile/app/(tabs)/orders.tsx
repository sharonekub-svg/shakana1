import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { useUserOrders } from '@/api/orders';
import { formatAgorot } from '@/utils/format';
import { formatCompactDuration } from '@/utils/timer';
import { track } from '@/lib/posthog';
import { useLocale } from '@/i18n/locale';

type FilterTab = 'all' | 'live' | 'past';

const STATUS_LABEL: Record<string, Record<string, string>> = {
  open: { he: 'פתוחה', en: 'OPEN' },
  locked: { he: 'נעולה', en: 'LOCKED' },
  paying: { he: 'תשלום', en: 'PAYING' },
  escrow: { he: 'נאמנות', en: 'ESCROW' },
  delivered: { he: 'נמסר', en: 'DELIVERED' },
  completed: { he: 'הושלם', en: 'DONE' },
  cancelled: { he: 'בוטל', en: 'CANCELLED' },
};

function SearchIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={8} stroke={colors.ink} strokeWidth={1.8} />
      <Path d="M21 21l-4.35-4.35" stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export default function OrdersTab() {
  const router = useRouter();
  const { language, t } = useLocale();
  const isHe = language === 'he';
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [joinCode, setJoinCode] = useState('');
  const user = useAuthStore((s) => s.user);
  const { data: orders = [] } = useUserOrders(user?.id);

  const liveOrders = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const pastOrders = orders.filter((o) => ['completed', 'cancelled'].includes(o.status));

  const orderTimingLabel = (closesAt?: string | null) => {
    if (!closesAt) return isHe ? 'ללא טיימר' : 'No timer';
    const remaining = new Date(closesAt).getTime() - Date.now();
    return remaining > 0
      ? `${isHe ? 'נסגר בעוד' : 'closes in'} ${formatCompactDuration(remaining)}`
      : isHe ? 'הטיימר הסתיים' : 'timer ended';
  };

  const statusLabel = (s: string) => STATUS_LABEL[s]?.[language] ?? s.toUpperCase();

  const handleJoinCode = () => {
    const code = joinCode.trim();
    if (!code) return;
    const match = code.match(/\/join\/([^/?#]+)/);
    const token = match?.[1] ?? code;
    router.push(`/join/${token}` as never);
  };

  const handleNewOrder = () => {
    track('start_order_clicked');
    router.push('/new-order');
  };

  const showLive = filterTab === 'all' || filterTab === 'live';
  const showPast = filterTab === 'all' || filterTab === 'past';

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.topBar}>
        <View style={{ width: 40 }} />
        <Text style={s.topBarTitle}>{isHe ? 'הזמנות' : 'Orders'}</Text>
        <Pressable style={s.topBarBtn} hitSlop={8} accessibilityRole="button">
          <SearchIcon />
        </Pressable>
      </View>

      <View style={s.filterRow}>
        {(['all', 'live', 'past'] as FilterTab[]).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setFilterTab(tab)}
            style={[s.filterChip, filterTab === tab && s.filterChipActive]}
            accessibilityRole="button"
          >
            <Text style={[s.filterChipText, filterTab === tab && s.filterChipTextActive]}>
              {tab === 'all'
                ? (isHe ? 'הכל' : 'All')
                : tab === 'live'
                  ? (isHe ? 'פעיל' : 'Live')
                  : (isHe ? 'עבר' : 'Past')}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {showLive ? (
          <>
            <Text style={s.sectionTitle}>{isHe ? 'פעיל' : 'Live'}</Text>
            {liveOrders.length === 0 ? (
              <View style={s.emptyCard}>
                <Text style={s.emptyText}>
                  {isHe ? 'אין הזמנות פעילות' : 'No live orders'}
                </Text>
                <Pressable style={s.newOrderBtn} onPress={handleNewOrder}>
                  <Text style={s.newOrderBtnText}>{isHe ? '+ הזמנה חדשה' : '+ New order'}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={s.list}>
                {liveOrders.map((order) => (
                  <Pressable
                    key={order.id}
                    style={({ pressed }) => [s.liveCard, pressed && { opacity: 0.9 }]}
                    onPress={() => router.push(`/order/${order.id}`)}
                    accessibilityRole="button"
                  >
                    <View style={s.liveCardInner}>
                      <View style={s.liveStoreLogo}>
                        <Text style={s.liveStoreLogoText}>
                          {(order.store_label ?? 'ORD').slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={s.liveStoreName} numberOfLines={1}>
                          {order.store_label ?? order.product_title ?? '—'}
                        </Text>
                        <Text style={s.liveOrderMeta} numberOfLines={1}>
                          {order.max_participants} {isHe ? 'פריטים' : 'items'} · {formatAgorot(order.product_price_agorot)}
                        </Text>
                      </View>
                      <View style={s.timerPill}>
                        <Text style={s.timerPillText}>{orderTimingLabel(order.closes_at)}</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        ) : null}

        {showPast ? (
          <>
            <Text style={[s.sectionTitle, showLive && { marginTop: 8 }]}>
              {isHe ? 'הזמנות עבר' : 'Past orders'}
            </Text>
            {pastOrders.length === 0 ? (
              <View style={s.emptyCard}>
                <Text style={s.emptyText}>
                  {isHe ? 'אין הזמנות שהושלמו' : 'No past orders yet'}
                </Text>
              </View>
            ) : (
              <View style={s.list}>
                {pastOrders.map((order) => {
                  const isDone = order.status === 'completed' || order.status === 'delivered';
                  const dateLabel = order.closes_at
                    ? new Date(order.closes_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    : '';
                  return (
                    <Pressable
                      key={order.id}
                      style={({ pressed }) => [s.pastCard, pressed && { opacity: 0.9 }]}
                      onPress={() => router.push(`/order/${order.id}`)}
                      accessibilityRole="button"
                    >
                      <View style={s.pastStoreLogo}>
                        <Text style={s.pastStoreLogoText}>
                          {(order.store_label ?? 'ORD').slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={s.pastStoreName} numberOfLines={1}>
                          {order.store_label ?? order.product_title ?? '—'}
                        </Text>
                        <Text style={s.pastOrderMeta} numberOfLines={1}>
                          {dateLabel ? `${dateLabel} · ` : ''}{formatAgorot(order.product_price_agorot)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 2 }}>
                        <Text style={[s.pastStatus, isDone ? s.pastStatusDone : s.pastStatusRefunded]}>
                          {statusLabel(order.status)}
                        </Text>
                        {isDone && order.estimated_shipping_agorot ? (
                          <Text style={s.pastSaved}>
                            {isHe ? 'חסכת' : 'saved'} {formatAgorot(Math.round(order.estimated_shipping_agorot / (Math.max(2, order.max_participants ?? 2))))}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgPage,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topBarTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  topBarBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 16,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.ink3,
  },
  filterChipTextActive: {
    color: colors.primaryInk,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 96,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 19,
    color: colors.ink,
  },
  list: {
    gap: 10,
  },
  emptyCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    alignItems: 'center',
    gap: 12,
    ...shadow.card,
  },
  emptyText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
    textAlign: 'center',
  },
  newOrderBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newOrderBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primaryInk,
  },
  liveCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    ...shadow.card,
  },
  liveCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  liveStoreLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  liveStoreLogoText: {
    fontFamily: fontFamily.display,
    fontSize: 14,
    color: colors.ink,
  },
  liveStoreName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  liveOrderMeta: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  timerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.bgPage,
    borderWidth: 1,
    borderColor: colors.line,
    flexShrink: 0,
  },
  timerPillText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.ink,
  },
  pastCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadow.card,
  },
  pastStoreLogo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pastStoreLogoText: {
    fontFamily: fontFamily.display,
    fontSize: 12,
    color: colors.ink,
  },
  pastStoreName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  pastOrderMeta: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  pastStatus: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
  },
  pastStatusDone: {
    color: colors.leaf,
  },
  pastStatusRefunded: {
    color: colors.ink3,
  },
  pastSaved: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.leaf,
  },
});
