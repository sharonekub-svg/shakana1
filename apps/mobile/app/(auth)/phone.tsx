import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { PrimaryBtn } from '@/components/primitives/Button';
import { BackBtn } from '@/components/primitives/BackBtn';
import { StepDots } from '@/components/primitives/StepDots';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useSendOtp } from '@/api/auth';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function Phone() {
  const router = useRouter();
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState(false);
  const sendOtp = useSendOtp();
  const pushToast = useUiStore((s) => s.pushToast);
  const valid = isValidEmail(email);

  const submit = async () => {
    if (!valid || sendOtp.isPending) return;
    try {
      await sendOtp.mutateAsync(email.trim().toLowerCase());
      router.push({ pathname: '/(auth)/otp', params: { phone: email.trim().toLowerCase(), display: email.trim() } });
    } catch (e) {
      pushToast(e instanceof Error ? e.message : t('auth.phone.sendError'), 'error');
    }
  };

  return (
    <ScreenBase style={styles.screen}>
      <View style={styles.header}>
        <BackBtn onPress={() => router.back()} />
        <StepDots total={4} current={0} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.kicker}>SHAKANA</Text>
        <Text style={styles.title}>{t('auth.phone.title')}</Text>
        <Text style={styles.subtitle}>{t('auth.phone.subtitle')}</Text>
      </View>

      <View style={styles.inputCard}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={t('auth.phone.placeholder')}
          placeholderTextColor={colors.ink3}
          keyboardType="email-address"
          inputMode="email"
          autoCorrect={false}
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          style={[
            styles.input,
            { borderColor: focused ? 'rgba(110,52,55,0.20)' : colors.line },
          ]}
          onSubmitEditing={submit}
        />
      </View>

      <View style={styles.spacer} />

      <View style={styles.footer}>
        <Text style={styles.footerText}>{t('auth.phone.footer')}</Text>
        <PrimaryBtn
          label={t('common.sendCode')}
          onPress={submit}
          disabled={!valid}
          loading={sendOtp.isPending}
        />
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 20,
    paddingBottom: 36,
    gap: 24,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  hero: {
    gap: 10,
  },
  kicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 2.4,
    color: colors.primary,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    color: colors.ink,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.ink3,
    lineHeight: 24,
    maxWidth: 320,
  },
  inputCard: {
    padding: 12,
    borderRadius: 22,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bgPage,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 15,
    fontSize: 16,
    color: colors.ink,
    fontFamily: fontFamily.body,
    textAlign: 'left',
    writingDirection: 'ltr',
    minHeight: 54,
  },
  spacer: { flex: 1 },
  footer: {
    gap: 12,
  },
  footerText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    textAlign: 'center',
    lineHeight: 18,
  },
});
