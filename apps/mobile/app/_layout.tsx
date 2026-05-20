import { useEffect, useMemo, useRef, useState } from 'react';
import { Stack, type Href, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider, focusManager, onlineManager } from '@tanstack/react-query';
import { Animated, AppState, Dimensions, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';

import { useAppFonts } from '@/theme/fonts';
import { ensureLanguageDirection } from '@/theme/rtl';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { useDemoCommerceStore } from '@/stores/demoCommerceStore';
import { initSentry, identifySentryUser, Sentry } from '@/lib/sentry';
import { initPostHog, identify, resetAnalytics } from '@/lib/posthog';
import { StripeProviderShim } from '@/components/StripeProviderShim';
import { consumePendingInvite, parseInviteToken, stashPendingInvite } from '@/lib/deeplinks';
import { peekPendingSharedProduct, consumePendingSharedProduct } from '@/lib/sharedProduct';
import { colors } from '@/theme/tokens';
import { useProfile } from '@/api/profile';
import { loadStoredLanguage, useLocaleStore } from '@/i18n/locale';
import { useProfileDraftStore } from '@/stores/profileDraftStore';
import { ToastLayer } from '@/components/primitives/ToastLayer';
import { FloatingNewOrderButton } from '@/components/demo/FloatingNewOrderButton';
import { FloatingLanguageButton } from '@/components/demo/FloatingLanguageButton';
import { CookieConsentBanner } from '@/components/primitives/CookieConsentBanner';
import { ErrorRecoveryState } from '@/components/primitives/ErrorRecoveryState';
import { SwipeMenu, MenuBtn } from '@/components/primitives/SwipeMenu';
import { SwipeMenuContext, createSwipeMenuController } from '@/components/primitives/SwipeMenuContext';
import { env } from '@/lib/env';
import { registerPushToken } from '@/lib/pushNotifications';

import '../global.css';

const { width: SCREEN_W } = Dimensions.get('window');

const ROOT_STACK_OPTIONS = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.bg },
  animation: 'slide_from_right' as const,
};

const MENU_HIDDEN_SEGMENTS = new Set(['(auth)', 'auth-callback', 'how-it-works', 'login', 'welcome']);
const AUTH_PATH_SEGMENTS = new Set(['address', 'name', 'phone', 'success']);

if (Platform.OS !== 'web') {
  SplashScreen.preventAutoHideAsync().catch(() => {});
}
initSentry();

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const errorMessage = error.message ?? String(error);
  const isRenderLoopError =
    errorMessage.includes('185') ||
    errorMessage.toLowerCase().includes('maximum update depth');
  const resetAndOpenLogin = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const key = window.localStorage.key(i);
          if (!key) continue;
          if (
            key.startsWith('shakana') ||
            key.startsWith('sb-') ||
            key.includes('supabase') ||
            key.includes('auth-token')
          ) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((key) => window.localStorage.removeItem(key));
        window.sessionStorage.clear();
      } catch {
        // If storage is blocked, a hard navigation still gives the app a clean render pass.
      }
      window.location.replace(`/login?recovered=1&t=${Date.now()}`);
      return;
    }
    retry();
  };

  useEffect(() => {
    if (!isRenderLoopError || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const timer = window.setTimeout(resetAndOpenLogin, 400);
    return () => window.clearTimeout(timer);
  }, [isRenderLoopError]);

  const reloadOnly = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.replace(`${window.location.pathname}?reload=${Date.now()}`);
      return;
    }
    retry();
  };

  return (
    <SafeAreaProvider>
      <ErrorRecoveryState
        title="Something went wrong"
        message="The app hit a temporary problem. Reset once and we will open a clean login screen."
        detail={errorMessage}
        actionLabel="Reset and open login"
        secondaryLabel="Reload only"
        onAction={resetAndOpenLogin}
        onSecondary={reloadOnly}
      />
    </SafeAreaProvider>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: { retry: 0 },
  },
});

onlineManager.setEventListener((setOnline) => {
  const sub = AppState.addEventListener('change', (s) => setOnline(s === 'active'));
  return () => sub.remove();
});

