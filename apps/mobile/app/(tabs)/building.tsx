import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';

import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { useProfile } from '@/api/profile';
import { useUserOrders } from '@/api/orders';
import { formatAgorot } from '@/utils/format';
import { formatCompactDuration } from '@/utils/timer';
import { useLocale } from '@/i18n/locale';
import {
  useDemoCommerceStore,
  initDemoCommerceSync,
  type DemoOrder,
} from '@/stores/demoCommerceStore';
import { demoStores } from '@/demo/catalog';

const DEMO_NEIGHBORS = [
  { id: '1', name: 'Inbal K.', heName: 'ענבל כ.', apt: 'Apt 4A', color: '#D72638', online: true, inOrder: true },
  { id: '2', name: 'Noa M.', heName: 'נועה מ.', apt: 'Apt 2B', color: '#6E3437', online: false, inOrder: false },
  { id: '3', name: 'Uri S.', heName: 'אורי ש.', apt: 'Apt 7C', color: '#927874', online: true, inOrder: true },
  { id: '4', name: 'Dana L.', heName: 'דנה ל.', apt: 'Apt 5D', color: '#6F7A4A', online: false, inOrder: false },
];

function MoreIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Circle cx={5} cy={12} r={1.5} fill={colors.ink} />
      <Circle cx={12} cy={12} r={1.5} fill={colors.ink} />
      <Circle cx={19} cy={12} r={1.5} fill={colors.ink} />
    </Svg>
  );
}

