import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { PrimaryBtn } from '@/components/primitives/Button';
import { BackBtn } from '@/components/primitives/BackBtn';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useSendOtp } from '@/api/auth';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';

const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

function ProgressDots({ step }: { step: number }) {
  return (
    <View style={pd.row}>
      {Array.from({ length: 5 }).map((_, i) => (
        <View
          key={i}
          style={[pd.segment, i === step ? pd.active : pd.inactive]}
        />
      ))}
    </View>
  );
}

const pd = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    marginTop: 18,
    alignItems: 'center',
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  active: {
    backgroundColor: colors.primary,
  },
  inactive: {
    backgroundColor: colors.line2,
  },
});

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
      <View style={styles.topRow}>
        <BackBtn onPress={() => router.back()} />
        <ProgressDots step={0} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.title}>{t('auth.phone.title')}</Text>
        <Text style={styles.subtitle}>{t('auth.phone.subtitle')}</Text>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>
          {t('auth.phone.placeholder') ? 'EMAIL ADDRESS' : 'EMAIL ADDRESS'}
        </Text>
        <View style={styles.inputRow}>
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
              { borderColor: focused ? colors.primary : colors.line },
            ]}
            onSubmitEditing={submit}
          />
        </View>
        <Text style={styles.hint}>{t('auth.phone.footer')}</Text>
      </View>

      <View style={styles.spacer} />

      <PrimaryBtn
        label={t('common.sendCode')}
        onPress={submit}
        disabled={!valid}
        loading={sendOtp.isPending}
      />
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 20,
    paddingBottom: 28,
    gap: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 0,
  },
  hero: {
    marginTop: 22,
    gap: 8,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    color: colors.ink,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink2,
    lineHeight: 20,
    maxWidth: 320,
  },
  fieldGroup: {
    marginTop: 32,
    gap: 6,
  },
  fieldLabel: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.ink2,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    backgroundColor: colors.bgPaper,
    paddingHorizontal: 18,
    fontSize: 16,
    color: colors.ink,
    fontFamily: fontFamily.body,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  hint: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.ink3,
    marginTop: 2,
    marginLeft: 4,
  },
  spacer: { flex: 1 },
});
