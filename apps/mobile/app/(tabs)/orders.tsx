import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDemoCommerceStore } from '@/stores/demoCommerceStore';
import { demoStores } from '@/demo/catalog';
import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const D = {
  bg:       colors.bg,
  paper:    colors.s1,
  ink:      colors.tx,
  mu:       colors.mu,
  mu2:      colors.mu2,
  primary:  colors.acc,
  br:       colors.br,
  accLight: colors.accLight,
  leaf:     '#6F7A4A',
} as const;

type FilterTab = 'All' | 'Live' | 'Past';

const PAST_ORDERS = [
  { store: 'H&M',    when: 'Oct 22', total: 384, status: 'Delivered', saved: 24 },
  { store: 'Zara',   when: 'Oct 14', total: 132, status: 'Delivered', saved: 11 },
  { store: 'Amazon', when: 'Sep 30', total: 219, status: 'Delivered', saved: 32 },
  { store: 'H&M',    when: 'Sep 18', total: 168, status: 'Refunded',  saved: 0 },
];

function SearchIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={D.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35" />
    </Svg>
  );
}

function TimerPill({ closesAt }: { closesAt: number }) {
  const remaining = Math.max(0, closesAt - Date.now());
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const label = remaining > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : 'Locked';
  const live = remaining > 0;
  return (
    <View style={[tp.pill, !live && tp.pillMuted]}>
      <View style={[tp.dot, !live && tp.dotMuted]} />
      <Text style={[tp.label, !live && tp.labelMuted]}>{label}</Text>
    </View>
  );
}
const tp = StyleSheet.create({
  pill:      { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: D.accLight },
  pillMuted: { backgroundColor: D.paper },
  dot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: D.primary },
  dotMuted:  { backgroundColor: D.mu2 },
  label:     { fontFamily: fontFamily.bodyBold, fontSize: 11, color: D.primary, fontVariant: ['tabular-nums'] },
  labelMuted:{ color: D.mu2 },
});

