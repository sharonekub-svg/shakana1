import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Path } from 'react-native-svg';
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

function BellIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={D.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <Path d="M13.73 21a2 2 0 01-3.46 0" />
    </Svg>
  );
}

function SearchIcon() {
  return (
    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={D.mu2} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={11} cy={11} r={8} />
      <Line x1={21} y1={21} x2={16.65} y2={16.65} />
    </Svg>
  );
}

function PlusIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={D.paper} strokeWidth={2.2} strokeLinecap="round">
      <Line x1={12} y1={5} x2={12} y2={19} />
      <Line x1={5} y1={12} x2={19} y2={12} />
    </Svg>
  );
}

function TimerDot({ closesAt }: { closesAt: number }) {
  const remaining = Math.max(0, closesAt - Date.now());
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const label = remaining > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : 'Closed';
  return (
    <View style={tm.pill}>
      <View style={[tm.dot, remaining <= 0 && { backgroundColor: D.mu2 }]} />
      <Text style={[tm.label, remaining <= 0 && { color: D.mu2 }]}>{label}</Text>
    </View>
  );
}
const tm = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: D.accLight },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: D.primary },
  label: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: D.primary, fontVariant: ['tabular-nums'] },
});

const BROWSE_STORES = [
  { id: 'hm',     name: 'H&M',      cat: 'Fashion',    live: 4, accent: '#D4001A' },
  { id: 'zara',   name: 'Zara',     cat: 'Fashion',    live: 2, accent: '#111111' },
  { id: 'amazon', name: 'Amazon',   cat: 'Everything', live: 3, accent: '#E47911' },
  { id: 'bloom',  name: 'Bloom',    cat: 'Beauty',     live: 0, accent: '#B58787' },
  { id: 'casa',   name: 'Casa Mia', cat: 'Home',       live: 1, accent: '#927874' },
  { id: 'sprint', name: 'Sprint+',  cat: 'Sport',      live: 3, accent: '#6F7A4A' },
] as const;

const CATS = ['All', 'Fashion', 'Beauty', 'Home', 'Sport', 'Everything'] as const;

const AVATAR_COLORS = ['#9C7B7B', '#C8A88B', '#6E3437', '#B58787', '#927874'];

