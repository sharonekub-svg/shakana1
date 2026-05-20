import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const STEPS_EN = [
  {
    number: '1',
    title: 'Pick any store',
    description: 'Paste a link from any store and Shakana auto-reads the product details.',
  },
  {
    number: '2',
    title: 'Invite your neighbors',
    description: 'Share the group order link with people in your building so they can add their items.',
  },
  {
    number: '3',
    title: 'Everyone pays their share',
    description: 'Each person pays for their own items. Payments are held securely until delivery.',
  },
  {
    number: '4',
    title: 'One delivery, big savings',
    description: 'The store ships once to your building and the shipping cost is split between everyone.',
  },
];

const STEPS_HE = [
  {
    number: '1',
    title: 'בחרו חנות',
    description: 'הדביקו קישור מכל חנות ושכנה קוראת אוטומטית את פרטי המוצר.',
  },
  {
    number: '2',
    title: 'הזמינו שכנים',
    description: 'שתפו את קישור ההזמנה הקבוצתית עם אנשים בבניין כדי שיוסיפו פריטים.',
  },
  {
    number: '3',
    title: 'כולם משלמים את חלקם',
    description: 'כל אחד משלם על הפריטים שלו. התשלומים מאובטחים עד המסירה.',
  },
  {
    number: '4',
    title: 'משלוח אחד, חיסכון גדול',
    description: 'החנות שולחת פעם אחת לבניין וחלקות המשלוח מחולקת בין כולם.',
  },
];

function BackIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function ShieldIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z"
        stroke={colors.primary}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9 12l2 2 4-4"
        stroke={colors.primary}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function HowItWorksTab() {
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const steps = isHe ? STEPS_HE : STEPS_EN;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.topBar}>
        <Pressable style={s.backBtn} onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
          <BackIcon />
        </Pressable>
        <Text style={s.topBarTitle}>{isHe ? 'איך זה עובד' : 'How it works'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <Text style={s.heading}>
          {isHe ? 'קניות עם שכנים,\nפשוט יותר.' : 'Shopping with neighbors,\nsimplified.'}
        </Text>
        <Text style={s.subtitle}>
          {isHe
            ? 'פתחו הזמנה מחנות אחת, שתפו עם שכנים, וכל אחד מוסיף ומשלם על הפריטים שלו. ביחד חוסכים בדמי משלוח.'
            : 'Open an order from one store, invite your neighbors to add their items, and split the shipping. Everyone saves.'}
        </Text>

        <View style={s.steps}>
          {steps.map((step) => (
            <View key={step.number} style={s.stepRow}>
              <View style={s.stepNumber}>
                <Text style={s.stepNumberText}>{step.number}</Text>
              </View>
              <View style={s.stepContent}>
                <Text style={s.stepTitle}>{step.title}</Text>
                <Text style={s.stepDescription}>{step.description}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={s.escrowCard}>
          <ShieldIcon />
          <View style={{ flex: 1 }}>
            <Text style={s.escrowTitle}>{isHe ? 'כסף בנאמנות.' : 'Held in escrow.'}</Text>
            <Text style={s.escrowBody}>
              {isHe
                ? 'התשלומים מוחזקים בנאמנות ומשוחררים לחנות רק לאחר שכולם אישרו קבלת המשלוח.'
                : 'Payments are held in escrow and released to the store only after everyone confirms delivery.'}
            </Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [s.ctaBtn, pressed && { opacity: 0.88 }]}
          onPress={() => router.push('/store')}
          accessibilityRole="button"
        >
          <Text style={s.ctaBtnText}>{isHe ? 'עיין בחנויות' : 'Browse stores'}</Text>
        </Pressable>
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
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  scroll: {
    paddingHorizontal: 22,
    paddingBottom: 96,
    gap: 16,
  },
  heading: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    color: colors.ink,
    lineHeight: 32,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink2,
    lineHeight: 20,
    marginTop: -4,
  },
  steps: {
    gap: 14,
    marginTop: 6,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepNumberText: {
    fontFamily: fontFamily.display,
    fontSize: 17,
    color: colors.primaryInk,
  },
  stepContent: {
    flex: 1,
    paddingTop: 4,
    gap: 4,
  },
  stepTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  stepDescription: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink2,
    lineHeight: 18,
    marginTop: 4,
  },
  escrowCard: {
    backgroundColor: colors.bgTint,
    borderRadius: radii.lg,
    padding: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    marginTop: 6,
  },
  escrowTitle: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  escrowBody: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 18,
    marginTop: 4,
  },
  ctaBtn: {
    height: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    ...shadow.cta,
  },
  ctaBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
});