export default function OrdersTab() {
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const [filter, setFilter] = useState<FilterTab>('All');
  const orders = useDemoCommerceStore((s) => s.orders);

  const liveOrders = orders.filter((o) => o.status === 'collecting');

  const FILTER_TABS: FilterTab[] = ['All', 'Live', 'Past'];

  const showLive = filter === 'All' || filter === 'Live';
  const showPast = filter === 'All' || filter === 'Past';

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* Top bar */}
        <View style={s.topBar}>
          <View style={{ width: 36 }} />
          <Text style={s.topTitle}>{isHe ? 'הזמנות' : 'Orders'}</Text>
          <Pressable style={s.iconBtn} accessibilityRole="button" accessibilityLabel="Search">
            <SearchIcon />
          </Pressable>
        </View>

        {/* Filter chips */}
        <View style={s.chips}>
          {FILTER_TABS.map((tab) => (
            <Pressable
              key={tab}
              style={[s.chip, filter === tab && s.chipActive]}
              onPress={() => setFilter(tab)}
              accessibilityRole="button"
            >
              <Text style={[s.chipText, filter === tab && s.chipTextActive]}>
                {isHe
                  ? tab === 'All' ? 'הכל' : tab === 'Live' ? 'פעיל' : 'עבר'
                  : tab}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Live section */}
        {showLive && (
          <View style={s.section}>
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>{isHe ? 'פעיל' : 'Live'}</Text>
              <Text style={s.sectionBadge}>
                {liveOrders.length || 2} {isHe ? 'פעיל' : 'live'}
              </Text>
            </View>
            <View style={s.orderList}>
              {liveOrders.length > 0 ? (
                liveOrders.map((order) => {
                  const store = demoStores[order.brand];
                  const myItems = order.items.length;
                  const total = order.items.reduce((sum, item) => sum + item.quantity * 150, 0);
                  return (
                    <Pressable
                      key={order.id}
                      style={({ pressed }) => [s.orderCard, pressed && { opacity: 0.85 }]}
                      onPress={() => router.push(`/order/${order.id}` as any)}
                      accessibilityRole="button"
                    >
                      <View style={s.orderInitial}>
                        <Text style={s.orderInitialText}>{store.name[0]}</Text>
                      </View>
                      <View style={s.orderInfo}>
                        <Text style={s.orderName}>{store.name}</Text>
                        <Text style={s.orderSub}>
                          {myItems} {isHe ? 'מהפריטים שלך' : 'of your items'} · ₪{total}
                        </Text>
                      </View>
                      <TimerPill closesAt={order.closesAt} />
                    </Pressable>
                  );
                })
              ) : (
                [
                  { name: 'H&M',  myItems: 2, total: 297, closesAt: Date.now() + 23 * 60000 + 14000 },
                  { name: 'Zara', myItems: 1, total: 148, closesAt: Date.now() +  4 * 60000 + 42000 },
                ].map((item, i) => (
                  <Pressable
                    key={i}
                    style={({ pressed }) => [s.orderCard, pressed && { opacity: 0.85 }]}
                    onPress={() => router.push('/order/new' as any)}
                    accessibilityRole="button"
                  >
                    <View style={s.orderInitial}>
                      <Text style={s.orderInitialText}>{item.name[0]}</Text>
                    </View>
                    <View style={s.orderInfo}>
                      <Text style={s.orderName}>{item.name}</Text>
                      <Text style={s.orderSub}>
                        {item.myItems} {isHe ? 'מהפריטים שלך' : 'of your items'} · ₪{item.total}
                      </Text>
                    </View>
                    <TimerPill closesAt={item.closesAt} />
                  </Pressable>
                ))
              )}
            </View>
          </View>
        )}

        {/* Past orders section */}
        {showPast && (
          <View style={s.section}>
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>{isHe ? 'הזמנות קודמות' : 'Past orders'}</Text>
            </View>
            <View style={s.pastList}>
              {PAST_ORDERS.map((p, i) => (
                <Pressable
                  key={i}
                  style={({ pressed }) => [s.pastCard, pressed && { opacity: 0.85 }]}
                  accessibilityRole="button"
                >
                  <View style={s.pastInitial}>
                    <Text style={s.pastInitialText}>{p.store[0]}</Text>
                  </View>
                  <View style={s.pastInfo}>
                    <Text style={s.pastName}>{p.store}</Text>
                    <Text style={s.pastSub}>{p.when} · ₪{p.total}</Text>
                  </View>
                  <View style={s.pastRight}>
                    <Text style={[s.pastStatus, p.status === 'Refunded' && s.pastStatusRefunded]}>
                      {isHe ? (p.status === 'Delivered' ? 'נמסר' : 'הוחזר') : p.status}
                    </Text>
                    {p.saved > 0 && (
                      <Text style={s.pastSaved}>
                        {isHe ? `חסכת ₪${p.saved}` : `saved ₪${p.saved}`}
                      </Text>
                    )}
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: D.bg },
  scroll:  { flex: 1 },
  content: { paddingBottom: 32 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: D.ink,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chips: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
    marginBottom: 4,
  },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: D.paper,
    borderWidth: 1,
    borderColor: D.br,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: D.primary,
    borderColor: D.primary,
  },
  chipText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: D.mu2,
  },
  chipTextActive: {
    color: '#FBF5EA',
  },

  section: { paddingHorizontal: 18, marginTop: 22 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle:  { fontFamily: fontFamily.bodyBold, fontSize: 15, color: D.ink },
  sectionBadge:  { fontFamily: fontFamily.body, fontSize: 12, color: D.mu2 },

  orderList: { gap: 10 },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: D.paper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: D.br,
    ...shadow.card,
  },
  orderInitial: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: D.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderInitialText: { fontFamily: fontFamily.display, fontSize: 18, color: D.primary },
  orderInfo:        { flex: 1 },
  orderName:        { fontFamily: fontFamily.bodyBold, fontSize: 14, color: D.ink },
  orderSub:         { fontFamily: fontFamily.body, fontSize: 11, color: D.mu2, marginTop: 2 },

  pastList: { gap: 8 },
  pastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: D.paper,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: D.br,
    ...shadow.card,
  },
  pastInitial: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: D.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastInitialText: { fontFamily: fontFamily.display, fontSize: 14, color: D.primary },
  pastInfo:        { flex: 1 },
  pastName:        { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.ink },
  pastSub:         { fontFamily: fontFamily.body, fontSize: 11, color: D.mu2, marginTop: 1 },
  pastRight:       { alignItems: 'flex-end', gap: 2 },
  pastStatus:      { fontFamily: fontFamily.bodyBold, fontSize: 11, color: D.leaf },
  pastStatusRefunded: { color: D.mu2 },
  pastSaved:       { fontFamily: fontFamily.body, fontSize: 10, color: D.leaf },
});