export default function MerchantTab() {
  const router = useRouter();
  const profile = useAuthStore((s) => s.profile);
  const session = useAuthStore((s) => s.session);
  const orders = useDemoCommerceStore((s) => s.orders);
  const [activeCat, setActiveCat] = useState<string>('All');
  const { language } = useLocale();
  const isHe = language === 'he';

  const buildingName = profile?.building || 'Vital 14';
  const city = profile?.city || 'Tel Aviv';
  const firstName = profile?.first_name || (session ? '' : 'there');

  const activeOrders = orders.filter((o) => o.status === 'collecting');

  const filteredStores =
    activeCat === 'All' ? BROWSE_STORES : BROWSE_STORES.filter((s) => s.cat === activeCat);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={s.header}>
          <View style={s.headerText}>
            <Text style={s.location} numberOfLines={1}>{buildingName} · {city}</Text>
            <Text style={s.greeting}>{isHe ? `שלום, ${firstName}` : `Hi, ${firstName}`}</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Pressable style={s.bellBtn} accessibilityRole="button">
            <BellIcon />
            <View style={s.bellDot} />
          </Pressable>
        </View>

        {/* Search bar */}
        <Pressable style={s.searchBar} accessibilityRole="button">
          <SearchIcon />
          <Text style={s.searchText}>{isHe ? 'חפש חנויות או מוצרים' : 'Search stores or items'}</Text>
        </Pressable>

        {/* Active in your building */}
        {activeOrders.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionRow}>
              <Text style={s.sectionTitle}>{isHe ? 'פעיל בבניין שלך' : 'Active in your building'}</Text>
              <Text style={s.sectionAction}>{isHe ? 'הכל' : 'See all'}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hScroll}>
              {activeOrders.map((order) => {
                const store = demoStores[order.brand];
                const memberCount = order.participants.length;
                const savedPerPerson = Math.round(25 / Math.max(memberCount, 1));
                return (
                  <Pressable
                    key={order.id}
                    style={({ pressed }) => [s.groupCard, pressed && { opacity: 0.85 }]}
                    onPress={() => router.push(`/order/${order.id}` as any)}
                    accessibilityRole="button"
                  >
                    <View style={s.groupCardTop}>
                      <View style={[s.storeInitial, { backgroundColor: colors.accLight }]}>
                        <Text style={s.storeInitialText}>{store.name[0]}</Text>
                      </View>
                      <View style={s.groupCardInfo}>
                        <Text style={s.groupCardName}>{store.name}</Text>
                        <Text style={s.groupCardHost} numberOfLines={1}>
                          {order.participants[0]?.name ?? 'Neighbor'} · {isHe ? 'קומה 3' : '3rd floor'}
                        </Text>
                      </View>
                      <TimerDot closesAt={order.closesAt} />
                    </View>
                    <View style={s.groupCardBottom}>
                      <View style={s.avatarStack}>
                        {order.participants.slice(0, 4).map((p, i) => (
                          <View
                            key={p.id}
                            style={[s.avatar, { backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length], marginLeft: i === 0 ? 0 : -8, zIndex: 4 - i }]}
                          >
                            <Text style={s.avatarText}>{p.name[0]}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={s.groupCardMembers}>{memberCount} {isHe ? 'הצטרפו' : 'joined'}</Text>
                      <View style={{ flex: 1 }} />
                      <Text style={s.groupCardSaved}>+₪{savedPerPerson}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Browse stores */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>{isHe ? 'גלה חנויות' : 'Browse stores'}</Text>
          </View>

          {/* Category chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.catScroll}>
            {CATS.map((c) => (
              <Pressable
                key={c}
                style={[s.catChip, activeCat === c && s.catChipActive]}
                onPress={() => setActiveCat(c)}
                accessibilityRole="button"
              >
                <Text style={[s.catChipText, activeCat === c && s.catChipTextActive]}>{c}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Store grid */}
          <View style={s.storeGrid}>
            {filteredStores.map((store) => (
              <Pressable
                key={store.id}
                style={({ pressed }) => [s.storeCard, pressed && { opacity: 0.82 }]}
                onPress={() => router.push('/order/new' as any)}
                accessibilityRole="button"
              >
                <View style={[s.storeLogoArea, { backgroundColor: store.accent + '18' }]}>
                  <Text style={[s.storeLogoText, { color: store.accent }]}>{store.name}</Text>
                </View>
                <View style={s.storeCardBottom}>
                  <View>
                    <Text style={s.storeName}>{store.name}</Text>
                    <Text style={s.storeCat}>{store.cat}</Text>
                  </View>
                  {store.live > 0 ? (
                    <View style={s.liveRow}>
                      <View style={s.liveDot} />
                      <Text style={s.liveText}>{store.live} live</Text>
                    </View>
                  ) : (
                    <Text style={s.quietText}>{isHe ? 'שקט' : 'quiet'}</Text>
                  )}
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {/* New order CTA */}
        <View style={s.ctaWrap}>
          <Pressable
            style={({ pressed }) => [s.ctaBtn, pressed && { opacity: 0.88 }]}
            onPress={() => router.push('/order/new' as any)}
            accessibilityRole="button"
          >
            <PlusIcon />
            <Text style={s.ctaBtnText}>{isHe ? 'פתח הזמנה קבוצתית חדשה' : 'Start a new group order'}</Text>
          </Pressable>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: D.bg },
  scroll:  { flex: 1 },
  content: { paddingBottom: 32 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 14,
  },
  headerText: { gap: 2 },
  location: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 0.6,
    color: D.mu2,
    textTransform: 'uppercase',
  },
  greeting: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    lineHeight: 28,
    color: D.ink,
    letterSpacing: -0.3,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: D.paper,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: D.br,
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: D.primary,
    borderWidth: 1.5,
    borderColor: D.paper,
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: D.paper,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: D.br,
    ...shadow.card,
  },
  searchText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: D.mu2,
  },

  section:     { marginBottom: 22 },
  sectionRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 12 },
  sectionTitle:{ fontFamily: fontFamily.bodyBold, fontSize: 15, color: D.ink },
  sectionAction:{ fontFamily: fontFamily.bodyBold, fontSize: 12, color: D.primary },

  hScroll: { paddingHorizontal: 18, gap: 10, paddingBottom: 4 },

  groupCard: {
    width: 220,
    padding: 14,
    backgroundColor: D.paper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: D.br,
    gap: 12,
    ...shadow.card,
  },
  groupCardTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  storeInitial: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeInitialText: {
    fontFamily: fontFamily.display,
    fontSize: 16,
    color: D.primary,
  },
  groupCardInfo: { flex: 1 },
  groupCardName: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.ink },
  groupCardHost: { fontFamily: fontFamily.body, fontSize: 10, color: D.mu2, marginTop: 1 },

  groupCardBottom: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: D.paper,
  },
  avatarText: { fontFamily: fontFamily.bodyBold, fontSize: 9, color: D.paper },
  groupCardMembers: { fontFamily: fontFamily.body, fontSize: 11, color: D.mu },
  groupCardSaved: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: D.lime },

  catScroll: { paddingHorizontal: 18, gap: 8, paddingBottom: 12 },
  catChip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: D.paper,
    borderWidth: 1,
    borderColor: D.br,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catChipActive: { backgroundColor: D.primary, borderColor: D.primary },
  catChipText:       { fontFamily: fontFamily.bodyBold, fontSize: 12, color: D.mu },
  catChipTextActive: { color: D.paper },

  storeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    gap: 10,
  },
  storeCard: {
    width: '47.5%',
    backgroundColor: D.paper,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: D.br,
    ...shadow.card,
  },
  storeLogoArea: {
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeLogoText: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    letterSpacing: -0.5,
  },
  storeCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    paddingTop: 9,
  },
  storeName: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: D.ink },
  storeCat:  { fontFamily: fontFamily.body, fontSize: 10, color: D.mu2, marginTop: 1 },
  liveRow:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  liveDot:   { width: 5, height: 5, borderRadius: 2.5, backgroundColor: D.lime },
  liveText:  { fontFamily: fontFamily.bodyBold, fontSize: 10, color: D.lime },
  quietText: { fontFamily: fontFamily.body, fontSize: 10, color: D.mu2 },

  ctaWrap: { paddingHorizontal: 18, marginTop: 4 },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 999,
    backgroundColor: D.primary,
    ...shadow.cta,
  },
  ctaBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: D.paper,
  },
});
