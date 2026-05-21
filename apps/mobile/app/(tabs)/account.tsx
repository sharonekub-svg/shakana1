import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { colors, radii, spacing, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';
import { useUserOrders } from '@/api/orders';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationSettingsStore } from '@/stores/notificationSettingsStore';
import { usePaymentSettingsStore } from '@/stores/paymentSettingsStore';
import { useSignOut } from '@/api/auth';
import { resetAnalytics } from '@/lib/posthog';
import { useUiStore } from '@/stores/uiStore';

function ChevronIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M9 6l6 6-6 6" stroke={colors.mu2} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function BellIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
        stroke={colors.tx}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function formatMemberSince(createdAt: string | undefined): string {
  if (!createdAt) return '';
  const d = new Date(createdAt);
  const month = d.toLocaleString('en-US', { month: 'long' }).toLowerCase();
  const year = d.getFullYear();
  return `member since ${month} ${year}`;
}

type SettingsRowProps = {
  emoji: string;
  label: string;
  right?: string;
  isLast?: boolean;
  danger?: boolean;
  onPress: () => void;
};

function SettingsRow({ emoji, label, right, isLast, danger, onPress }: SettingsRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.settingsRow, !isLast && styles.settingsRowBorder, pressed && { backgroundColor: colors.s2 }]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.settingsRowIcon}>
        <Text style={styles.settingsRowEmoji}>{emoji}</Text>
      </View>
      <Text style={[styles.settingsRowLabel, danger && { color: colors.err }]}>{label}</Text>
      {right ? <Text style={styles.settingsRowRight}>{right}</Text> : null}
      <ChevronIcon />
    </Pressable>
  );
}

