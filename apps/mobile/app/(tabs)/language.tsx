import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const LANGUAGES = [
  { code: 'en', nativeName: 'English', englishName: 'English', flag: '🇺🇸' },
  { code: 'he', nativeName: 'עברית', englishName: 'Hebrew', flag: '🇮🇱' },
] as const;

function BackIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export default function LanguageTab() {
  const router = useRouter();
  const { language, setLanguage } = useLocale();
  const isHe = language === 'he';

  const handleSave = () => {
    router.back();
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.topBar}>
        <Pressable style={s.backBtn} onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
          <BackIcon />
        </Pressable>
        <Text style={s.topBarTitle}>{isHe ? 'שפה' : 'Language'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <View style={s.listCard}>
          {LANGUAGES.map((lang, index) => {
            const isSelected = language === lang.code;
            const isLast = index === LANGUAGES.length - 1;
            return (
              <Pressable
                key={lang.code}
                style={({ pressed }) => [s.langRow, !isLast && s.langRowBorder, pressed && { backgroundColor: colors.bgSoft }]}
                onPress={() => void setLanguage(lang.code)}
                accessibilityRole="button"
              >
                <View style={s.flagCircle}>
                  <Text style={s.flagText}>{lang.flag}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.langNativeName}>{lang.nativeName}</Text>
                  <Text style={s.langEnglishName}>{lang.englishName}</Text>
                </View>
                <View style={[s.radio, isSelected && s.radioSelected]}>
                  {isSelected ? <View style={s.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={({ pressed }) => [s.saveBtn, pressed && { opacity: 0.88 }]}
          onPress={handleSave}
          accessibilityRole="button"
        >
          <Text style={s.saveBtnText}>{isHe ? 'שמור' : 'Save'}</Text>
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
    paddingHorizontal: 18,
    paddingBottom: 96,
    gap: 16,
  },
  listCard: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...shadow.card,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  langRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  flagCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgPage,
    overflow: 'hidden',
    flexShrink: 0,
  },
  flagText: {
    fontSize: 18,
  },
  langNativeName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  langEnglishName: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
    marginTop: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.line2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  saveBtn: {
    height: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  saveBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
});
