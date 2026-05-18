import { Tabs, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect, Line } from 'react-native-svg';

import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

type IconProps = { color: string; active: boolean };
const sw = (active: boolean) => (active ? 2.2 : 1.7);

function HomeIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 11l9-7 9 7" />
      <Path d="M5 10v10h14V10" />
      <Path d="M9 20v-6h6v6" />
    </Svg>
  );
}

function OrdersIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={4} width={18} height={16} rx={4} />
      <Line x1={7} y1={9} x2={17} y2={9} />
      <Line x1={7} y1={13} x2={13} y2={13} />
      <Path d="M16 13l1.5 1.5L21 11" />
    </Svg>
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

function ProfileIcon({ color, active }: IconProps) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <Circle cx={12} cy={7} r={4} />
    </Svg>
  );
}

export default function TabsLayout() {
  const { language, t } = useLocale();
  const router = useRouter();
  const mainRoutes = new Set(['building', 'orders', 'merchant', 'account', 'language']);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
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
          flexDirection: 'row',
          ...shadow.card,
        },
        tabBarHideOnKeyboard: true,
        tabBarButton: mainRoutes.has(route.name) ? undefined : () => null,
        tabBarIcon: ({ color, focused }) => {
          if (route.name === 'building') return <HomeIcon color={color} active={focused} />;
          if (route.name === 'orders') return <OrdersIcon color={color} active={focused} />;
          if (route.name === 'merchant') return <StoreIcon color={color} active={focused} />;
          return <ProfileIcon color={color} active={focused} />;
        },
      })}
    >
      <Tabs.Screen name="building" options={{ title: language === 'he' ? 'בית' : 'Home' }} />
      <Tabs.Screen name="orders" options={{ title: t('tabs.orders.title') }} />
      <Tabs.Screen
        name="language"
        options={{
          title: '',
          tabBarButton: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={language === 'he' ? 'הזמנה חדשה' : 'New order'}
              onPress={() => router.push('/order/new')}
              style={styles.plusSlot}
            >
              <View style={styles.plusBtn}>
                <Text style={styles.plusBtnText}>+</Text>
              </View>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="merchant" options={{ title: language === 'he' ? 'חנות' : 'Store' }} />
      <Tabs.Screen name="account" options={{ title: t('tabs.profile.title') }} />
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
