import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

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

function PersonIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="4" stroke={colors.primary} strokeWidth={2} />
      <Path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function ClockIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={colors.primary} strokeWidth={2} />
      <Path d="M12 7v5l3 3" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function LocationIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke={colors.ink3} strokeWidth={2} />
      <Circle cx="12" cy="9" r="2.5" stroke={colors.ink3} strokeWidth={2} />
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
      : `${isHe ? 'נסגר בעוד' : 'Closes in'} ${formatCompactDuration(remainingMs)}`;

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
      <View style={styles.header}>
        <BackBtn />
        <Text style={styles.headerKicker}>SHAKANA</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <View style={styles.titleBlock}>
          <Text style={styles.kicker}>{isHe ? 'הזמנה קבוצתית' : 'GROUP ORDER'}</Text>
          <Text style={styles.title} numberOfLines={3}>
            {order.product_title ?? (isHe ? 'הזמנה' : 'Order')}
          </Text>
          <View style={styles.metaRow}>
            {order.store_label ? (
              <View style={styles.pill}>
                <Text style={styles.pillText}>{order.store_label.toUpperCase()}</Text>
              </View>
            ) : null}
            <View style={[styles.pill, is_closed && styles.pillClosed]}>
              <Text style={[styles.pillText, is_closed && styles.pillTextClosed]}>
                {is_closed ? (isHe ? 'סגורה' : 'CLOSED') : timerLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Savings hero */}
        <View style={styles.savingsCard}>
          <Text style={styles.savingsKicker}>{isHe ? 'חיסכון משוער בהצטרפות' : 'Estimated savings by joining'}</Text>
          <Text style={styles.savingsAmount}>{formatAgorot(savings)}</Text>
          <Text style={styles.savingsSub}>
            {isHe
              ? `${participants_count} משתתפים חולקים ${formatAgorot(shipping)} משלוח`
              : `${participants_count} participants share ${formatAgorot(shipping)} shipping`}
          </Text>
        </View>

        {/* Founder */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isHe ? 'מייסד ההזמנה' : 'ORDER FOUNDER'}</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <PersonIcon />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoName}>
                  {founder?.name || (isHe ? 'משתמש' : 'User')}
                </Text>
                {founder?.city ? (
                  <View style={styles.cityRow}>
                    <LocationIcon />
                    <Text style={styles.infoCity}>{founder.city}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.founderBadge}>
                <Text style={styles.founderBadgeText}>{isHe ? 'מייסד' : 'FOUNDER'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Timer */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isHe ? 'מועד סיום ההזמנה' : 'ORDER DEADLINE'}</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <ClockIcon />
              <Text style={styles.infoName}>{timerLabel}</Text>
            </View>
          </View>
        </View>

        {/* Participants */}
        {participant_details.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {isHe ? `משתתפים (${participants_count})` : `PARTICIPANTS (${participants_count})`}
            </Text>
            <View style={styles.participantsList}>
              {participant_details.map((p, i) => (
                <View key={i} style={styles.participantCard}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{(p.name || '?').slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.participantName}>{p.name || (isHe ? 'משתתף' : 'Participant')}</Text>
                    {p.city ? (
                      <View style={styles.cityRow}>
                        <LocationIcon />
                        <Text style={styles.infoCity}>{p.city}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* CTA */}
        {!is_closed ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleJoin()}
            disabled={claim.isPending}
            style={({ pressed }) => [styles.joinBtn, pressed && { opacity: 0.9 }]}
          >
            <Text style={styles.joinBtnText}>
              {claim.isPending
                ? (isHe ? 'מצטרף...' : 'Joining...')
                : (isHe ? 'הצטרף להזמנה' : 'Join the order')}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.closedBanner}>
            <Text style={styles.closedBannerText}>
              {isHe ? 'ההזמנה נסגרה ואינה מקבלת משתתפים חדשים.' : 'This order is closed and no longer accepting participants.'}
            </Text>
          </View>
        )}
      </ScrollView>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerKicker: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 48,
    gap: 20,
  },
  titleBlock: { gap: 10, paddingTop: 4 },
  kicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    color: colors.ink,
    lineHeight: 34,
  },
  metaRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pill: {
    backgroundColor: colors.bgTint,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillClosed: { backgroundColor: colors.bgSoft },
  pillText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: colors.primary,
  },
  pillTextClosed: { color: colors.ink3 },
  savingsCard: {
    backgroundColor: colors.primary,
    borderRadius: 22,
    padding: 22,
    gap: 6,
    ...shadow.cta,
  },
  savingsKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(251,245,234,0.65)',
    textTransform: 'uppercase',
  },
  savingsAmount: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    color: colors.primaryInk,
  },
  savingsSub: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: 'rgba(251,245,234,0.72)',
  },
  section: { gap: 10 },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 19,
    color: colors.ink,
  },
  infoCard: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    ...shadow.card,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.ink,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  infoCity: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
  },
  founderBadge: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  founderBadgeText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.primaryInk,
  },
  participantsList: { gap: 8 },
  participantCard: {
    backgroundColor: colors.bgPaper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadow.card,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.mauve,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.bgPaper,
  },
  participantName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink,
  },
  joinBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 18,
    alignItems: 'center',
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
