import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';
import { useAuthStore } from '@/stores/authStore';

type IconProps = { color: string; active: boolean };
const sw = (active: boolean) => (active ? 2.2 : 1.7);

const renderNull = () => null;

function StoreIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 8h12l-1 12H7L6 8z" />
      <Path d="M9 8a3 3 0 016 0" />
    </Svg>
  );
}

function BuildingIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 21V5a2 2 0 012-2h7a2 2 0 012 2v16" />
      <Path d="M16 9h3a2 2 0 012 2v10" />
      <Path d="M9 8h2M9 12h2M9 16h2" />
    </Svg>
  );
}

function OrdersIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={4} y={3} width={16} height={18} rx={2} />
      <Path d="M8 8h8M8 12h8M8 16h5" />
    </Svg>
  );
}

function MessagesIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 12a8 8 0 01-12.1 6.9L4 20l1.2-4.4A8 8 0 1121 12z" />
    </Svg>
  );
}

function AccountIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21a8 8 0 0116 0" />
    </Svg>
  );
}

const TAB_ICONS: Record<string, (p: IconProps) => JSX.Element> = {
  merchant: StoreIcon,
  building: BuildingIcon,
  orders: OrdersIcon,
  messages: MessagesIcon,
  account: AccountIcon,
};

const LEFT_TABS = ['merchant', 'building'] as const;
const RIGHT_TABS = ['orders', 'messages', 'account'] as const;

function PlusButton() {
  const router = useRouter();
  return (
    <Pressable
      style={({ pressed }) => [bar.plusBtn, pressed && { opacity: 0.85 }]}
      onPress={() => router.push('/order/new')}
      accessibilityRole="button"
      accessibilityLabel="New Order"
    >
      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round">
        <Line x1={12} y1={5} x2={12} y2={19} />
        <Line x1={5} y1={12} x2={19} y2={12} />
      </Svg>
    </Pressable>
  );
}

type TabBarRoute = { key: string; name: string };

function CustomTabBar({ state, descriptors, navigation, isAdmin }: any) {
  const renderTab = (name: string) => {
    if (name === 'merchant' && !isAdmin) return null;
    const route = state.routes.find((r: TabBarRoute) => r.name === name);
    if (!route) return null;
    const options = descriptors[route.key]?.options ?? {};
    const isFocused = state.routes[state.index]?.key === route.key;
    const color = isFocused ? colors.tx : colors.mu2;
    const Icon = TAB_ICONS[name];

    const onPress = () => {
      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    };

    return (
      <Pressable key={route.key} style={bar.item} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: isFocused }}>
        {Icon ? <Icon color={color} active={isFocused} /> : null}
        <Text style={[bar.label, { color }]} numberOfLines={1}>
          {typeof options.title === 'string' ? options.title : name}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={bar.root}>
      <View style={bar.group}>{LEFT_TABS.map(renderTab)}</View>
      <View style={bar.center}>
        <PlusButton />
      </View>
      <View style={bar.group}>{RIGHT_TABS.map(renderTab)}</View>
    </View>
  );
}

const bar = StyleSheet.create({
  root: {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'flex-start',
    borderTopColor: colors.br,
    borderTopWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.98)',
    paddingTop: 8,
    paddingBottom: 8,
    height: 76,
    ...shadow.card,
  },
  group: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 3,
    paddingTop: 3,
  },
  label: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    textAlign: 'center',
  },
  center: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  plusBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.acc,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
});

const SHARED_SCREEN_OPTIONS = {
  headerShown: false,
  tabBarHideOnKeyboard: true,
};

const HIDDEN_SCREEN_OPTIONS = { ...SHARED_SCREEN_OPTIONS, tabBarButton: renderNull };

export default function TabsLayout() {
  const { language, t } = useLocale();
  const isHe = language === 'he';
  const profile = useAuthStore((s) => s.profile);
  const session = useAuthStore((s) => s.session);
  const isAdmin = !!session && profile?.is_admin === true;

  const merchantOptions = useMemo(() => ({ ...SHARED_SCREEN_OPTIONS, title: isHe ? 'חנויות' : 'Stores' }), [isHe]);
  const buildingOptions = useMemo(() => ({ ...SHARED_SCREEN_OPTIONS, title: isHe ? 'בניין' : 'Building' }), [isHe]);
  const ordersOptions = useMemo(() => ({ ...SHARED_SCREEN_OPTIONS, title: isHe ? 'הזמנות' : 'Orders' }), [isHe]);
  const messagesOptions = useMemo(() => ({ ...SHARED_SCREEN_OPTIONS, title: isHe ? 'הודעות' : 'Messages' }), [isHe]);
  const accountOptions = useMemo(() => ({ ...SHARED_SCREEN_OPTIONS, title: t('tabs.profile.title') }), [isHe]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Tabs screenOptions={SHARED_SCREEN_OPTIONS} tabBar={(props) => <CustomTabBar {...props} isAdmin={isAdmin} />}>
      {/* hidden screens */}
      <Tabs.Screen name="hiw" options={HIDDEN_SCREEN_OPTIONS} />
      <Tabs.Screen name="login" options={HIDDEN_SCREEN_OPTIONS} />
      <Tabs.Screen name="language" options={HIDDEN_SCREEN_OPTIONS} />
      <Tabs.Screen name="order" options={HIDDEN_SCREEN_OPTIONS} />

      {/* visible tabs */}
      <Tabs.Screen name="merchant" options={merchantOptions} />
      <Tabs.Screen name="building" options={buildingOptions} />
      <Tabs.Screen name="orders" options={ordersOptions} />
      <Tabs.Screen name="messages" options={messagesOptions} />
      <Tabs.Screen name="account" options={accountOptions} />
    </Tabs>
  );
}
