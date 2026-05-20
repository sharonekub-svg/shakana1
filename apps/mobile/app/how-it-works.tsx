import { useEffect, useMemo, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BackBtn } from '@/components/primitives/BackBtn';
import { PrimaryBtn, SecondaryBtn } from '@/components/primitives/Button';
import { useAuthStore } from '@/stores/authStore';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const REFERRAL_STORAGE_KEY = 'shakana.referralSource';
const ONBOARDING_KEY = 'shakana.onboardingComplete';

const STEPS = {
  en: [
    ['1', 'Add your building address', 'This lets Shakana show only orders happening in your building.'],
    ['2', 'Add your name', 'Friends and stores know who joined the shared order.'],
    ['3', 'Open or join a cart', 'Choose Amazon, Zara, H&M, or join a link from a neighbour.'],
    ['4', 'Pay, then join the group cart', 'Items enter the shared order only after payment is secured.'],
  ],
  he: [
    ['1', 'הוסיפו כתובת בניין', 'כך שכנא מציגה רק הזמנות שקורות בבניין שלכם.'],
    ['2', 'הוסיפו שם', 'חברים והחנות יודעים מי הצטרף להזמנה המשותפת.'],
    ['3', 'פתחו או הצטרפו לעגלה', 'בחרו Amazon, Zara, H&M, או הצטרפו לקישור משכן.'],
    ['4', 'משלמים ואז מצטרפים', 'פריטים נכנסים להזמנה המשותפת רק אחרי תשלום מאובטח.'],
  ],
} as const;

const WHY = {
  en: [
    ['Split delivery', 'One building order means fewer separate delivery fees.'],
    ['Locked store', 'Everyone adds products only from the selected store.'],
    ['Timer based', 'The founder sets the timer, then the store sees the final order.'],
  ],
  he: [
    ['משלוח משותף', 'הזמנה אחת לבניין מפחיתה דמי משלוח נפרדים.'],
    ['חנות נעולה', 'כולם מוסיפים מוצרים רק מהחנות שנבחרה.'],
    ['מבוסס טיימר', 'המייסד קובע טיימר, ואז החנות רואה את ההזמנה הסופית.'],
  ],
} as const;

function StepDot({ value, active }: { value: string; active?: boolean }) {
  return (
    <View style={[styles.stepDot, active && styles.stepDotActive]}>
      <Text style={[styles.stepDotText, active && styles.stepDotTextActive]}>{value}</Text>
    </View>
  );
}


