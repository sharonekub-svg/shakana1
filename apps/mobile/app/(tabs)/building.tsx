import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/authStore';
import { useDemoCommerceStore } from '@/stores/demoCommerceStore';
import { demoStores } from '@/demo/catalog';
import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const D = {
  bg:      colors.bg,
  paper:   colors.s1,
  ink:     colors.tx,
  mu:      colors.mu,
  mu2:     colors.mu2,
  primary: colors.acc,
  br:      colors.br,
  lime:    colors.lime,
  accLight: colors.accLight,
} as const;

const DEMO_NEIGHBORS = [
  { name: 'Liat',  apt: 'Apt 7',  color: '#9C7B7B', online: true,  inOrder: true },
  { name: 'Roi',   apt: 'Apt 4',  color: '#C8A88B', online: false, inOrder: true },
  { name: 'Maya',  apt: 'Apt 12', color: '#B58787', online: true,  inOrder: false },
  { name: 'Ari',   apt: 'Apt 9',  color: '#6E3437', online: false, inOrder: false },
  { name: 'Dana',  apt: 'Apt 2',  color: '#927874', online: false, inOrder: false },
];

function MoreIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={D.ink} strokeWidth={1.8} strokeLinecap="round">
      <Circle cx={12} cy={5} r={1} fill={D.ink} />
      <Circle cx={12} cy={12} r={1} fill={D.ink} />
      <Circle cx={12} cy={19} r={1} fill={D.ink} />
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

