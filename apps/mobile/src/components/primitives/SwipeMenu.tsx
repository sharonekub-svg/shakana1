import { Animated, Dimensions, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';

import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';
import { useSwipeMenu } from './SwipeMenuContext';

const { width: W, height: H } = Dimensions.get('window');

type NavItem = {
  labelHe: string;
  labelEn: string;
  subHe: string;
  subEn: string;
  route: string;
  segment: string;
};

const NAV: NavItem[] = [
  { labelHe: 'בית', labelEn: 'Home', subHe: 'הבניין שלך', subEn: 'Your building', route: '/(tabs)/building', segment: 'building' },
  { labelHe: 'איך זה עובד', labelEn: 'How it works', subHe: 'המדריך המלא', subEn: 'The full guide', route: '/how-it-works', segment: 'how-it-works' },
  { labelHe: 'הזמנות', labelEn: 'Orders', subHe: 'כל ההזמנות שלי', subEn: 'All my orders', route: '/(tabs)/orders', segment: 'orders' },
  { labelHe: 'פרופיל', labelEn: 'Profile', subHe: 'הגדרות וחשבון', subEn: 'Settings & account', route: '/(tabs)/account', segment: 'account' },
];

const STAGGER_MS = 60;

export function SwipeMenu({ visible }: { visible: boolean }) {
  const { progress, close } = useSwipeMenu();
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const segments = useSegments();
  const activeSegment = segments[1] ?? segments[0] ?? '';

  const itemAnims = useRef(NAV.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (visible) {
      Animated.stagger(
        STAGGER_MS,
        itemAnims.map((a) =>
          Animated.spring(a, {
            toValue: 1,
            useNativeDriver: true,
            mass: 0.5,
            stiffness: 220,
            damping: 20,
          }),
        ),
      ).start();
    } else {
      itemAnims.forEach((a) => a.setValue(0));
    }
  }, [visible, itemAnims]);

  function navigate(route: string) {
    close();
    setTimeout(() => {
      router.replace(route as any);
    }, 220);
  }

  const pointerEvents = visible ? 'auto' : 'none';

  return (
    <Animated.View
      pointerEvents={pointerEvents}
      style={[styles.overlay, { opacity: progress }]}
    >
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          onPress={close}
          hitSlop={14}
          style={styles.closeBtn}
        >
          <Text style={styles.closeX}>×</Text>
        </Pressable>

        <View style={styles.nav}>
          {NAV.map((item, i) => {
            const anim = itemAnims[i] ?? new Animated.Value(0);
            const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [32, 0] });
            const isActive = activeSegment === item.segment || activeSegment.includes(item.segment);
            return (
              <Animated.View key={item.route} style={{ opacity: anim, transform: [{ translateY }] }}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigate(item.route)}
                  style={({ pressed }) => [styles.navItem, pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                    {isHe ? item.labelHe : item.labelEn}
                  </Text>
                  <Text style={styles.navSub}>
                    {isHe ? item.subHe : item.subEn}
                  </Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>SHAKANA</Text>
        </View>
      </View>
    </Animated.View>
  );
}

export function MenuBtn() {
  const { open } = useSwipeMenu();
  const { language } = useLocale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={language === 'he' ? 'תפריט' : 'Menu'}
      onPress={open}
      hitSlop={10}
      style={({ pressed }) => [styles.menuBtn, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.menuBtnLines}>
        <View style={styles.line} />
        <View style={[styles.line, { width: 16 }]} />
        <View style={styles.line} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9000,
    flexDirection: 'row',
  },
  backdrop: {
    width: '15%',
    height: '100%',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#0D0D0F',
    paddingTop: Platform.OS === 'ios' ? 60 : 36,
    paddingBottom: 40,
    paddingHorizontal: 32,
    justifyContent: 'space-between',
  },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: {
    fontSize: 36,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 40,
  },
  nav: {
    flex: 1,
    justifyContent: 'center',
    gap: 0,
  },
  navItem: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  navLabel: {
    fontFamily: fontFamily.display,
    fontSize: W > 375 ? 52 : 42,
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: -1.5,
    lineHeight: W > 375 ? 58 : 48,
  },
  navLabelActive: {
    color: '#FFFFFF',
  },
  navSub: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: 'rgba(255,255,255,0.35)',
    marginTop: 2,
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: 'flex-start',
  },
  footerText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 3,
    color: 'rgba(255,255,255,0.2)',
  },
  menuBtn: {
    position: 'absolute',
    right: 16,
    bottom: Platform.OS === 'web' ? 22 : 20,
    zIndex: 52,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#0D0D0F',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  menuBtnLines: { gap: 5, alignItems: 'flex-end' },
  line: {
    width: 22,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#FFFFFF',
  },
});