export default function AccountTab() {
  const router = useRouter();
  const { language, setLanguage } = useLocale();
  const signOut = useSignOut();
  const user = useAuthStore((s) => s.user);
  const resetAuth = useAuthStore((s) => s.reset);
  const profile = useAuthStore((s) => s.profile);
  const pushToast = useUiStore((s) => s.pushToast);
  const notificationsHydrated = useNotificationSettingsStore((s) => s.hydrated);
  const loadNotifications = useNotificationSettingsStore((s) => s.load);
  const paymentsHydrated = usePaymentSettingsStore((s) => s.hydrated);
  const loadPayments = usePaymentSettingsStore((s) => s.load);
  const paymentSettings = usePaymentSettingsStore((s) => s.settings);
  const enabledPaymentCount = Object.values(paymentSettings).filter(
    (m) => m.enabled && m.link.trim().length > 0,
  ).length;
  const { data: orders = [] } = useUserOrders(user?.id);

  const isHebrew = language === 'he';

  useEffect(() => {
    if (!notificationsHydrated) void loadNotifications();
    if (!paymentsHydrated) void loadPayments();
  }, [loadNotifications, loadPayments, notificationsHydrated, paymentsHydrated]);

  const firstName = profile?.first_name ?? '';
  const lastName = profile?.last_name ?? '';
  const fullName =
    [firstName, lastName].filter(Boolean).join(' ').trim() ||
    (isHebrew ? 'לקוח Shakana' : 'Shakana user');

  const initials =
    ((firstName.charAt(0) ?? '') + (lastName.charAt(0) ?? '')).toUpperCase() ||
    fullName.charAt(0).toUpperCase();

  const addressLine = [
    profile?.street,
    profile?.building,
    profile?.apt ? `· ${profile.apt}` : null,
  ]
    .filter(Boolean)
    .join(' ');

  const memberSince = formatMemberSince(user?.created_at);

  const orderCount = orders.length;
  const completedOrders = orders.filter((o) => ['completed', 'delivered'].includes(o.status));
  const activeOrders = orders.filter(
    (o) => !['completed', 'cancelled'].includes(o.status),
  ).length;
  const savedAgorot = completedOrders.reduce((sum, o) => {
    const shipping = o.estimated_shipping_agorot ?? 0;
    const split = Math.max(2, o.max_participants ?? 2);
    return sum + Math.floor((shipping * (split - 1)) / split);
  }, 0);
  const savedAmount = Math.floor(savedAgorot / 100);

  const onSignOut = async () => {
    try {
      await signOut.mutateAsync();
      resetAnalytics();
      resetAuth();
      pushToast(isHebrew ? 'התנתקת מהחשבון' : 'Signed out', 'success');
      router.replace('/(auth)/welcome');
    } catch (error) {
      pushToast(
        error instanceof Error
          ? error.message
          : isHebrew
          ? 'לא הצלחנו להתנתק'
          : 'Could not sign out',
        'error',
      );
    }
  };

  // suppress unused warning
  void enabledPaymentCount;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={{ width: 36 }} />
        <Text style={styles.topBarTitle}>{isHebrew ? 'חשבון' : 'Account'}</Text>
        <Pressable
          style={styles.iconBtn}
          hitSlop={8}
          onPress={() => router.push('/profile/alerts')}
          accessibilityRole="button"
          accessibilityLabel={isHebrew ? 'התראות' : 'Notifications'}
        >
          <BellIcon />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar + name */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.profileName}>{fullName}</Text>
          {addressLine ? (
            <Text style={styles.profileSub}>{addressLine}</Text>
          ) : memberSince ? (
            <Text style={styles.profileSub}>{memberSince}</Text>
          ) : null}
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.statCardLeft]}>
            <Text style={styles.statValue}>₪{savedAmount}</Text>
            <Text style={styles.statLabel}>{isHebrew ? 'חסכת' : 'SAVED'}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{orderCount}</Text>
            <Text style={styles.statLabel}>{isHebrew ? 'הזמנות' : 'ORDERS'}</Text>
          </View>
          <View style={[styles.statCard, styles.statCardRight]}>
            <Text style={styles.statValue}>{activeOrders}</Text>
            <Text style={styles.statLabel}>{isHebrew ? 'שכנים' : 'NEIGHBORS'}</Text>
          </View>
        </View>

        {/* Account settings group */}
        <View style={styles.settingsCard}>
          <SettingsRow
            emoji="👤"
            label={isHebrew ? 'פרופיל' : 'Profile'}
            onPress={() => router.push('/(auth)/address')}
          />
          <SettingsRow
            emoji="💳"
            label={isHebrew ? 'אמצעי תשלום' : 'Payment methods'}
            onPress={() => router.push('/profile/payment')}
          />
          <SettingsRow
            emoji="🔔"
            label={isHebrew ? 'התראות' : 'Notifications'}
            onPress={() => router.push('/profile/alerts')}
          />
          <SettingsRow
            emoji="🔒"
            label={isHebrew ? 'אבטחה' : 'Security'}
            onPress={() => {}}
            isLast
          />
        </View>

        {/* Preferences group */}
        <View style={styles.settingsCard}>
          <SettingsRow
            emoji="✨"
            label={isHebrew ? 'איך זה עובד' : 'How it works'}
            onPress={() => router.push('/how-it-works')}
          />
          <SettingsRow
            emoji="🌐"
            label={isHebrew ? 'שפה' : 'Language'}
            right={isHebrew ? 'עברית' : 'English'}
            onPress={() => {
              void setLanguage(language === 'he' ? 'en' : 'he');
              pushToast(
                language === 'he' ? 'Switched to English' : 'עברנו לעברית',
                'success',
              );
            }}
          />
          <SettingsRow
            emoji="🤝"
            label={isHebrew ? 'הזמן חברים' : 'Invite friends'}
            onPress={() => {}}
            isLast
          />
        </View>

        {/* Support group */}
        <View style={styles.settingsCard}>
          {profile?.is_admin ? (
            <SettingsRow
              emoji="⚙️"
              label={isHebrew ? 'ניהול' : 'Admin'}
              onPress={() => router.push('/admin')}
            />
          ) : null}
          <SettingsRow
            emoji="💬"
            label={isHebrew ? 'תמיכה' : 'Support'}
            onPress={() => router.push('/profile/faq')}
          />
          <SettingsRow
            emoji="📄"
            label={isHebrew ? 'פרטיות ותנאים' : 'Privacy & terms'}
            onPress={() => {}}
          />
          <SettingsRow
            emoji="↩️"
            label={isHebrew ? 'התנתק' : 'Log out'}
            danger
            onPress={onSignOut}
            isLast
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  topBarTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.tx,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.br,
    backgroundColor: colors.s1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 110,
    gap: 14,
  },
  profileSection: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: spacing.sm,
    gap: 6,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.mauve,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    ...shadow.card,
  },
  avatarText: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    color: colors.s1,
  },
  profileName: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.tx,
    textAlign: 'center',
  },
  profileSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.mu2,
    textAlign: 'center',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.s1,
    borderWidth: 1,
    borderColor: colors.br,
    borderRadius: radii.lg,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
    ...shadow.card,
  },
  statCardLeft: {},
  statCardRight: {},
  statValue: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.acc,
  },
  statLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.mu2,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  settingsCard: {
    backgroundColor: colors.s1,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.br,
    overflow: 'hidden',
    ...shadow.card,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingsRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.br,
  },
  settingsRowIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsRowEmoji: {
    fontSize: 14,
  },
  settingsRowLabel: {
    flex: 1,
    fontFamily: fontFamily.bodySemi,
    fontSize: 13,
    color: colors.tx,
  },
  settingsRowRight: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.mu2,
  },
});