export default function BuildingTab() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const orders  = useDemoCommerceStore((s) => s.orders);
  const { language } = useLocale();
  const isHe = language === 'he';

  const buildingName = profile?.building || 'Vital 14';
  const city         = profile?.city     || 'Tel Aviv';
  const neighborhood = 'Florentin';

  const activeOrders = orders.filter((o) => o.status === 'collecting');
  const neighborCount = DEMO_NEIGHBORS.length + 7;
  const savedTotal    = activeOrders.reduce((sum, o) => sum + o.participants.length * 18, 482);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* Top bar */}
        <View style={s.topBar}>
          <View style={{ width: 36 }} />
          <Text style={s.topTitle}>{isHe ? 'הבניין שלי' : 'My building'}</Text>
          <Pressable style={s.moreBtn} accessibilityRole="button">
            <MoreIcon />
          </Pressable>
        </View>

        {/* Hero card — burgundy */}
        <View style={s.heroPad}>
          <View style={s.heroCard}>
            <View style={s.heroCircle} />
            <Text style={s.heroLabel}>{isHe ? 'הבניין שלך' : 'YOUR BUILDING'}</Text>
            <Text style={s.heroName}>{buildingName}</Text>
            <Text style={s.heroSub}>{neighborhood} · {city}</Text>
            <View style={s.heroStats}>
              <View style={s.heroStat}>
                <Text style={s.heroStatNum}>{neighborCount}</Text>
                <Text style={s.heroStatLbl}>{isHe ? 'שכנים' : 'neighbors'}</Text>
              </View>
              <View style={s.heroStat}>
                <Text style={s.heroStatNum}>{activeOrders.length || 2}</Text>
                <Text style={s.heroStatLbl}>{isHe ? 'הזמנות פעילות' : 'active orders'}</Text>
              </View>
              <View style={s.heroStat}>
                <Text style={s.heroStatNum}>₪{savedTotal}</Text>
                <Text style={s.heroStatLbl}>{isHe ? 'נחסך ביחד' : 'saved together'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Active orders section */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>{isHe ? 'הזמנות פעילות כאן' : 'Active orders here'}</Text>
          </View>
          <View style={s.orderList}>
            {activeOrders.length > 0 ? (
              activeOrders.map((order) => {
                const store = demoStores[order.brand];
                const host = order.participants[0]?.name ?? 'Neighbor';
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
                      <Text style={s.orderHost}>{host} · {isHe ? 'קומה 3' : 'Apt 7'}</Text>
                    </View>
                    <TimerPill closesAt={order.closesAt} />
                  </Pressable>
                );
              })
            ) : (
              /* Fallback demo cards when no real orders exist */
              [
                { name: 'H&M',  host: isHe ? 'ליאת · דירה 7' : 'Liat · Apt 7',  closesAt: Date.now() + 23 * 60000 + 14000 },
                { name: 'Zara', host: isHe ? 'את/ה'           : 'You',            closesAt: Date.now() + 1  * 60000 + 42000 },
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
                    <Text style={s.orderHost}>{item.host}</Text>
                  </View>
                  <TimerPill closesAt={item.closesAt} />
                </Pressable>
              ))
            )}
          </View>
        </View>

        {/* Neighbors section */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>{isHe ? 'שכנים' : 'Neighbors'}</Text>
            <Pressable accessibilityRole="button">
              <Text style={s.sectionAction}>{isHe ? 'הזמן' : 'Invite'}</Text>
            </Pressable>
          </View>
          <View style={s.neighborList}>
            {DEMO_NEIGHBORS.map((n, i) => (
              <View key={i} style={s.neighborRow}>
                <View style={s.avatarWrap}>
                  <View style={[s.avatar, { backgroundColor: n.color }]}>
                    <Text style={s.avatarText}>{n.name[0]}</Text>
                  </View>
                  {n.online && <View style={s.onlineDot} />}
                </View>
                <View style={s.neighborInfo}>
                  <Text style={s.neighborName}>{n.name}</Text>
                  <Text style={s.neighborSub}>
                    {n.apt}{n.inOrder ? (isHe ? ' · בהזמנה' : ' · in 1 order') : ''}
                  </Text>
                </View>
                <Pressable style={s.sayHiBtn} accessibilityRole="button">
                  <Text style={s.sayHiText}>{isHe ? 'שלום' : 'Say hi'}</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>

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
  moreBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroPad:  { paddingHorizontal: 18, marginBottom: 6 },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    backgroundColor: D.primary,
    overflow: 'hidden',
    position: 'relative',
  },
  heroCircle: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(251,245,234,0.07)',
  },
  heroLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 2,
    color: 'rgba(251,245,234,0.7)',
  },
  heroName: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    lineHeight: 30,
    color: '#FBF5EA',
    marginTop: 6,
  },
  heroSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: 'rgba(251,245,234,0.8)',
    marginTop: 4,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 18,
    marginTop: 14,
    alignItems: 'flex-end',
  },
  heroStat:    { gap: 2 },
  heroStatNum: { fontFamily: fontFamily.display, fontSize: 22, color: '#FBF5EA' },
  heroStatLbl: { fontFamily: fontFamily.body, fontSize: 10, color: 'rgba(251,245,234,0.7)' },

  section: { paddingHorizontal: 18, marginTop: 22 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle:  { fontFamily: fontFamily.bodyBold, fontSize: 15, color: D.ink },
  sectionAction: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.primary },

  orderList: { gap: 10 },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: D.paper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: D.br,
    ...shadow.card,
  },
  orderInitial: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: D.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderInitialText: { fontFamily: fontFamily.display, fontSize: 16, color: D.primary },
  orderInfo:        { flex: 1 },
  orderName:        { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.ink },
  orderHost:        { fontFamily: fontFamily.body, fontSize: 11, color: D.mu2, marginTop: 2 },

  neighborList: { gap: 0 },
  neighborRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fontFamily.display, fontSize: 16, color: '#FBF5EA' },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: D.lime,
    borderWidth: 2,
    borderColor: D.bg,
  },
  neighborInfo: { flex: 1 },
  neighborName: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.ink },
  neighborSub:  { fontFamily: fontFamily.body, fontSize: 11, color: D.mu2, marginTop: 1 },
  sayHiBtn: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: D.paper,
    borderWidth: 1,
    borderColor: D.br,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sayHiText: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: D.ink },
});
