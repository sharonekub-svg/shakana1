import { useMemo } from 'react';
import { Tabs } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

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

function StoreTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <StoreIcon color={color} active={focused} />;
}
function BuildingTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <BuildingIcon color={color} active={focused} />;
}
function OrdersTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <OrdersIcon color={color} active={focused} />;
}
function MessagesTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <MessagesIcon color={color} active={focused} />;
}
function AccountTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <AccountIcon color={color} active={focused} />;
}

const SHARED_SCREEN_OPTIONS = {
  headerShown: false,
  tabBarPosition: 'bottom' as const,
  tabBarActiveTintColor: colors.tx,
  tabBarInactiveTintColor: colors.mu2,
  tabBarLabelStyle: { fontFamily: fontFamily.bodyBold, fontSize: 9 },
  tabBarItemStyle: { flex: 1, minWidth: 0, paddingTop: 3 },
  tabBarStyle: {
    borderTopColor: colors.br,
    borderTopWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.98)',
    paddingTop: 6,
    paddingBottom: 8,
    height: 76,
    flexDirection: 'row' as const,
    ...shadow.card,
  },
  tabBarHideOnKeyboard: true,
};

const HIDDEN_SCREEN_OPTIONS = { ...SHARED_SCREEN_OPTIONS, tabBarButton: renderNull };

export default function TabsLayout() {
  const { language, t } = useLocale();
  const isHe = language === 'he';

  const merchantOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'חנויות' : 'Stores',
    tabBarIcon: StoreTabIcon,
  }), [isHe]);

  const buildingOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'בניין' : 'Building',
    tabBarIcon: BuildingTabIcon,
  }), [isHe]);

  const ordersOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'הזמנות' : 'Orders',
    tabBarIcon: OrdersTabIcon,
  }), [isHe]);

  const messagesOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'הודעות' : 'Messages',
    tabBarIcon: MessagesTabIcon,
  }), [isHe]);

  const accountOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: t('tabs.profile.title'),
    tabBarIcon: AccountTabIcon,
  }), [isHe]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Tabs screenOptions={SHARED_SCREEN_OPTIONS}>
      {/* hidden screens */}
      <Tabs.Screen name="hiw" options={HIDDEN_SCREEN_OPTIONS} />
      <Tabs.Screen name="login" options={HIDDEN_SCREEN_OPTIONS} />
      <Tabs.Screen name="language" options={HIDDEN_SCREEN_OPTIONS} />

      {/* visible tabs */}
      <Tabs.Screen name="merchant" options={merchantOptions} />
      <Tabs.Screen name="building" options={buildingOptions} />
      <Tabs.Screen name="orders" options={ordersOptions} />
      <Tabs.Screen name="messages" options={messagesOptions} />
      <Tabs.Screen name="account" options={accountOptions} />
    </Tabs>
  );
}
