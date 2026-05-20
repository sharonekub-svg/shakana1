import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { PrimaryBtn } from '@/components/primitives/Button';
import { BackBtn } from '@/components/primitives/BackBtn';
import { AutoField } from '@/components/primitives/AutoField';
import { NumField } from '@/components/primitives/NumField';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { useUpsertProfile } from '@/api/profile';
import { useUiStore } from '@/stores/uiStore';
import { useProfileDraftStore } from '@/stores/profileDraftStore';
import { consumePendingInvite } from '@/lib/deeplinks';
import { useLocale } from '@/i18n/locale';
import { searchCities, searchStreets } from '@/lib/locationAutocomplete';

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

function BuildingIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <Path d="M9 22V12h6v10" />
    </Svg>
  );
}

export default function Address() {
  const router = useRouter();
  const { t, language } = useLocale();
  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const setProfile = useAuthStore((s) => s.setProfile);
  const upsert = useUpsertProfile();
  const pushToast = useUiStore((s) => s.pushToast);
  const draft = useProfileDraftStore((s) => s.draft);
  const setDraft = useProfileDraftStore((s) => s.setDraft);
  const clearDraft = useProfileDraftStore((s) => s.clearDraft);

  const [city, setCity] = useState('');
  const [cityLocked, setCityLocked] = useState(false);
  const [street, setStreet] = useState('');
  const [citySuggs, setCitySuggs] = useState<string[]>([]);
  const [streetSuggs, setStreetSuggs] = useState<string[]>([]);
  const [cityLoad, setCityLoad] = useState(false);
  const [streetLoad, setStreetLoad] = useState(false);
  const [building, setBuilding] = useState('');
  const [apt, setApt] = useState('');
  const [floor, setFloor] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipPersistRef = useRef(false);
  const lastPersistedDraftKeyRef = useRef<string | null>(null);
  const hydratedAddressRef = useRef(false);

  const getProfileBase = useCallback(() => {
    if (!user) return null;
    const userDraft = draft?.id === user.id ? draft : null;
    const userProfile = profile?.id === user.id ? profile : null;
    const emailName = user.email?.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
    const metadataName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name.trim()
        : '';
    const fallbackName = metadataName || emailName || 'Shakana user';
    const [fallbackFirst = 'Shakana', ...fallbackLastParts] = fallbackName.split(/\s+/).filter(Boolean);
    return (
      userDraft ??
      userProfile ?? {
        id: user.id,
        first_name: fallbackFirst,
        last_name: fallbackLastParts.join(' ') || 'User',
        phone: user.phone ?? '',
        city: '',
        street: '',
        building: '',
        apt: '',
        floor: null,
      }
    );
  }, [draft, profile, user]);

  useEffect(() => {
    if (hydratedAddressRef.current) return;
    if (!user) return;
    const savedAddress =
      draft?.id === user.id
        ? draft
        : profile?.id === user.id
          ? profile
          : null;
    if (!savedAddress) return;

    hydratedAddressRef.current = true;
    setCity(savedAddress.city ?? '');
    setCityLocked(!!savedAddress.city);
    setStreet(savedAddress.street ?? '');
    setBuilding(savedAddress.building ?? '');
    setApt(savedAddress.apt ?? '');
    setFloor(savedAddress.floor ?? '');
  }, [draft, profile, user]);

  useEffect(() => {
    if (skipPersistRef.current) return;
    const baseProfile = getProfileBase();

    if (!baseProfile) return;

    const nextDraft = {
      ...baseProfile,
      city: city.trim(),
      street: street.trim(),
      building: building.trim(),
      apt: apt.trim(),
      floor: floor.trim() || null,
    };
    const nextDraftKey = JSON.stringify({
      id: nextDraft.id,
      first_name: nextDraft.first_name,
      last_name: nextDraft.last_name,
      phone: nextDraft.phone,
      city: nextDraft.city,
      street: nextDraft.street,
      building: nextDraft.building,
      apt: nextDraft.apt,
      floor: nextDraft.floor,
    });
    const currentDraftKey = draft
      ? JSON.stringify({
          id: draft.id,
          first_name: draft.first_name,
          last_name: draft.last_name,
          phone: draft.phone,
          city: draft.city,
          street: draft.street,
          building: draft.building,
          apt: draft.apt,
          floor: draft.floor,
        })
      : null;

    if (nextDraftKey === currentDraftKey || nextDraftKey === lastPersistedDraftKeyRef.current) return;

    lastPersistedDraftKeyRef.current = nextDraftKey;
    void setDraft(nextDraft);
  }, [apt, building, city, draft, floor, getProfileBase, setDraft, street]);

  const selectCity = (c: string) => {
    const nextCity = c.trim();
    setCity(nextCity);
    setCityLocked(nextCity.length > 0);
    setStreet('');
    setStreetSuggs([]);
  };

  const commitBestCity = () => {
    const best = citySuggs[0];
    if (best) selectCity(best);
  };

  const runCitySearch = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 1) {
      setCitySuggs([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      setCityLoad(true);
      try {
        const res = await searchCities(q, language, ac.signal);
        setCitySuggs(res);
      } catch {
        setCitySuggs([]);
      } finally {
        setCityLoad(false);
      }
    }, 250);
  }, [language]);

  const runStreetSearch = useCallback(
    (q: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (q.trim().length < 1) {
        setStreetSuggs([]);
        return;
      }
      debounceRef.current = setTimeout(async () => {
        abortRef.current?.abort();
        const ac = new AbortController();
        abortRef.current = ac;
        setStreetLoad(true);
        try {
          const res = await searchStreets(q, cityLocked ? city : '', language, ac.signal);
          setStreetSuggs(res);
        } catch {
          setStreetSuggs([]);
        } finally {
          setStreetLoad(false);
        }
      }, 350);
    },
    [city, cityLocked, language],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (cityLocked) return;
    runCitySearch(city);
  }, [city, cityLocked, runCitySearch]);

  const onStreetChange = (v: string) => {
    setStreet(v);
    runStreetSearch(v);
  };

  const addressComplete = city.trim().length > 0 && street.trim().length > 0 && building.trim().length > 0;

  const clearAddress = () => {
    setCity('');
    setCityLocked(false);
    setStreet('');
    setBuilding('');
    setApt('');
    setFloor('');
    setCitySuggs([]);
    setStreetSuggs([]);
  };

  const submit = async (
    addressOverride?: {
      city: string;
      street: string;
      building: string;
      apt: string;
      floor: string | null;
    },
  ) => {
    if (!user) {
      router.replace('/(auth)/welcome');
      return;
    }

    const baseProfile = getProfileBase();
    if (!baseProfile) return;
    const nextCity = addressOverride?.city ?? city.trim();
    const nextStreet = addressOverride?.street ?? street.trim();
    const nextBuilding = addressOverride?.building ?? building.trim();
    if (!nextCity || !nextStreet || !nextBuilding) {
      pushToast(
        language === 'he'
          ? 'צריך למלא עיר, רחוב ומספר בניין כדי לראות הזמנות בבניין שלך.'
          : 'Please add city, street, and building number so we can show orders in your building.',
        'error',
      );
      return;
    }

    const updated = {
      ...baseProfile,
      city: nextCity,
      street: nextStreet,
      building: nextBuilding,
      apt: addressOverride?.apt ?? apt.trim(),
      floor: addressOverride ? addressOverride.floor : floor.trim() || null,
    };
    try {
      await upsert.mutateAsync(updated);
      skipPersistRef.current = true;
      setProfile(updated);
      await clearDraft();
      const pending = await consumePendingInvite();
      if (pending) {
        router.replace((/^\d{4}$/.test(pending) ? `/user?join=${pending}` : `/join/${pending}`) as never);
      } else {
        router.replace('/(auth)/success');
      }
    } catch (e) {
      pushToast(e instanceof Error ? e.message : t('auth.address.saveError'), 'error');
    }
  };

  const previewStreet = street.trim() || 'Vital 14';
  const previewCity = city.trim() || 'Florentin';

  return (
    <ScreenBase style={styles.screen}>
      <View style={styles.topRow}>
        <BackBtn onPress={() => router.back()} />
        <ProgressDots step={3} />
      </View>

      <View style={styles.hero}>
        <Text style={styles.title}>
          {language === 'he' ? 'איפה אתם גרים?' : "Where do you live?"}
        </Text>
        <Text style={styles.subtitle}>
          {language === 'he'
            ? 'הכתובת מחברת אותך להזמנות שקורות עכשיו בבניין שלך.'
            : 'Your address connects you to group orders happening right now in your building.'}
        </Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        style={styles.scrollArea}
      >
        {!cityLocked ? (
          <AutoField
            label={language === 'he' ? 'עיר' : 'City'}
            value={city}
            onChange={(v) => {
              setCity(v);
              setCityLocked(false);
            }}
            onSelect={selectCity}
            onSubmitEditing={commitBestCity}
            placeholder={t('auth.address.citySearch')}
            suggestions={citySuggs}
            loading={cityLoad}
            autoFocus
            direction={language === 'en' ? 'ltr' : 'rtl'}
          />
        ) : (
          <View style={styles.cityChipGroup}>
            <Text style={styles.fieldLabel}>{language === 'he' ? 'עיר' : 'City'}</Text>
            <View style={styles.cityChip}>
              <Text style={styles.cityChipText}>{city}</Text>
              <Pressable
                onPress={() => {
                  setCityLocked(false);
                  setStreet('');
                  setStreetSuggs([]);
                }}
                hitSlop={8}
              >
                <Text style={styles.cityChange}>{t('common.change')}</Text>
              </Pressable>
            </View>
          </View>
        )}

        <AutoField
          label={language === 'he' ? 'רחוב' : 'Street'}
          value={street}
          onChange={onStreetChange}
          onSelect={(v) => {
            setStreet(v);
            setStreetSuggs([]);
          }}
          onSubmitEditing={() => {
            const best = streetSuggs[0];
            if (best) setStreet(best);
          }}
          placeholder={
            cityLocked
              ? t('auth.address.streetSearch', { city })
              : language === 'he'
                ? 'אפשר להקליד רחוב בלי לבחור עיר'
                : 'You can type a street without choosing a city'
          }
          suggestions={streetSuggs}
          loading={streetLoad}
          direction={language === 'en' ? 'ltr' : 'rtl'}
        />

        <View style={styles.numRow}>
          <NumField
            label={language === 'he' ? 'קומה' : t('auth.address.floor')}
            value={floor}
            onChange={setFloor}
            placeholder="2"
          />
          <NumField
            label={language === 'he' ? 'דירה' : t('auth.address.apartment')}
            value={apt}
            onChange={setApt}
            placeholder="4"
          />
        </View>

        <View style={styles.previewCard}>
          <View style={styles.previewIcon}>
            <BuildingIcon />
          </View>
          <View style={styles.previewText}>
            <Text style={styles.previewLabel}>{language === 'he' ? 'תצטרפו ל' : "You'll join"}</Text>
            <Text style={styles.previewBuilding}>{`${previewStreet} · ${previewCity}`}</Text>
            <Text style={styles.previewNeighbors}>{language === 'he' ? '12 שכנים כבר משתמשים בשכנה' : '12 neighbors already use Shakana'}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryBtn
          label={language === 'he' ? 'שמור והמשך' : t('common.save')}
          onPress={submit}
          disabled={!addressComplete}
          loading={upsert.isPending}
        />
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: 20,
    paddingBottom: 0,
    gap: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingHorizontal: 0,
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
  scrollArea: {
    flex: 1,
    marginTop: 24,
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 16,
  },
  cityChipGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
    color: colors.ink3,
    fontFamily: fontFamily.bodyBold,
  },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgPaper,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 54,
    ...shadow.card,
  },
  cityChipText: {
    flex: 1,
    fontSize: 16,
    color: colors.ink,
    fontFamily: fontFamily.bodyBold,
  },
  cityChange: {
    fontSize: 13,
    color: colors.primary,
    paddingHorizontal: 6,
    fontFamily: fontFamily.bodyBold,
  },
  numRow: {
    flexDirection: 'row',
    gap: 10,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    flex: 1,
    gap: 2,
  },
  previewLabel: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  previewBuilding: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  previewNeighbors: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  footer: {
    paddingTop: 16,
    paddingBottom: 28,
    gap: 10,
  },
});
