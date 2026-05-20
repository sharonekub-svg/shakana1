import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { PrimaryBtn, TextBtn } from '@/components/primitives/Button';
import { BackBtn } from '@/components/primitives/BackBtn';
import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useSendOtp, useVerifyOtp } from '@/api/auth';
import { useUiStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { useLocale } from '@/i18n/locale';

const LEN = 6;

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

export default function Otp() {
  const { phone: phoneE164, display } = useLocalSearchParams<{ phone: string; display: string }>();
  const router = useRouter();
  const { t } = useLocale();
  const verify = useVerifyOtp();
  const resend = useSendOtp();
  const pushToast = useUiStore((s) => s.pushToast);
  const setSession = useAuthStore((s) => s.setSession);
  const setHydrated = useAuthStore((s) => s.setHydrated);

  const [digits, setDigits] = useState<string[]>(() => Array.from({ length: LEN }, () => ''));
  const refs = useMemo(() => Array.from({ length: LEN }, () => ({ current: null as TextInput | null })), []);
  const [resent, setResent] = useState(false);
  const [verified, setVerified] = useState(false);

  const full = digits.every((d) => d.length === 1);
  const code = digits.join('');

  const update = (i: number, v: string) => {
    const ch = v.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[i] = ch;
    setDigits(next);
    if (ch && i < LEN - 1) refs[i + 1]?.current?.focus();
  };

  const onKey = (i: number, e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[i] && i > 0) refs[i - 1]?.current?.focus();
  };

  const submit = async () => {
    if (!full || verify.isPending || verified) return;
    try {
      const session = await verify.mutateAsync({ phone: String(phoneE164), token: code });
      setSession(session);
      setHydrated(true);
      await new Promise<void>((r) => setTimeout(r, 0));
      const onboardingDone = await AsyncStorage.getItem('shakana.onboardingComplete');
      if (!onboardingDone) {
        router.replace('/how-it-works?onboarding=1' as never);
      } else {
        setVerified(true);
      }
    } catch (e) {
      pushToast(e instanceof Error ? e.message : t('auth.otp.verifyError'), 'error');
      setDigits(Array.from({ length: LEN }, () => ''));
      refs[0]?.current?.focus();
    }
  };

  const handleResend = async () => {
    try {
      await resend.mutateAsync(String(display ?? phoneE164 ?? ''));
      setResent(true);
      setTimeout(() => setResent(false), 3000);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : t('auth.otp.resendError'), 'error');
    }
  };

  if (verified) {
    return (
      <ScreenBase style={[styles.screen, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenBase>
    );
  }

  return (
    <ScreenBase style={styles.screen}>
      <View style={styles.topRow}>
        <BackBtn onPress={() => router.back()} />
        <ProgressDots step={1} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.title}>{t('auth.otp.title')}</Text>
        <Text style={styles.subtitle}>
          <Text style={styles.phoneBold}>{String(display ?? phoneE164 ?? '')}</Text>
          {'  '}
          <Text style={styles.changeLink} onPress={() => router.back()}>{t('common.change') ?? 'change'}</Text>
        </Text>
      </View>

      <View style={styles.otpRow}>
        {digits.map((d, i) => (
          <TextInput
            key={i}
            ref={(r) => { refs[i]!.current = r; }}
            value={d}
            onChangeText={(v) => update(i, v)}
            onKeyPress={(e) => onKey(i, e)}
            keyboardType="number-pad"
            maxLength={1}
            autoFocus={i === 0}
            selectionColor={colors.primary}
            style={[
              styles.box,
              {
                borderColor: d ? colors.primary : colors.line,
                backgroundColor: d ? colors.bgPaper : colors.bgPaper,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.resendRow}>
        {resent ? (
          <Text style={styles.resentOk}>{t('auth.otp.codeSent')}</Text>
        ) : (
          <TextBtn label={`${t('auth.otp.needAnother')} ${t('common.resend')}`} onPress={handleResend} />
        )}
      </View>

      <View style={styles.spacer} />

      <PrimaryBtn label={t('common.verifyCode')} onPress={submit} disabled={!full} loading={verify.isPending} />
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
  },
  hero: {
    marginTop: 22,
    gap: 10,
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
  },
  phoneBold: {
    fontFamily: fontFamily.bodyBold,
    color: colors.ink,
  },
  changeLink: {
    fontFamily: fontFamily.bodySemi,
    color: colors.primary,
  },
  otpRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 28,
    writingDirection: 'ltr',
  },
  box: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 56,
    borderWidth: 1.5,
    borderRadius: 14,
    textAlign: 'center',
    fontSize: 24,
    color: colors.ink,
    fontFamily: fontFamily.display,
  },
  resendRow: {
    alignItems: 'center',
    marginTop: 16,
  },
  resentOk: {
    fontSize: 13,
    color: colors.leaf,
    fontFamily: fontFamily.bodyBold,
  },
  spacer: { flex: 1 },
});
