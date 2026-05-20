import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { useUserOrders } from '@/api/orders';
import { formatAgorot } from '@/utils/format';
import { formatCompactDuration } from '@/utils/timer';
import { track } from '@/lib/posthog';
import { useLocale } from '@/i18n/locale';

type Tab = 'active' | 'founder' | 'completed';

function OpenOrderIllustration() {
  return (
    <Svg width={56} height={56} viewBox="0 0 56 56" fill="none">
      <Rect x="4" y="4" width="48" height="48" rx="16" fill={colors.primary} />
      <Path d="M20 22h16l-2 12H22l-3-16h-4" stroke={colors.primaryInk} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M24 18c1-3 7-3 8 0" stroke={colors.primaryInk} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="24" cy="38" r="2" fill={colors.primaryInk} />
      <Circle cx="32" cy="38" r="2" fill={colors.primaryInk} />
      <Path d="M28 25v6M25 28h6" stroke={colors.primaryInk} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function JoinOrderIllustration() {
  return (
    <Svg width={56} height={56} viewBox="0 0 56 56" fill="none">
      <Rect x="4" y="4" width="48" height="48" rx="16" fill={colors.bgSoft} />
      <Circle cx="22" cy="24" r="5" stroke={colors.ink} strokeWidth={2} />
      <Path d="M14 38c0-4.4 3.6-8 8-8s8 3.6 8 8" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
      <Path d="M34 28v8M38 32h-8" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

function MyOrdersIllustration() {
  return (
    <Svg width={56} height={56} viewBox="0 0 56 56" fill="none">
      <Rect x="4" y="4" width="48" height="48" rx="16" fill={colors.bgSoft} />
      <Rect x="16" y="18" width="24" height="4" rx="2" fill={colors.ink3} />
      <Rect x="16" y="26" width="18" height="4" rx="2" fill={colors.mauve} />
      <Rect x="16" y="34" width="20" height="4" rx="2" fill={colors.mauve} />
    </Svg>
  );
}

const STATUS_LABEL: Record<string, Record<string, string>> = {
  open: { he: 'פתוחה', en: 'OPEN' },
  locked: { he: 'נעולה', en: 'LOCKED' },
  paying: { he: 'תשלום', en: 'PAYING' },
  escrow: { he: 'נאמנות', en: 'ESCROW' },
  delivered: { he: 'נמסר', en: 'DELIVERED' },
  completed: { he: 'הושלם', en: 'DONE' },
  cancelled: { he: 'בוטל', en: 'CANCELLED' },
};

export default function OrdersTab() {
  const router = useRouter();
  const { language, t } = useLocale();
  const isHe = language === 'he';
  const [joinCode, setJoinCode] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('active');
  const [showMyOrders, setShowMyOrders] = useState(false);
  const user = useAuthStore((s) => s.user);
  const { data: orders = [] } = useUserOrders(user?.id);

  const activeOrders = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const founderOrders = orders.filter((o) => o.creator_id === user?.id);

  const tabOrders = activeTab === 'active' ? activeOrders : activeTab === 'founder' ? founderOrders : completedOrders;

  const statusLabel = (s: string) => STATUS_LABEL[s]?.[language] ?? s.toUpperCase();
  const orderTimingLabel = (closesAt?: string | null) => {
    if (!closesAt) return isHe ? 'ללא טיימר' : 'No timer';
    const remaining = new Date(closesAt).getTime() - Date.now();
    return remaining > 0
      ? `${isHe ? 'נסגר בעוד' : 'closes in'} ${formatCompactDuration(remaining)}`
      : isHe ? 'הטיימר הסתיים' : 'timer ended';
  };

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

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.kicker}>SHAKANA</Text>
          <Text style={styles.title}>{isHe ? 'הזמנות' : 'Orders'}</Text>
        </View>

        {/* Action cards */}
        <View style={styles.actionCards}>
          {/* Open an order */}
          <Pressable
            accessibilityRole="button"
            onPress={handleNewOrder}
            style={({ pressed }) => [styles.actionCard, styles.actionCardDark, pressed && { opacity: 0.92 }]}
          >
            <OpenOrderIllustration />
            <View style={styles.actionCardBody}>
              <Text style={styles.actionCardTitle}>
                {isHe ? 'פתח הזמנה' : 'Open an order'}
              </Text>
              <Text style={styles.actionCardSubDark}>
                {isHe ? 'פתח עכשיו וחסוך ~₪60 על משלוח' : 'Start now and save ~₪60 on shipping'}
              </Text>
            </View>
            <View style={styles.arrowDark}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M5 12h14M13 6l6 6-6 6" stroke={colors.primaryInk} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          </Pressable>

          {/* Join an order */}
          <View style={[styles.actionCard, styles.actionCardLight]}>
            <JoinOrderIllustration />
            <View style={styles.actionCardBody}>
              <Text style={[styles.actionCardTitle, { color: colors.ink }]}>
                {isHe ? 'הצטרף להזמנה' : 'Join an order'}
              </Text>
              <Text style={styles.actionCardSub}>
                {isHe ? 'הזן קוד וחסוך עד ₪60 על משלוח' : 'Enter a code and save up to ₪60 on shipping'}
              </Text>
              <View style={styles.joinRow}>
                <TextInput
                  style={styles.joinInput}
                  placeholder={isHe ? 'הדבק קוד או לינק…' : 'Paste code or link…'}
                  placeholderTextColor={colors.mauve}
                  value={joinCode}
                  onChangeText={setJoinCode}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleJoinCode}
                  returnKeyType="go"
                />
                <Pressable
                  accessibilityRole="button"
                  style={[styles.joinBtn, !joinCode.trim() && { opacity: 0.4 }]}
                  disabled={!joinCode.trim()}
                  onPress={handleJoinCode}
                >
                  <Text style={styles.joinBtnText}>{isHe ? 'כנס' : 'Join'}</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* My orders */}
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowMyOrders((v) => !v)}
            style={({ pressed }) => [styles.actionCard, styles.actionCardLight, pressed && { opacity: 0.9 }]}
          >
            <MyOrdersIllustration />
            <View style={styles.actionCardBody}>
              <Text style={[styles.actionCardTitle, { color: colors.ink }]}>
                {isHe ? 'ההזמנות שלי' : 'My orders'}
              </Text>
              <Text style={styles.actionCardSub}>
                {isHe
                  ? `${activeOrders.length} פעילות · ${completedOrders.length} הושלמו`
                  : `${activeOrders.length} active · ${completedOrders.length} completed`}
              </Text>
            </View>
            <View style={[styles.arrowDark, { backgroundColor: colors.bgTint }]}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d={showMyOrders ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          </Pressable>
        </View>

        {/* My orders expanded */}
        {showMyOrders ? (
          <View style={styles.myOrdersSection}>
            {/* Tabs */}
            <View style={styles.tabs}>
              {(['active', 'founder', 'completed'] as Tab[]).map((tab) => (
                <Pressable
                  key={tab}
                  accessibilityRole="button"
                  onPress={() => setActiveTab(tab)}
                  style={[styles.tab, activeTab === tab && styles.tabActive]}
                >
                  <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                    {tab === 'active'
                      ? (isHe ? 'פעילות' : 'Active')
                      : tab === 'founder'
                        ? (isHe ? 'שלי' : 'My')
                        : (isHe ? 'הושלמו' : 'Done')}
                  </Text>
                </Pressable>
              ))}
            </View>

            {tabOrders.length === 0 ? (
              <View style={styles.emptyOrders}>
                <Text style={styles.emptyOrdersText}>
                  {activeTab === 'active'
                    ? (isHe ? 'אין הזמנות פעילות' : 'No active orders')
                    : activeTab === 'founder'
                      ? (isHe ? 'לא פתחת הזמנות עדיין' : 'You haven\'t opened any orders')
                      : (isHe ? 'אין הזמנות שהושלמו' : 'No completed orders')}
                </Text>
              </View>
            ) : (
              <View style={styles.ordersList}>
                {tabOrders.map((item) => {
                  const isFounder = item.creator_id === user?.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      style={({ pressed }) => [styles.row, pressed && { transform: [{ scale: 0.99 }] }]}
                      onPress={() => router.push(`/order/${item.id}`)}
                    >
                      <View style={styles.rowTop}>
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{(item.store_label ?? 'ORD').slice(0, 3).toUpperCase()}</Text>
                        </View>
                        {item.store_label ? (
                          <Text style={styles.storeName} numberOfLines={1}>{item.store_label}</Text>
                        ) : null}
                        <View style={styles.pillRow}>
                          {isFounder ? (
                            <View style={styles.founderPill}>
                              <Text style={styles.founderPillText}>{isHe ? 'מייסד' : 'FOUNDER'}</Text>
                            </View>
                          ) : null}
                          <View style={styles.statusPill}>
                            <Text style={styles.statusText}>{statusLabel(item.status)}</Text>
                          </View>
                        </View>
                      </View>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {item.product_title ?? item.product_url}
                      </Text>
                      <Text style={styles.rowSub}>
                        {formatAgorot(item.product_price_agorot)} · {orderTimingLabel(item.closes_at)}
                        {item.estimated_shipping_agorot ? ` · ${formatAgorot(item.estimated_shipping_agorot)} ${isHe ? 'משלוח' : 'shipping'}` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 2,
  },
  kicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 2.4,
    color: colors.primary,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.ink,
  },
  actionCards: {
    paddingHorizontal: 18,
    paddingTop: 8,
    gap: 12,
  },
  actionCard: {
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    borderWidth: 1,
    ...shadow.card,
  },
  actionCardDark: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  actionCardLight: {
    backgroundColor: colors.bgPaper,
    borderColor: colors.line,
  },
  actionCardBody: {
    flex: 1,
    gap: 6,
  },
  actionCardTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.primaryInk,
  },
  actionCardSubDark: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: 'rgba(255,255,255,0.72)',
    lineHeight: 18,
  },
  actionCardSub: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
    lineHeight: 18,
  },
  arrowDark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  joinRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  joinInput: {
    flex: 1,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.bgSoft,
  },
  joinBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primaryInk,
    letterSpacing: 0.8,
  },
  myOrdersSection: {
    paddingHorizontal: 18,
    paddingTop: 20,
    gap: 14,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.bgSoft,
    borderRadius: radii.pill,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: colors.ink3,
  },
  tabTextActive: {
    color: colors.primaryInk,
  },
  emptyOrders: {
    padding: 28,
    alignItems: 'center',
  },
  emptyOrdersText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.mauve,
    textAlign: 'center',
  },
  ordersList: {
    gap: 12,
  },
  row: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 16,
    borderColor: colors.line,
    borderWidth: 1,
    gap: 8,
    ...shadow.card,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  badge: {
    width: 42,
    height: 42,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgSoft,
  },
  badgeText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: colors.ink,
  },
  storeName: {
    flex: 1,
    fontFamily: fontFamily.bodySemi,
    fontSize: 12,
    color: colors.ink3,
    paddingHorizontal: 4,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  founderPill: {
    paddingHorizontal: 10,
    height: 26,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  founderPillText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    letterSpacing: 1,
    color: colors.primaryInk,
  },
  statusPill: {
    paddingHorizontal: 12,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors.primary,
  },
  rowTitle: { fontFamily: fontFamily.bodyBold, fontSize: 16, color: colors.ink },
  rowSub: { fontFamily: fontFamily.body, fontSize: 13, color: colors.ink3 },
});
