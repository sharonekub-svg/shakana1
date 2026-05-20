import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type Href, useRouter } from 'expo-router';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { useLocale } from '@/i18n/locale';
import { useAuthStore } from '@/stores/authStore';
import { getDemoOrderStats, useDemoCommerceStore } from '@/stores/demoCommerceStore';
import { formatMoney } from '@/utils/money';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

const PROFILE_STORAGE_KEY = 'shakana.simpleProfile';

type Draft = {
  name: string;
  email: string;
  phone: string;
  address: string;
  photoUrl: string;
};

const emptyDraft: Draft = {
  name: '',
  email: '',
  phone: '',
  address: '',
  photoUrl: '',
};

export default function ProfileScreen() {
  const router = useRouter();
  const { language } = useLocale();
  const isHebrew = language === 'he';
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const orders = useDemoCommerceStore((s) => s.orders);
  const resetDemo = useDemoCommerceStore((s) => s.resetDemo);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');

  const copy = isHebrew
    ? {
        title: 'פרופיל',
        subtitle: 'הפרטים שלך, ההזמנות והחיסכון במקום אחד.',
        edit: 'עריכה',
        save: 'שמירה',
        saved: 'הפרופיל נשמר',
        home: 'בית',
        newOrder: 'הזמנה חדשה',
        merchant: 'תצוגת חנות',
        reset: 'איפוס דמו',
        name: 'שם מלא',
        email: 'אימייל',
        phone: 'טלפון',
        address: 'כתובת מלאה',
        photo: 'קישור לתמונת פרופיל',
        noPhone: 'לא נוסף טלפון',
        noAddress: 'לא נוספה כתובת',
        orders: 'הזמנות',
        savedYear: 'נחסך השנה',
        neighbors: 'שכנים',
      }
    : {
        title: 'Profile',
        subtitle: 'Your details, orders, and savings in one place.',
        edit: 'Edit',
        save: 'Save',
        saved: 'Profile saved',
        home: 'Home',
        newOrder: 'New order',
        merchant: 'Merchant view',
        reset: 'Reset demo',
        name: 'Full name',
        email: 'Email',
        phone: 'Phone',
        address: 'Full address',
        photo: 'Profile photo URL',
        noPhone: 'No phone number yet',
        noAddress: 'No address yet',
        orders: 'Orders',
        savedYear: 'Saved this year',
        neighbors: 'Neighbors',
      };

  const authName = useMemo(() => {
    const metadata = session?.user.user_metadata as Record<string, unknown> | undefined;
    const fullName =
      (typeof metadata?.full_name === 'string' && metadata.full_name.trim()) ||
      (typeof metadata?.name === 'string' && metadata.name.trim()) ||
      [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
    return fullName || '';
  }, [profile?.first_name, profile?.last_name, session?.user.user_metadata]);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(PROFILE_STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        const saved = raw ? (JSON.parse(raw) as Partial<Draft>) : {};
        setDraft({
          name: saved.name || authName || 'Sharone Kubovsky',
          email: saved.email || session?.user.email || '',
          phone: saved.phone || profile?.phone || '',
          address:
            saved.address ||
            [profile?.street, profile?.building, profile?.city].filter(Boolean).join(', '),
          photoUrl: saved.photoUrl || '',
        });
      })
      .catch(() => {
        if (!mounted) return;
        setDraft({
          ...emptyDraft,
          name: authName || 'Sharone Kubovsky',
          email: session?.user.email || '',
        });
      });
    return () => {
      mounted = false;
    };
  }, [
    authName,
    profile?.building,
    profile?.city,
    profile?.phone,
    profile?.street,
    session?.user.email,
  ]);

  const stats = getDemoOrderStats(orders);
  const displayName = draft.name.trim() || authName || 'Shakana member';
  const initial = displayName.charAt(0).toUpperCase() || 'S';
  const phone = draft.phone.trim() || copy.noPhone;
  const address = draft.address.trim() || copy.noAddress;

  const save = async () => {
    await AsyncStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(draft));
    setEditing(false);
    setNotice(copy.saved);
    globalThis.setTimeout(() => setNotice(''), 1800);
  };

  return (
    <ScreenBase padded={false}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/user' as Href)} style={styles.backButton}>
            <Text style={styles.backText}>{copy.home}</Text>
          </Pressable>
          <Text style={styles.brand}>SHAKANA</Text>
        </View>

        <View style={styles.hero}>
          <View style={styles.photoWrap}>
            {draft.photoUrl.trim() ? (
              <Image source={{ uri: draft.photoUrl.trim() }} style={styles.photo} />
            ) : (
              <View style={styles.photoFallback}>
                <Text style={styles.photoInitial}>{initial}</Text>
              </View>
            )}
          </View>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.subtitle}>{copy.subtitle}</Text>
        </View>

        {notice ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <View style={styles.stats}>
          <Stat label={copy.orders} value={String(orders.length)} />
          <Stat label={copy.savedYear} value={formatMoney(Math.round(stats.totalSavings), language)} />
          <Stat label={copy.neighbors} value={String(Math.max(1, stats.totalParticipants))} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>{isHebrew ? 'פרטים אישיים' : 'Personal info'}</Text>
            <Pressable accessibilityRole="button" onPress={() => setEditing((value) => !value)} style={styles.smallButton}>
              <Text style={styles.smallButtonText}>{editing ? copy.home : copy.edit}</Text>
            </Pressable>
          </View>

          {editing ? (
            <View style={styles.form}>
              <Field label={copy.name} value={draft.name} onChangeText={(name) => setDraft((d) => ({ ...d, name }))} />
              <Field label={copy.email} value={draft.email} onChangeText={(email) => setDraft((d) => ({ ...d, email }))} />
              <Field label={copy.phone} value={draft.phone} onChangeText={(phone) => setDraft((d) => ({ ...d, phone }))} />
              <Field label={copy.address} value={draft.address} onChangeText={(address) => setDraft((d) => ({ ...d, address }))} />
              <Field label={copy.photo} value={draft.photoUrl} onChangeText={(photoUrl) => setDraft((d) => ({ ...d, photoUrl }))} />
              <Pressable accessibilityRole="button" onPress={save} style={styles.primaryButton}>
                <Text style={styles.primaryText}>{copy.save}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.infoList}>
              <Info label={copy.name} value={displayName} />
              <Info label={copy.email} value={draft.email || session?.user.email || 'demo@shakana.app'} />
              <Info label={copy.phone} value={phone} />
              <Info label={copy.address} value={address} />
            </View>
          )}
        </View>

        <View style={styles.actionGrid}>
          <Action label={copy.newOrder} onPress={() => router.push('/new-order' as Href)} primary />
          <Action label={copy.merchant} onPress={() => router.push('/store' as Href)} />
          <Action
            label={copy.reset}
            onPress={() => {
              resetDemo();
              setNotice(isHebrew ? 'הדמו אופס' : 'Demo reset');
            }}
          />
        </View>
      </ScrollView>
    </ScreenBase>
  );
}

