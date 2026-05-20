import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useClaimInvite } from '@/api/invites';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { stashPendingInvite } from '@/lib/deeplinks';
import { formatAgorot } from '@/utils/format';
import { formatCompactDuration } from '@/utils/timer';
import { useLocale } from '@/i18n/locale';
import { supabase } from '@/lib/supabase';
import { env } from '@/lib/env';

type OrderPreview = {
  order: {
    id: string;
    product_title: string | null;
    product_price_agorot: number;
    store_label: string | null;
    estimated_shipping_agorot: number | null;
    closes_at: string | null;
    status: string;
    max_participants: number;
  };
  founder: { name: string; city: string } | null;
  participants_count: number;
  participant_details: Array<{ name: string; city: string }>;
  is_closed: boolean;
};

function CloseIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.ink3} strokeWidth={2} strokeLinecap="round">
      <Path d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

function ShareIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.ink3} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" />
    </Svg>
  );
}

export default function OrderPreviewScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const session = useAuthStore((s) => s.session);
  const claim = useClaimInvite();
  const pushToast = useUiStore((s) => s.pushToast);

  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    const fetchPreview = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const authToken = sessionData.session?.access_token ?? env.supabaseAnonKey;
      const baseUrl = `${env.supabaseUrl.replace(/\/$/, '')}/functions/v1/get-order-preview`;
      const res = await fetch(`${baseUrl}?token=${encodeURIComponent(String(token))}`, {
        headers: {
          apikey: env.supabaseAnonKey,
          authorization: `Bearer ${authToken}`,
        },
      });
      const data = await res.json() as OrderPreview & { error?: string };
      if (data.error) {
        setError(isHe ? 'הלינק אינו תקף' : 'This link is not valid');
      } else {
        setPreview(data);
      }
    };
    fetchPreview()
      .catch(() => setError(isHe ? 'לא הצלחנו לטעון את ההזמנה' : 'Could not load the order'))
      .finally(() => setLoading(false));
  }, [token, isHe]);

  const handleJoin = async () => {
    if (!token) return;
    if (!session) {
      await stashPendingInvite(String(token));
      router.replace('/login');
      return;
    }
    try {
      const res = await claim.mutateAsync(String(token));
      router.replace(`/order/${res.orderId}`);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : isHe ? 'הלינק אינו תקף' : 'This invite link is no longer valid.', 'error');
      router.replace('/(tabs)/orders');
    }
  };

  const closesAtMs = preview?.order.closes_at ? new Date(preview.order.closes_at).getTime() : null;
  const remainingMs = closesAtMs ? Math.max(0, closesAtMs - now) : null;
  const timerLabel = remainingMs == null
    ? (isHe ? 'ללא טיימר' : 'No timer')
    : remainingMs === 0
      ? (isHe ? 'הטיימר הסתיים' : 'Timer ended')
      : `${formatCompactDuration(remainingMs)}`;

  if (loading) {
    return (
      <ScreenBase style={{ alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.loadingText}>{isHe ? 'טוען פרטי הזמנה...' : 'Loading order details...'}</Text>
      </ScreenBase>
    );
  }

  if (error || !preview) {
    return (
      <ScreenBase style={{ alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 }}>
        <BackBtn />
        <Text style={styles.errorTitle}>{error ?? (isHe ? 'הזמנה לא נמצאה' : 'Order not found')}</Text>
        <Pressable onPress={() => router.replace('/(tabs)/orders')} style={styles.errorBtn} accessibilityRole="button">
          <Text style={styles.errorBtnText}>{isHe ? 'חזרה להזמנות' : 'Back to orders'}</Text>
        </Pressable>
      </ScreenBase>
    );
  }

  const { order, founder, participants_count, participant_details, is_closed } = preview;
  const shipping = order.estimated_shipping_agorot ?? 3000;
  const perPerson = participants_count > 1 ? Math.round(shipping / participants_count) : shipping;
  const savings = Math.max(0, shipping - perPerson);

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* TopBar */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.closeBtn}
        >
          <CloseIcon />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" style={styles.shareBtn}>
          <ShareIcon />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Store header */}
        <View style={styles.storeHeader}>
          <View style={styles.storeLogo}>
            <Text style={styles.storeLogoText}>
              {(order.store_label ?? 'S').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.displayName} numberOfLines={2}>
            {order.product_title ?? (isHe ? 'הזמנה' : 'Order')}
          </Text>
          {founder ? (
            <Text style={styles.hostInfo}>
              {isHe ? `נפתח על ידי ${founder.name}` : `Opened by ${founder.name}`}
              {founder.city ? ` · ${founder.city}` : ''}
            </Text>
          ) : null}
        </View>

        {/* Timer hero card */}
        <View style={styles.timerHero}>
          <View style={styles.timerLeft}>
            <Text style={styles.timerKicker}>{is_closed ? (isHe ? 'סגורה' : 'CLOSED') : (isHe ? 'נסגר בעוד' : 'CLOSES IN')}</Text>
            <Text style={styles.timerValue}>{is_closed ? '—' : timerLabel}</Text>
          </View>
          <View style={styles.timerDivider} />
          <View style={styles.timerRight}>
            <Text style={styles.timerKicker}>{isHe ? 'חיסכון לאדם' : 'SAVED PER PERSON'}</Text>
            <Text style={styles.timerValue}>{formatAgorot(savings)}</Text>
          </View>
        </View>

        {/* Participants */}
        {participant_details.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              {isHe ? `כבר בהזמנה · ${participants_count}` : `ALREADY IN THIS ORDER · ${participants_count}`}
            </Text>
            <View style={styles.participantsList}>
              {participant_details.slice(0, 6).map((p, i) => (
                <View key={i} style={styles.participantItem}>
                  <View style={styles.participantAvatar}>
                    <Text style={styles.participantAvatarText}>{(p.name || '?').slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.participantName}>{p.name || (isHe ? 'משתתף' : 'Participant')}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* CTA */}
      <View style={styles.bottomBar}>
        {!is_closed ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleJoin()}
            disabled={claim.isPending}
            style={styles.joinBtn}
          >
            <Text style={styles.joinBtnText}>
              {claim.isPending
                ? (isHe ? 'מצטרף...' : 'Joining...')
                : (isHe ? 'הצטרף להזמנה' : 'Join this order')}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.closedBanner}>
            <Text style={styles.closedBannerText}>
              {isHe ? 'ההזמנה נסגרה ואינה מקבלת משתתפים חדשים.' : 'This order is closed and no longer accepting participants.'}
            </Text>
          </View>
        )}
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 18,
  },
  storeHeader: {
    alignItems: 'center',
    gap: 10,
    paddingBottom: 4,
  },
  storeLogo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.bgSoft,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeLogoText: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    color: colors.ink,
  },
  displayName: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    color: colors.ink,
    textAlign: 'center',
    lineHeight: 30,
  },
  hostInfo: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
    textAlign: 'center',
  },
  timerHero: {
    backgroundColor: colors.primary,
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    ...shadow.cta,
  },
  timerLeft: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  timerDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(251,245,234,0.2)',
    marginHorizontal: 16,
  },
  timerRight: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  timerKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: colors.primaryInk,
    opacity: 0.7,
    textTransform: 'uppercase',
  },
  timerValue: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.primaryInk,
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  participantsList: {
    flexDirection: 'column',
    gap: 8,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  participantAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  participantAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 18,
    color: colors.primary,
  },
  participantName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 36,
    backgroundColor: colors.bgPage,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  joinBtn: {
    height: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  joinBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
  closedBanner: {
    backgroundColor: colors.bgSoft,
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
  },
  closedBannerText: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
    textAlign: 'center',
    lineHeight: 21,
  },
  loadingText: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.ink3,
  },
  errorTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.ink,
    textAlign: 'center',
  },
  errorBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  errorBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primaryInk,
  },
});