function ActiveOrderRow({
  order,
  isHe,
  nowMs,
  onPress,
}: {
  order: DemoOrder;
  isHe: boolean;
  nowMs: number;
  onPress: () => void;
}) {
  const store = demoStores[order.brand];
  const msLeft = order.closesAt - nowMs;
  const timerEnded = msLeft <= 0;
  const timeLeft = timerEnded
    ? (isHe ? 'הסתיים' : 'Ended')
    : formatCompactDuration(msLeft);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.orderCard, pressed && { opacity: 0.88 }]}
    >
      <View style={s.orderCardInner}>
        <View style={s.storeLogo}>
          <Text style={s.storeLogoText}>{store.name.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.storeName} numberOfLines={1}>{store.name}</Text>
          <Text style={s.hostLabel} numberOfLines={1}>
            {isHe ? 'מארח' : 'Host'}: {order.participants[0]?.name ?? '—'}
          </Text>
        </View>
        <View style={s.timerPill}>
          <Text style={s.timerPillText}>{timeLeft}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function BuildingTab() {
  const router = useRouter();
  const { language, t } = useLocale();
  const isHe = language === 'he';

  const user = useAuthStore((s) => s.user);
  const { data: profile } = useProfile(user?.id);
  const { data: orders = [] } = useUserOrders(user?.id);
  const demoOrders = useDemoCommerceStore((s) => s.orders);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    initDemoCommerceSync();
    timerRef.current = setInterval(() => setNowMs(Date.now()), 10_000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const openOrders = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));
  const totalSavingsAgorot = useMemo(
    () =>
      orders
        .filter((o) => ['completed', 'delivered'].includes(o.status))
        .reduce((sum, o) => {
          const n = o.max_participants;
          if (!n || n <= 1) return sum;
          return sum + Math.round((o.estimated_shipping_agorot ?? 0) * (1 - 1 / n));
        }, 0),
    [orders],
  );

  const buildingName = profile?.building ?? 'Vital 14';
  const buildingArea = [profile?.street ?? 'Florentin', 'Tel Aviv'].filter(Boolean).join(' · ');
  const neighborsCount = DEMO_NEIGHBORS.length;
  const activeOrdersCount = openOrders.length + demoOrders.length;
  const totalSaved = Math.round(totalSavingsAgorot / 100);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.topBar}>
        <View style={{ width: 40 }} />
        <Text style={s.topBarTitle}>{isHe ? 'הבניין שלי' : 'My building'}</Text>
        <Pressable style={s.topBarBtn} hitSlop={8} accessibilityRole="button">
          <MoreIcon />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {/* Building hero */}
        <View style={s.heroCard}>
          <View style={s.heroBlob} />
          <Text style={s.heroKicker}>
            {isHe ? 'הבניין שלך' : 'YOUR BUILDING'}
          </Text>
          <Text style={s.heroTitle}>{buildingName}</Text>
          <Text style={s.heroSub}>{buildingArea}</Text>
          <View style={s.heroStats}>
            <View style={s.heroStat}>
              <Text style={s.heroStatValue}>{neighborsCount}</Text>
              <Text style={s.heroStatLabel}>{isHe ? 'שכנים' : 'Neighbors'}</Text>
            </View>
            <View style={s.heroStat}>
              <Text style={s.heroStatValue}>{activeOrdersCount}</Text>
              <Text style={s.heroStatLabel}>{isHe ? 'הזמנות פעילות' : 'Active orders'}</Text>
            </View>
            <View style={s.heroStat}>
              <Text style={s.heroStatValue}>₪{totalSaved}</Text>
              <Text style={s.heroStatLabel}>{isHe ? 'נחסך' : 'Total saved'}</Text>
            </View>
          </View>
        </View>

        {/* Active orders */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>{isHe ? 'הזמנות פעילות כאן' : 'Active orders here'}</Text>
        </View>

        {demoOrders.length > 0 ? (
          <View style={s.list}>
            {demoOrders.map((order) => (
              <ActiveOrderRow
                key={order.id}
                order={order}
                isHe={isHe}
                nowMs={nowMs}
                onPress={() => {}}
              />
            ))}
          </View>
        ) : (
          <View style={s.emptyCard}>
            <Text style={s.emptyText}>
              {isHe ? 'אין הזמנות פעילות כרגע' : 'No active orders right now'}
            </Text>
            <Pressable style={s.emptyBtn} onPress={() => router.push('/new-order')}>
              <Text style={s.emptyBtnText}>{isHe ? '+ הזמנה חדשה' : '+ New order'}</Text>
            </Pressable>
          </View>
        )}

        {/* Neighbors */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionTitle}>{isHe ? 'שכנים' : 'Neighbors'}</Text>
          <Pressable accessibilityRole="button">
            <Text style={s.sectionAction}>{isHe ? 'הזמן' : 'Invite'}</Text>
          </Pressable>
        </View>

        <View style={s.list}>
          {DEMO_NEIGHBORS.map((neighbor, index) => (
            <View
              key={neighbor.id}
              style={[s.neighborRow, index < DEMO_NEIGHBORS.length - 1 && s.neighborRowBorder]}
            >
              <View style={s.neighborAvatarWrap}>
                <View style={[s.neighborAvatar, { backgroundColor: neighbor.color }]}>
                  <Text style={s.neighborAvatarText}>
                    {(isHe ? neighbor.heName : neighbor.name).charAt(0)}
                  </Text>
                </View>
                {neighbor.online ? <View style={s.onlineDot} /> : null}
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={s.neighborName}>{isHe ? neighbor.heName : neighbor.name}</Text>
                <Text style={s.neighborApt}>{neighbor.apt}</Text>
              </View>
              {neighbor.inOrder ? (
                <Text style={s.neighborInOrder}>{isHe ? 'בהזמנה אחת' : 'in 1 order'}</Text>
              ) : null}
              <Pressable style={s.sayHiBtn} accessibilityRole="button">
                <Text style={s.sayHiBtnText}>{isHe ? 'שלח שלום' : 'Say hi'}</Text>
              </Pressable>
            </View>
          ))}
        </View>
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
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 96,
    gap: 16,
  },
  heroCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    padding: 18,
    overflow: 'hidden',
    position: 'relative',
    ...shadow.card,
  },
  heroBlob: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(251,245,234,0.07)',
  },
  heroKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: colors.primaryInk,
    opacity: 0.7,
  },
  heroTitle: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    color: colors.primaryInk,
    marginTop: 6,
  },
  heroSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.primaryInk,
    opacity: 0.8,
    marginTop: 4,
  },
  heroStats: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 20,
  },
  heroStat: {
    gap: 2,
  },
  heroStatValue: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.primaryInk,
  },
  heroStatLabel: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.primaryInk,
    opacity: 0.7,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 19,
    color: colors.ink,
  },
  sectionAction: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primary,
  },
  list: {
    gap: 10,
  },
  orderCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    ...shadow.card,
  },
  orderCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  storeLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  storeLogoText: {
    fontFamily: fontFamily.display,
    fontSize: 13,
    color: colors.ink,
  },
  storeName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  hostLabel: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.ink3,
  },
  timerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.bgPage,
    borderWidth: 1,
    borderColor: colors.line,
  },
  timerPillText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    color: colors.ink,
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
  emptyBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primaryInk,
  },
  neighborRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 10,
    backgroundColor: colors.bgPaper,
    borderRadius: radii.lg,
    paddingRight: 12,
    paddingLeft: 10,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  neighborRowBorder: {},
  neighborAvatarWrap: {
    position: 'relative',
    width: 40,
    height: 40,
    flexShrink: 0,
  },
  neighborAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  neighborAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.primaryInk,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.leaf,
    borderWidth: 1.5,
    borderColor: colors.bgPaper,
  },
  neighborName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  neighborApt: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  neighborInOrder: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.leaf,
    flexShrink: 0,
  },
  sayHiBtn: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sayHiBtnText: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink,
  },
});