function RootLayoutInner() {
  const router = useRouter();
  const [bootstrapped, setBootstrapped] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const session = useAuthStore((s) => s.session);
  const hydrated = useAuthStore((s) => s.hydrated);
  const demoMode = useDemoCommerceStore((s) => s.demoMode);
  const draft = useProfileDraftStore((s) => s.draft);
  const profileQuery = useProfile(session?.user.id);
  const profile = profileQuery.data;
  const fontsLoaded = useAppFonts();
  const navReady = true;
  const pathname =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.location.pathname
      : '';
  const stableSegments = useMemo(() => pathname.split('/').filter(Boolean), [pathname]);
  const topSegment = stableSegments[0];
  const secondSegment = stableSegments[1];
  const navReadyRef = useRef(navReady);
  const pendingRoute = useRef<Href | null>(null);
  const pendingShareRoute = useRef<Href | null>(null);
  const pendingGuardRedirect = useRef<Href | null>(null);
  const routerRef = useRef(router);

  navReadyRef.current = navReady;
  routerRef.current = router;

  useEffect(() => {
    pendingGuardRedirect.current = null;
  }, [topSegment, secondSegment]);

  // Boot: RTL, Sentry, PostHog, Supabase session, deep link intake.
  useEffect(() => {
    let authSub: { subscription: { unsubscribe: () => void } } | null = null;
    let linkSub: { remove: () => void } | null = null;
    let mounted = true;

    (async () => {
      const storedLanguage = await loadStoredLanguage();
      useLocaleStore.setState({ language: storedLanguage });
      await ensureLanguageDirection(storedLanguage);
      await initPostHog();
      await useProfileDraftStore.getState().loadDraft();

      const { data: current } = await supabase.auth.getSession();
      setSession(current.session ?? null);
      if (current.session?.user) {
        identifySentryUser(current.session.user.id);
        identify(current.session.user.id);
        registerPushToken().catch(() => {});
      }
      setHydrated(true);

      const { data } = supabase.auth.onAuthStateChange((_ev, newSession) => {
        setSession(newSession ?? null);
        if (newSession?.user) {
          identifySentryUser(newSession.user.id);
          identify(newSession.user.id);
          registerPushToken().catch(() => {});
        } else {
          identifySentryUser(null);
          resetAnalytics();
        }
      });
      authSub = data;

      const pendingShare = await peekPendingSharedProduct();
      if (pendingShare) {
        pendingShareRoute.current = `/order/new?${new URLSearchParams({
          url: pendingShare.url,
          title: pendingShare.title,
          source: pendingShare.source,
        }).toString()}` as Href;
      }

      // Cold-start deep link → stash token for post-login claim.
      const initialUrl = await Linking.getInitialURL();
      const coldToken = parseInviteToken(initialUrl);
      if (coldToken) await stashPendingInvite(coldToken);

      linkSub = Linking.addEventListener('url', async ({ url }) => {
        const t = parseInviteToken(url);
        if (t) {
          const hasSession = !!useAuthStore.getState().session;
          if (!hasSession) {
            await stashPendingInvite(t);
          }
          const nextRoute = (hasSession ? `/join/${t}` : '/(auth)/welcome') as Href;
          if (!navReadyRef.current) {
            pendingRoute.current = nextRoute;
            return;
          }
          if (!hasSession) {
            routerRef.current.replace(nextRoute);
          } else {
            routerRef.current.push(nextRoute);
          }
        }
      });

      if (mounted) {
        setBootstrapped(true);
      }
    })()
      .catch((e) => {
        Sentry.captureException(e);
      })
      .finally(() => {
        if (mounted) {
          setBootstrapped(true);
        }
      });

    return () => {
      mounted = false;
      authSub?.subscription.unsubscribe();
      linkSub?.remove();
    };
  }, [setHydrated, setSession]);

  // Route gating.
  useEffect(() => {
    if (!navReady || !hydrated || !bootstrapped) return;
    const replaceFromGuard = (route: Href) => {
      if (pendingGuardRedirect.current === route) return;
      pendingGuardRedirect.current = route;
      setTimeout(() => {
        routerRef.current.replace(route);
      }, 0);
    };
    const inAuth = topSegment === '(auth)' || AUTH_PATH_SEGMENTS.has(String(topSegment));
    const inCallback = topSegment === 'auth-callback';
    const inShare = topSegment === 'share';
    const inJoin = topSegment === 'join';
    const isPublicRoute = topSegment === 'welcome' || topSegment === 'login' || String(topSegment) === 'how-it-works';
    const isDemoRoute =
      topSegment === 'user' ||
      topSegment === 'store' ||
      topSegment === 'profile' ||
      topSegment === 'messages' ||
      String(topSegment) === 'new-order';
    if (inCallback) return;
    if (inShare) return;
    if (inJoin && Platform.OS === 'web') return;
    if (isPublicRoute) return;
    if (isDemoRoute && (env.enableDemo || session)) return;
    if (session && !profileQuery.isFetched && !profileQuery.isError) return;
    const profileComplete =
      !!profile &&
      profile.first_name.trim().length > 0 &&
      profile.last_name.trim().length > 0;
    const profileAddressComplete =
      !!profile &&
      profile.city.trim().length > 0 &&
      profile.street.trim().length > 0 &&
      profile.building.trim().length > 0;
    const draftHasName =
      !!draft &&
      draft.first_name.trim().length > 0 &&
      draft.last_name.trim().length > 0;

    if (!session && !inAuth && !(Platform.OS === 'web' && inJoin)) {
      if (topSegment === 'user' && Platform.OS === 'web' && typeof window !== 'undefined') {
        const join = new URLSearchParams(window.location.search).get('join');
        if (join) void stashPendingInvite(join);
      }
      replaceFromGuard('/login');
    } else if (session && !env.enableDemo && profileComplete && !profileAddressComplete) {
      if (!inAuth || secondSegment !== 'address') {
        replaceFromGuard('/(auth)/address');
      }
    } else if (session && profileComplete && profileAddressComplete && inAuth && secondSegment !== 'success') {
      void consumePendingInvite().then((pending) => {
        const nextRoute = pending
          ? /^\d{4}$/.test(pending)
            ? `/user?join=${pending}`
            : `/join/${pending}`
          : '/user';
        replaceFromGuard(nextRoute as Href);
      });
    } else if (session && !profileComplete) {
      const nextRoute = (draftHasName ? '/(auth)/address' : '/(auth)/name') as Href;
      if (!inAuth) {
        replaceFromGuard(nextRoute);
      } else if (secondSegment !== (draftHasName ? 'address' : 'name')) {
        replaceFromGuard(nextRoute);
      }
    }
  }, [
    bootstrapped,
    demoMode,
    hydrated,
    navReady,
    session,
    profile,
    profileQuery.isFetched,
    profileQuery.isError,
    draft,
    topSegment,
    secondSegment,
  ]);

  useEffect(() => {
    setProfile(profile ?? null);
  }, [profile, setProfile]);

  useEffect(() => {
    if (!navReady || !pendingRoute.current) return;
    const nextRoute = pendingRoute.current;
    pendingRoute.current = null;
    router.replace(nextRoute as Href);
  }, [navReady, router]);

  useEffect(() => {
    if (!navReady || !session || !pendingShareRoute.current) return;
    const nextRoute = pendingShareRoute.current;
    pendingShareRoute.current = null;
    consumePendingSharedProduct().catch(() => {});
    router.replace(nextRoute as Href);
  }, [navReady, router, session]);

  // Query focus manager ties to AppState.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      focusManager.setFocused(s === 'active');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (fontsLoaded && bootstrapped) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, bootstrapped]);

  const showSplash = Platform.OS !== 'web' && (!fontsLoaded || !bootstrapped);
  const showMenu = navReady && !(topSegment && MENU_HIDDEN_SEGMENTS.has(topSegment));

  const menuCtrl = useRef(createSwipeMenuController()).current;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpenRef = useRef(false);

  useEffect(() => {
    const id = menuCtrl.progress.addListener(({ value }) => {
      const isOpen = value > 0.05;
      setMenuOpen((current) => (current === isOpen ? current : isOpen));
      menuOpenRef.current = isOpen;
    });
    return () => menuCtrl.progress.removeListener(id);
  }, [menuCtrl]);

  const swipePan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => {
        if (menuOpenRef.current) return g.dx < -20;
        return g.dx > 30 && Math.abs(g.dy) < 60 && g.moveX < 50;
      },
      onPanResponderRelease: (_, g) => {
        if (menuOpenRef.current) {
          if (g.dx < -40) menuCtrl.close();
        } else {
          if (g.dx > 60) menuCtrl.open();
        }
      },
    }),
  ).current;

  const DRIVER = Platform.OS !== 'web';
  const contentScale = menuCtrl.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88], extrapolate: 'clamp' });
  const contentTranslateX = menuCtrl.progress.interpolate({ inputRange: [0, 1], outputRange: [0, SCREEN_W * 0.6], extrapolate: 'clamp' });
  const contentTranslateY = menuCtrl.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 28], extrapolate: 'clamp' });
  const contentBorderRadius = menuCtrl.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 22], extrapolate: 'clamp' });

  return (
    <SwipeMenuContext.Provider value={menuCtrl}>
      <View style={styles.container} {...swipePan.panHandlers}>
        <StatusBar style={menuOpen ? 'light' : 'dark'} />

        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#0D0D0F', opacity: menuCtrl.progress }]} />
        </View>

        <Animated.View
          style={[
            styles.contentWrap,
            DRIVER
              ? { transform: [{ scale: contentScale }, { translateX: contentTranslateX }, { translateY: contentTranslateY }], borderRadius: contentBorderRadius, overflow: 'hidden' }
              : { transform: [{ scale: contentScale }], borderRadius: contentBorderRadius, overflow: 'hidden' },
          ]}
        >
          <Stack screenOptions={ROOT_STACK_OPTIONS}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth-callback" />
            <Stack.Screen name="how-it-works" />
            <Stack.Screen name="join/[token]" />
            <Stack.Screen name="login" />
            <Stack.Screen name="order" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="share" />
            <Stack.Screen name="store" />
            <Stack.Screen name="user" />
          </Stack>
          {showSplash ? <View pointerEvents="none" style={styles.splashOverlay} /> : null}
        </Animated.View>

        <SwipeMenu visible={menuOpen} />
        {showMenu ? <MenuBtn /> : null}

        <FloatingLanguageButton visible={navReady && topSegment !== 'auth-callback'} />
        <FloatingNewOrderButton />
        <CookieConsentBanner />
        <ToastLayer />
      </View>
    </SwipeMenuContext.Provider>
  );
}

export default Sentry.wrap(function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StripeProviderShim>
          <RootLayoutInner />
        </StripeProviderShim>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0D0F',
  },
  contentWrap: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
  },
});