export default function HowItWorksScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ onboarding?: string }>();
  const { language } = useLocale();
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);
  const [referralSource, setReferralSource] = useState('');
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const isHe = language === 'he';
  const localeKey = isHe ? 'he' : 'en';
  const isOnboarding = params.onboarding === '1';
  const referralOptions = useMemo(
    () => isHe
      ? ['Instagram', 'TikTok', 'מחבר', 'מהבניין', 'אחר']
      : ['Instagram', 'TikTok', 'From a friend', 'From my building', 'Other'],
    [isHe],
  );

  useEffect(() => {
    AsyncStorage.getItem(REFERRAL_STORAGE_KEY)
      .then((value) => {
        if (value) setReferralSource(value);
      })
      .catch(() => {});
  }, []);

  async function continueFlow() {
    await AsyncStorage.setItem(ONBOARDING_KEY, '1').catch(() => {});
    if (!session?.user) {
      router.replace('/(auth)/welcome');
      return;
    }
    const hasAddress = !!profile?.city?.trim() && !!profile?.street?.trim() && !!profile?.building?.trim();
    const hasName = !!profile?.first_name?.trim() && !!profile?.last_name?.trim();
    if (!hasName) {
      router.replace('/(auth)/name');
      return;
    }
    if (!hasAddress) {
      router.replace('/(auth)/address');
      return;
    }
    router.replace('/user');
  }

  function handleScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 60) {
      setScrolledToBottom(true);
    }
  }

  const continueEnabled = !isOnboarding || scrolledToBottom;

  function selectReferral(value: string) {
    setReferralSource(value);
    AsyncStorage.setItem(REFERRAL_STORAGE_KEY, value).catch(() => {});
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={200}
    >
      <View style={styles.topRow}>
        {!isOnboarding ? <BackBtn fallback="/(auth)/welcome" /> : <View style={{ width: 40 }} />}
        <Pressable
          onPress={() => void continueFlow()}
          hitSlop={10}
          accessibilityRole="button"
          disabled={!continueEnabled}
        >
          <Text style={[styles.continueText, !continueEnabled && { opacity: 0.35 }]}>
            {isHe ? 'המשך' : 'Continue'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <Text style={styles.kicker}>SHAKANA</Text>
        <Text style={styles.heroTitle}>
          {isHe ? 'קונים יחד וחוסכים בכל פעם' : 'Shop together, and save money every time.'}
        </Text>
        <Text style={styles.heroSub}>
          {isHe
            ? 'פתחו הזמנה מחנות אחת, שתפו עם שכנים, וכל אחד מוסיף ומשלם על הפריטים שלו.'
            : 'Open an order from one store, share it with neighbours, and everyone adds and pays for their own items.'}
        </Text>
      </View>

      <View style={styles.statsCard}>
        <Text style={styles.sectionLabel}>{isHe ? 'למה זה חשוב' : 'WHY IT MATTERS'}</Text>
        <Text style={styles.statsTitle}>
          {isHe ? 'ישראלים מזמינים אונליין הרבה, ודמי משלוח מצטברים מהר.' : 'Israelis shop online often, and delivery fees add up fast.'}
        </Text>
        <View style={styles.statsGrid}>
          <View style={styles.statTile}>
            <Text style={styles.statValue}>85%</Text>
            <Text style={styles.statLabel}>{isHe ? 'מהישראלים קנו אונליין השנה' : 'of Israelis bought online this year'}</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statValue}>20</Text>
            <Text style={styles.statLabel}>{isHe ? 'רכישות אונליין בממוצע לצרכן' : 'online purchases per average shopper'}</Text>
          </View>
          <View style={styles.statTileWide}>
            <Text style={styles.statValue}>₪400-₪700</Text>
            <Text style={styles.statLabel}>
              {isHe
                ? 'הערכת דמי משלוח שנתית אם משלמים ₪20-₪35 על כ-20 הזמנות'
                : 'estimated yearly delivery fees at ₪20-₪35 across about 20 orders'}
            </Text>
          </View>
        </View>
      </View>

      {isOnboarding ? (
        <View style={styles.referralCard}>
          <Text style={styles.sectionLabel}>{isHe ? 'לפני שמתחילים' : 'BEFORE WE START'}</Text>
          <Text style={styles.referralTitle}>{isHe ? 'איפה שמעת עלינו?' : 'Where did you hear about us?'}</Text>
          <View style={styles.referralGrid}>
            {referralOptions.map((option) => {
              const active = referralSource === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  onPress={() => selectReferral(option)}
                  style={[styles.referralPill, active && styles.referralPillActive]}
                >
                  <Text style={[styles.referralText, active && styles.referralTextActive]}>{option}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{isHe ? 'השלבים שלך' : 'YOUR SETUP'}</Text>
        <View style={styles.stepsCard}>
          {STEPS[localeKey].map((step, index) => (
            <View key={step[0]} style={styles.stepRow}>
              <View style={styles.stepLeft}>
                <StepDot value={step[0]} active={index === 0} />
                {index < STEPS[localeKey].length - 1 ? <View style={styles.stepLine} /> : null}
              </View>
              <View style={styles.stepBody}>
                <Text style={styles.stepTitle}>{step[1]}</Text>
                <Text style={styles.stepBodyText}>{step[2]}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>{isHe ? 'למה שכנה' : 'WHY SHAKANA'}</Text>
        <View style={styles.whyGrid}>
          {WHY[localeKey].map((item) => (
            <View key={item[0]} style={styles.whyCard}>
              <Text style={styles.whyTitle}>{item[0]}</Text>
              <Text style={styles.whyBody}>{item[1]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        {isOnboarding && !scrolledToBottom ? (
          <Text style={styles.scrollHint}>
            {isHe ? '↓ גלול עד הסוף כדי להמשיך' : '↓ Scroll to the bottom to continue'}
          </Text>
        ) : null}
        <PrimaryBtn
          label={isHe ? 'התחל עכשיו' : 'Get started'}
          onPress={() => void continueFlow()}
          disabled={!continueEnabled}
        />
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bgPage },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 18 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  continueText: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: colors.ink },
  hero: { gap: 10, paddingTop: 8 },
  kicker: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 2.4, color: colors.primary, textTransform: 'uppercase' },
  heroTitle: { fontFamily: fontFamily.display, fontSize: 38, color: colors.ink, lineHeight: 42 },
  heroSub: { fontFamily: fontFamily.body, fontSize: 15, color: colors.ink3, lineHeight: 23 },
  section: { gap: 12 },
  sectionLabel: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 2, color: colors.ink3, textTransform: 'uppercase' },
  statsCard: { gap: 14, backgroundColor: colors.bgPaper, borderRadius: 28, borderWidth: 1, borderColor: colors.line, padding: 18, ...shadow.card },
  statsTitle: { fontFamily: fontFamily.bodyBold, fontSize: 18, color: colors.ink, lineHeight: 24 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statTile: { flex: 1, minWidth: 130, borderRadius: 20, backgroundColor: colors.bgSoft, padding: 14, gap: 5 },
  statTileWide: { width: '100%', borderRadius: 20, backgroundColor: colors.ink, padding: 16, gap: 5 },
  statValue: { fontFamily: fontFamily.display, fontSize: 28, color: colors.ink, lineHeight: 32 },
  statLabel: { fontFamily: fontFamily.body, fontSize: 12, color: colors.ink3, lineHeight: 17 },
  referralCard: { gap: 12, backgroundColor: colors.bgPaper, borderRadius: 28, borderWidth: 1, borderColor: colors.line, padding: 18, ...shadow.card },
  referralTitle: { fontFamily: fontFamily.display, fontSize: 24, color: colors.ink },
  referralGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  referralPill: { borderRadius: radii.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bgSoft, paddingHorizontal: 14, paddingVertical: 10 },
  referralPillActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  referralText: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.ink },
  referralTextActive: { color: colors.primaryInk },
  stepsCard: { backgroundColor: colors.bgPaper, borderRadius: 28, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 14, ...shadow.card },
  stepRow: { flexDirection: 'row', gap: 12 },
  stepLeft: { alignItems: 'center', width: 34 },
  stepDot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.bgSoft, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  stepDotText: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.ink3 },
  stepDotTextActive: { color: colors.primaryInk },
  stepLine: { flex: 1, width: 1, backgroundColor: colors.line, marginTop: 5 },
  stepBody: { flex: 1, gap: 4, paddingBottom: 10 },
  stepTitle: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: colors.ink },
  stepBodyText: { fontFamily: fontFamily.body, fontSize: 13, color: colors.ink3, lineHeight: 20 },
  videoCard: { gap: 14, backgroundColor: colors.bgPaper, borderRadius: 28, borderWidth: 1, borderColor: colors.line, padding: 14, ...shadow.card },
  videoHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  videoTitle: { marginTop: 4, fontFamily: fontFamily.bodyBold, fontSize: 17, color: colors.ink, lineHeight: 23 },
  videoTime: { borderRadius: radii.pill, backgroundColor: colors.bgSoft, paddingHorizontal: 10, paddingVertical: 7, fontFamily: fontFamily.bodyBold, fontSize: 11, color: colors.ink3 },
  videoShell: { width: '100%', aspectRatio: 16 / 9, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.bgSoft, borderWidth: 1, borderColor: colors.line },
  webVideo: { width: '100%', height: '100%', display: 'block', objectFit: 'cover', backgroundColor: '#FFFFFF' } as never,
  nativeVideoFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  nativeVideoTitle: { fontFamily: fontFamily.display, fontSize: 24, color: colors.ink, textAlign: 'center' },
  nativeVideoBody: { marginTop: 8, fontFamily: fontFamily.body, fontSize: 14, color: colors.ink3, textAlign: 'center', lineHeight: 20 },
  whyGrid: { gap: 10 },
  whyCard: { backgroundColor: colors.bgPaper, borderRadius: 22, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 6 },
  whyTitle: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: colors.ink },
  whyBody: { fontFamily: fontFamily.body, fontSize: 13, color: colors.ink3, lineHeight: 20 },
  actions: { gap: 10 },
  scrollHint: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.ink3, textAlign: 'center' },
  videoNudge: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: colors.ink3, textAlign: 'center', lineHeight: 18 },
});
