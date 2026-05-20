import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';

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

function BellIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
        stroke={colors.ink}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChevronRight() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18l6-6-6-6" stroke={colors.ink3} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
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

type SettingRowProps = {
  icon: string;
  label: string;
  rightLabel?: string;
  onPress: () => void;
  isLast?: boolean;
  destructive?: boolean;
};

function SettingRow({ icon, label, rightLabel, onPress, isLast, destructive }: SettingRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [s.settingRow, !isLast && s.settingRowBorder, pressed && { backgroundColor: colors.bgSoft }]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={s.settingRowIcon}>
        <Text style={s.settingRowIconText}>{icon}</Text>
      </View>
      <Text style={[s.settingRowLabel, destructive && s.settingRowLabelDestructive]}>{label}</Text>
      {rightLabel ? <Text style={s.settingRowRightLabel}>{rightLabel}</Text> : null}
      {!destructive ? <ChevronRight /> : null}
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

  const handleLine = [profile?.building, profile?.apt].filter(Boolean).join(', ');
  const profileSubline = [
    `@${user?.email?.split('@')[0] ?? 'user'}`,
    handleLine || null,
  ].filter(Boolean).join(' · ');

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

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.topBar}>
        <View style={{ width: 40 }} />
        <Text style={s.topBarTitle}>{isHebrew ? 'חשבון' : 'Account'}</Text>
        <Pressable
          style={s.topBarBtn}
          hitSlop={8}
          onPress={() => router.push('/profile/alerts')}
          accessibilityRole="button"
          accessibilityLabel={isHebrew ? 'התראות' : 'Notifications'}
        >
          <BellIcon />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Avatar section */}
        <View style={s.avatarSection}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
          <Text style={s.profileName}>{fullName}</Text>
          <Text style={s.profileSub}>{profileSubline}</Text>
        </View>

        {/* Stats row */}
        <View style={s.statsRow}>
          <View style={s.statCard}>
            <Text style={s.statValue}>{orderCount}</Text>
            <Text style={s.statLabel}>{isHebrew ? 'הזמנות' : 'ORDERS'}</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statValue}>₪{savedAmount}</Text>
            <Text style={s.statLabel}>{isHebrew ? 'חסכת' : 'SAVED'}</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statValue}>{activeOrders}</Text>
            <Text style={s.statLabel}>{isHebrew ? 'פעילות' : 'ACTIVE'}</Text>
          </View>
        </View>

        {/* Settings group 1 */}
        <View style={s.settingsCard}>
          <SettingRow
            icon="👤"
            label={isHebrew ? 'פרופיל' : 'Profile'}
            onPress={() => router.push('/(auth)/address')}
          />
          <SettingRow
            icon="💳"
            label={isHebrew ? 'אמצעי תשלום' : 'Payment methods'}
            onPress={() => router.push('/profile/payment')}
          />
          <SettingRow
            icon="🔔"
            label={isHebrew ? 'התראות' : 'Notifications'}
            onPress={() => router.push('/profile/alerts')}
          />
          <SettingRow
            icon="🔒"
            label={isHebrew ? 'אבטחה' : 'Security'}
            onPress={() => {}}
            isLast
          />
        </View>

        {/* Settings group 2 */}
        <View style={s.settingsCard}>
          <SettingRow
            icon="✨"
            label={isHebrew ? 'איך זה עובד' : 'How it works'}
            onPress={() => router.push('/how-it-works')}
          />
          <SettingRow
            icon="🌐"
            label={isHebrew ? 'שפה' : 'Language'}
            rightLabel={isHebrew ? 'עברית' : 'English'}
            onPress={() => {
              void setLanguage(language === 'he' ? 'en' : 'he');
              pushToast(language === 'he' ? 'Switched to English' : 'עברנו לעברית', 'success');
            }}
          />
          <SettingRow
            icon="🤝"
            label={isHebrew ? 'הזמן חברים' : 'Invite friends'}
            onPress={() => {}}
            isLast
          />
        </View>

        {/* Settings group 3 */}
        <View style={s.settingsCard}>
          <SettingRow
            icon="💬"
            label={isHebrew ? 'תמיכה' : 'Support'}
            onPress={() => router.push('/profile/bug-report')}
          />
          <SettingRow
            icon="📄"
            label={isHebrew ? 'פרטיות ותנאים' : 'Privacy & terms'}
            onPress={() => router.push('/profile/faq')}
          />
          <SettingRow
            icon="↩️"
            label={signOut.isPending
              ? (isHebrew ? 'מתנתקים...' : 'Signing out...')
              : (isHebrew ? 'התנתק' : 'Log out')}
            onPress={onSignOut}
            isLast
            destructive
          />
        </View>

        {profile?.is_admin ? (
          <View style={s.settingsCard}>
            <SettingRow
              icon="🛡️"
              label={isHebrew ? 'ניהול' : 'Admin'}
              onPress={() => router.push('/admin')}
              isLast
            />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgPage,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topBarTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  topBarBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 110,
    gap: 14,
  },
  avatarSection: {
    alignItems: 'center',
    paddingTop: 4,
    paddingHorizontal: 22,
    paddingBottom: 6,
    gap: 4,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.mauve,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    ...shadow.strong,
  },
  avatarText: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    color: colors.primaryInk,
  },
  profileName: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 8,
  },
  profileSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    textAlign: 'center',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 0,
  },
  statCard: {
    flex: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    alignItems: 'center',
    ...shadow.card,
  },
  statValue: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.primary,
  },
  statLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.ink3,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 2,
    textAlign: 'center',
  },
  settingsCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...shadow.card,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  settingRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  settingRowIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  settingRowIconText: {
    fontSize: 15,
  },
  settingRowLabel: {
    flex: 1,
    fontFamily: fontFamily.bodySemi,
    fontSize: 13,
    color: colors.ink,
  },
  settingRowLabelDestructive: {
    color: colors.error,
  },
  settingRowRightLabel: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    marginRight: 4,
  },
});
