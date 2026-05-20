import { useMemo } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Line, Polyline } from 'react-native-svg';

import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

type IconProps = { color: string; active: boolean };
const sw = (active: boolean) => (active ? 2.2 : 1.7);

const renderNull = () => null;

function NewOrderTabButton() {
  const router = useRouter();
  const { language } = useLocale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={language === 'he' ? 'הזמנה חדשה' : 'New order'}
      onPress={() => router.push('/new-order')}
      style={styles.plusSlot}
    >
      <View style={styles.plusBtn}>
        <Text style={styles.plusBtnText}>+</Text>
      </View>
    </Pressable>
  );
}

function StoreIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 9l1-5h16l1 5" />
      <Path d="M3 9a2 2 0 002 2 2 2 0 002-2 2 2 0 002 2 2 2 0 002-2 2 2 0 002 2 2 2 0 002-2" />
      <Path d="M5 20h14V11" />
      <Path d="M10 20v-5h4v5" />
    </Svg>
  );
}

function LoginIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" />
      <Polyline points="10 17 15 12 10 7" />
      <Line x1={15} y1={12} x2={3} y2={12} />
    </Svg>
  );
}

function ProfileIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <Circle cx={12} cy={7} r={4} />
    </Svg>
  );
}

function HowItWorksIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={10} />
      <Path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
      <Line x1={12} y1={17} x2={12} y2={17} strokeWidth={2.5} />
    </Svg>
  );
}

function MessagesIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 1 1 17 0Z" />
    </Svg>
  );
}

function StoreTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <StoreIcon color={color} active={focused} />;
}
function LoginTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <LoginIcon color={color} active={focused} />;
}
function ProfileTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <ProfileIcon color={color} active={focused} />;
}
function HowItWorksTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <HowItWorksIcon color={color} active={focused} />;
}
function MessagesTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return <MessagesIcon color={color} active={focused} />;
}

const SHARED_SCREEN_OPTIONS = {
  headerShown: false,
  tabBarActiveTintColor: colors.acc,
  tabBarInactiveTintColor: colors.mu2,
  tabBarLabelStyle: { fontFamily: fontFamily.bodyBold, fontSize: 9 },
  tabBarItemStyle: { flex: 1, minWidth: 0, paddingTop: 3 },
  tabBarStyle: {
    borderTopColor: colors.br,
    borderTopWidth: 1,
    backgroundColor: colors.card,
    paddingTop: 6,
    paddingBottom: 8,
    height: 76,
    flexDirection: 'row' as const,
    ...shadow.card,
  },
  tabBarHideOnKeyboard: true,
};

const HIDDEN_SCREEN_OPTIONS = { ...SHARED_SCREEN_OPTIONS, tabBarButton: renderNull };
const LANGUAGE_TAB_OPTIONS = { ...SHARED_SCREEN_OPTIONS, title: '', tabBarButton: NewOrderTabButton };

export default function TabsLayout() {
  const { language, t } = useLocale();
  const isHe = language === 'he';

  const merchantOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'חנות' : 'Store',
    tabBarIcon: StoreTabIcon,
  }), [isHe]);

  const loginOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'כניסה' : 'Login',
    tabBarIcon: LoginTabIcon,
  }), [isHe]);

  const accountOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: t('tabs.profile.title'),
    tabBarIcon: ProfileTabIcon,
  }), [isHe]); // eslint-disable-line react-hooks/exhaustive-deps

  const hiwOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'איך זה עובד' : 'How it works',
    tabBarIcon: HowItWorksTabIcon,
  }), [isHe]);

  const messagesOptions = useMemo(() => ({
    ...SHARED_SCREEN_OPTIONS,
    title: isHe ? 'הודעות' : 'Messages',
    tabBarIcon: MessagesTabIcon,
  }), [isHe]);

  return (
    <Tabs screenOptions={SHARED_SCREEN_OPTIONS}>
      {/* hidden screens */}
      <Tabs.Screen name="building" options={HIDDEN_SCREEN_OPTIONS} />
      <Tabs.Screen name="orders" options={HIDDEN_SCREEN_OPTIONS} />

      {/* visible tabs */}
      <Tabs.Screen name="merchant" options={merchantOptions} />
      <Tabs.Screen name="login" options={loginOptions} />
      <Tabs.Screen name="language" options={LANGUAGE_TAB_OPTIONS} />
      <Tabs.Screen name="messages" options={messagesOptions} />
      <Tabs.Screen name="account" options={accountOptions} />
      <Tabs.Screen name="hiw" options={hiwOptions} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  plusSlot: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 3,
  },
  plusBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.acc,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -8,
    ...shadow.cta,
  },
  plusBtnText: {
    color: colors.white,
    fontSize: 28,
    fontFamily: fontFamily.bodyBold,
    lineHeight: 32,
  },
});