function Field({ label, value, onChangeText }: { label: string; value: string; onChangeText: (value: string) => void }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={label} placeholderTextColor={colors.mauve} style={styles.input} />
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Action({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.action, primary && styles.actionPrimary, pressed && styles.pressed]}>
      <Text style={[styles.actionText, primary && styles.actionTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 110,
    gap: 16,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: colors.ink3, fontFamily: fontFamily.bodyBold, fontSize: 11, letterSpacing: 1.8 },
  backButton: { minHeight: 38, borderRadius: radii.pill, backgroundColor: colors.ink, paddingHorizontal: 16, justifyContent: 'center' },
  backText: { color: colors.primaryInk, fontFamily: fontFamily.bodyBold, fontSize: 13 },
  hero: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  photoWrap: { width: 128, height: 128, alignItems: 'center', justifyContent: 'center' },
  photo: { width: 116, height: 116, borderRadius: 58, borderWidth: 5, borderColor: colors.primaryInk, backgroundColor: colors.bgSoft },
  photoFallback: { width: 116, height: 116, borderRadius: 58, borderWidth: 5, borderColor: colors.primaryInk, backgroundColor: colors.bgSoft, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  photoInitial: { color: colors.ink, fontFamily: fontFamily.display, fontSize: 40 },
  title: { color: colors.ink, fontFamily: fontFamily.bodyBold, fontSize: 18 },
  name: { color: colors.ink, fontFamily: fontFamily.bodyBold, fontSize: 24, textAlign: 'center' },
  subtitle: { color: colors.ink3, fontFamily: fontFamily.body, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  notice: { borderRadius: 18, backgroundColor: colors.bgSoft, padding: 12, borderWidth: 1, borderColor: colors.line },
  noticeText: { color: colors.ink, fontFamily: fontFamily.bodyBold, textAlign: 'center' },
  stats: { flexDirection: 'row', borderRadius: 24, backgroundColor: colors.ink, padding: 10, gap: 6 },
  stat: { flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 4 },
  statValue: { color: colors.primaryInk, fontFamily: fontFamily.display, fontSize: 23 },
  statLabel: { color: 'rgba(255,255,255,0.68)', fontFamily: fontFamily.bodyBold, fontSize: 9, textTransform: 'uppercase', textAlign: 'center' },
  card: { gap: 14, padding: 16, borderRadius: 24, backgroundColor: colors.primaryInk, borderWidth: 1, borderColor: colors.line, ...shadow.card },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cardTitle: { color: colors.ink, fontFamily: fontFamily.bodyBold, fontSize: 18 },
  smallButton: { minHeight: 34, borderRadius: radii.pill, backgroundColor: colors.bgSoft, paddingHorizontal: 12, justifyContent: 'center' },
  smallButtonText: { color: colors.ink, fontFamily: fontFamily.bodyBold, fontSize: 12 },
  infoList: { gap: 12 },
  infoRow: { gap: 3, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
  infoLabel: { color: colors.ink3, fontFamily: fontFamily.body, fontSize: 12 },
  infoValue: { color: colors.ink, fontFamily: fontFamily.bodyBold, fontSize: 15, lineHeight: 20 },
  form: { gap: 10 },
  field: { gap: 6 },
  fieldLabel: { color: colors.ink3, fontFamily: fontFamily.bodyBold, fontSize: 11 },
  input: { minHeight: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bgPaper, color: colors.ink, paddingHorizontal: 12, fontFamily: fontFamily.body, fontSize: 14 },
  primaryButton: { minHeight: 50, borderRadius: radii.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.primaryInk, fontFamily: fontFamily.bodyBold, fontSize: 14 },
  actionGrid: { gap: 10 },
  action: { minHeight: 54, borderRadius: 18, backgroundColor: colors.bgSoft, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  actionPrimary: { backgroundColor: colors.ink, borderColor: colors.ink },
  actionText: { color: colors.ink, fontFamily: fontFamily.bodyBold, fontSize: 15 },
  actionTextPrimary: { color: colors.primaryInk },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
});
