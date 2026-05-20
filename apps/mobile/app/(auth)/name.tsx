import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { PrimaryBtn } from '@/components/primitives/Button';
import { BackBtn } from '@/components/primitives/BackBtn';
import { Field } from '@/components/primitives/Field';
import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { useProfileDraftStore } from '@/stores/profileDraftStore';
import { useLocale } from '@/i18n/locale';
import { useUpsertProfile } from '@/api/profile';
import { consumePendingInvite } from '@/lib/deeplinks';
import { useUiStore } from '@/stores/uiStore';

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

export default function Name() {
  const router = useRouter();
  const setProfile = useAuthStore((s) => s.setProfile);
  const user = useAuthStore((s) => s.user);
  const draft = useProfileDraftStore((s) => s.draft);
  const clearDraft = useProfileDraftStore((s) => s.clearDraft);
  const upsert = useUpsertProfile();
  const pushToast = useUiStore((s) => s.pushToast);
  const { t } = useLocale();
  const userDraft = draft?.id === user?.id ? draft : null;
  const hydratedNameRef = useRef(false);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const valid = first.trim().length >= 2 && last.trim().length >= 2;

  useEffect(() => {
    if (hydratedNameRef.current || !user) return;
    hydratedNameRef.current = true;

    const metadataName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name.trim()
        : '';
    const emailName = user.email?.split('@')[0]?.replace(/[._-]+/g, ' ').trim() ?? '';
    const fallbackName = metadataName || emailName;
    const [fallbackFirst = '', ...fallbackLastParts] = fallbackName.split(/\s+/).filter(Boolean);

    setFirst(userDraft?.first_name ?? fallbackFirst);
    setLast(userDraft?.last_name ?? fallbackLastParts.join(' '));
  }, [user, userDraft]);

  const next = async () => {
    if (!valid || !user) return;
    const updated = {
      id: user.id,
      first_name: first.trim(),
      last_name: last.trim(),
      phone: user.phone ?? '',
      city: userDraft?.city ?? '',
      street: userDraft?.street ?? '',
      building: userDraft?.building ?? '',
      apt: userDraft?.apt ?? '',
      floor: userDraft?.floor ?? null,
    };
    try {
      await upsert.mutateAsync(updated);
      setProfile(updated);
      await clearDraft();
      const pending = await consumePendingInvite();
      if (pending) {
        router.replace((/^\d{4}$/.test(pending) ? `/user?join=${pending}` : `/join/${pending}`) as never);
      } else {
        router.replace('/(auth)/success');
      }
    } catch (error) {
      pushToast(error instanceof Error ? error.message : t('auth.address.saveError'), 'error');
    }
  };

  const initial = first.trim().charAt(0).toUpperCase() || '?';

  return (
    <ScreenBase style={styles.screen}>
      <View style={styles.topRow}>
        <BackBtn onPress={() => router.back()} />
        <ProgressDots step={2} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.title}>{t('auth.name.title')}</Text>
        <Text style={styles.subtitle}>{t('auth.name.subtitle')}</Text>
      </View>

      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{initial}</Text>
        </View>
        <View style={styles.editBadge}>
          <Text style={styles.editBadgePlus}>+</Text>
        </View>
      </View>

      <View style={styles.form}>
        <Field
          label={t('auth.name.first')}
          value={first}
          onChange={setFirst}
          placeholder="Mika"
          autoFocus
          ltr
        />
        <Field label={t('auth.name.last')} value={last} onChange={setLast} placeholder="Cohen" ltr />
      </View>

      <View style={styles.spacer} />

      <PrimaryBtn label={t('common.continue')} onPress={next} disabled={!valid} loading={upsert.isPending} />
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
  },
  avatarWrap: {
    alignSelf: 'center',
    marginTop: 24,
    marginBottom: 4,
    position: 'relative',
    width: 96,
    height: 96,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    color: colors.primary,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bgPaper,
    borderWidth: 2,
    borderColor: colors.bgPage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadgePlus: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 18,
    color: colors.ink2,
    lineHeight: 22,
  },
  form: {
    marginTop: 20,
    gap: 14,
  },
  spacer: { flex: 1 },
});
