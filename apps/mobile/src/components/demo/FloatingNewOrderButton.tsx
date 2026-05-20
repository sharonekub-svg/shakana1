import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter, type Href } from 'expo-router';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { env } from '@/lib/env';

const HIDDEN_PREFIXES = ['/auth-callback', '/login', '/welcome', '/profile/delete'];

const NAV_ITEMS: Array<{ label: string; href: Href; match: string }> = [
  { label: 'Home', href: '/user', match: '/user' },
  { label: 'New order', href: '/new-order', match: '/new-order' },
  { label: 'Profile', href: '/profile', match: '/profile' },
  { label: 'Merchant view', href: '/store', match: '/store' },
];

export function FloatingNewOrderButton() {
  const router = useRouter();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!env.enableDemo) {
      setVisible(false);
      return;
    }
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setVisible((current) => (current === true ? current : true));
      return;
    }

    let frame: number | null = null;
    const update = () => {
      const pathname = window.location.pathname;
      const scrollTop =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      const hidden = HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
      const nextVisible = !hidden && scrollTop > 220;
      setVisible((current) => (current === nextVisible ? current : nextVisible));
    };
    const requestUpdate = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        update();
      });
    };

    update();
    window.addEventListener('scroll', requestUpdate, { passive: true, capture: true });
    window.addEventListener('popstate', requestUpdate);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', requestUpdate, { capture: true });
      window.removeEventListener('popstate', requestUpdate);
    };
  }, []);

  if (!visible) return null;

  return (
    <View style={styles.nav} accessibilityRole="tablist">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.match || pathname.startsWith(`${item.match}/`);
        return (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => router.push(item.href)}
            style={({ pressed }) => [styles.button, active && styles.buttonActive, pressed && styles.pressed]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 22,
    zIndex: 50,
    maxWidth: 620,
    alignSelf: 'center',
    flexDirection: 'row',
    direction: 'ltr',
    gap: 8,
    padding: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryInk,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.glass,
  },
  button: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  label: {
    color: colors.ink,
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    textAlign: 'center',
  },
  labelActive: {
    color: colors.primaryInk,
  },
});
