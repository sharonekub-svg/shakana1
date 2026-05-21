import { useEffect, useMemo, useRef, useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Dimensions, ImageBackground, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { BrandPill, demoStyles } from '@/components/demo/DemoPrimitives';
import { demoStores, type DemoBrandId } from '@/demo/catalog';
import {
  buildSharedDemoInviteLink,
  type DemoParticipant,
  initDemoCommerceSync,
  useDemoCommerceStore,
} from '@/stores/demoCommerceStore';
import { useAuthStore } from '@/stores/authStore';
import { searchCities, searchStreets } from '@/lib/locationAutocomplete';
import { useLocale } from '@/i18n/locale';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BRAND_ORDER: DemoBrandId[] = ['amazon', 'zara', 'hm'];
const TIMER_VALUES = Array.from({ length: 60 }, (_, i) => i + 1);
const TIMER_CHIP_W = 60;
const TIMER_SLOT = TIMER_CHIP_W + 8;
type TimerUnit = 'minutes' | 'hours' | 'days';

function timerToMinutes(value: number, unit: TimerUnit): number {
  if (unit === 'days') return value * 1440;
  if (unit === 'hours') return value * 60;
  return value;
}

function timerLabel(value: number, unit: TimerUnit, isHe: boolean): string {
  if (unit === 'minutes') return isHe ? `${value} דקות` : `${value} min`;
  if (unit === 'hours') return isHe ? `${value} שע׳` : `${value}h`;
  return isHe ? `${value} ימים` : `${value}d`;
}

const FALLBACK_ADDRESSES = [
  'Herzl 12, Petah Tikva',
  'Jabotinsky 42, Petah Tikva',
  'Dizengoff 88, Tel Aviv',
  'Rothschild 12, Tel Aviv',
  'Ben Yehuda 14, Tel Aviv',
  'Weizmann 17, Givatayim',
  'Ben Gurion 9, Herzliya',
  'King George 30, Jerusalem',
  'HaNassi 45, Haifa',
];

type StepKey = 'yourname' | 'store' | 'address' | 'orderName' | 'launched';
const STEP_KEYS: StepKey[] = ['yourname', 'store', 'address', 'orderName', 'launched'];
const QUESTION_STEPS: StepKey[] = ['yourname', 'store', 'address', 'orderName'];

function hasAddressNumber(value: string) {
  return /\d+[֐-׿A-Za-z]?/.test(value);
}

function isCompleteDeliveryAddress(value: string) {
  const trimmed = value.trim();
  return trimmed.length >= 6 && hasAddressNumber(trimmed) && trimmed.includes(',');
}

function splitAddressQuery(value: string) {
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { street: parts.slice(0, -1).join(', '), city: parts[parts.length - 1] ?? '', hasCityPart: true };
  }
  return { street: value.trim(), city: value.trim(), hasCityPart: false };
}

function unique(values: string[]) {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function fallbackAddressSuggestions(value: string) {
  const query = value.trim().toLowerCase();
  if (query.length < 2) return [];
  return FALLBACK_ADDRESSES.filter((a) => a.toLowerCase().includes(query)).slice(0, 5);
}

function buildInviteMessage(orderName: string, storeName: string, tLabel: string, link: string, inviteCode: string, isHe: boolean) {
  if (isHe) {
    return `"${orderName}" — הזמנה קבוצתית מ-${storeName} ב-Shakana. יש לך ${tLabel} להצטרף וביחד חוסכים במשלוח! ${link} קוד: ${inviteCode}`;
  }
  return `"${orderName}" — group order from ${storeName} on Shakana. You have ${tLabel} to join and split shipping! ${link} Code: ${inviteCode}`;
}

export default function NewOrderScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ brand?: string }>();
  const { language } = useLocale();
  const isHe = language === 'he';
  const timerRef = useRef<ScrollView>(null);

  const session = useAuthStore((state) => state.session);
  const demoMode = useDemoCommerceStore((state) => state.demoMode);
  const setDemoRole = useDemoCommerceStore((state) => state.setDemoRole);
  const createNewOrder = useDemoCommerceStore((state) => state.createNewOrder);
  const updateDeliveryAddress = useDemoCommerceStore((state) => state.updateDeliveryAddress);
  const selectBrand = useDemoCommerceStore((state) => state.selectBrand);
  const setActiveParticipant = useDemoCommerceStore((state) => state.setActiveParticipant);
  const orders = useDemoCommerceStore((state) => state.orders);

  const initialBrand = params.brand === 'hm' || params.brand === 'zara' || params.brand === 'amazon' ? params.brand : null;
  const metadata = session?.user.user_metadata as Record<string, unknown> | undefined;
  const authName =
    (typeof metadata?.full_name === 'string' && metadata.full_name.trim()) ||
    (typeof metadata?.name === 'string' && metadata.name.trim()) ||
    '';

  const [stepIndex, setStepIndex] = useState(0);
  const [leaderName, setLeaderName] = useState(authName);
  const [brand, setBrand] = useState<DemoBrandId | null>(initialBrand);
  const [address, setAddress] = useState('');
  const [orderName, setOrderName] = useState('');
  const [timerValue, setTimerValue] = useState<number>(24);
  const [timerUnit, setTimerUnit] = useState<TimerUnit>('hours');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const currentStep = STEP_KEYS[stepIndex] ?? 'launched';
  const selectedStore = brand ? demoStores[brand] : null;
  const storeName = selectedStore?.name ?? demoStores.amazon.name;
  const displayName = orderName.trim() || storeName;
  const createdOrder = createdOrderId ? orders.find((o) => o.id === createdOrderId) ?? null : null;
  const inviteLink = createdOrder ? buildSharedDemoInviteLink(createdOrder) : '';
  const completeAddress = isCompleteDeliveryAddress(address);
  const leaderNameValid = leaderName.trim().length >= 2;
  const orderNameValid = orderName.trim().length >= 2;

  const stepLabels: Record<StepKey, string> = useMemo(
    () => isHe
      ? { yourname: 'שמך', store: 'חנות', address: 'כתובת', orderName: 'שם', launched: 'פעיל' }
      : { yourname: 'Your name', store: 'Store', address: 'Address', orderName: 'Name', launched: 'Live' },
    [isHe],
  );

  useEffect(() => { initDemoCommerceSync(); if (demoMode) setDemoRole('user'); }, [demoMode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (initialBrand) setBrand(initialBrand); }, [initialBrand]);

  useEffect(() => {
    const value = address.trim();
    const fallback = fallbackAddressSuggestions(value);
    if (value.length < 2) { setSuggestions([]); return; }
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => {
      const query = splitAddressQuery(value);
      Promise.all([
        searchCities(query.city, language, controller.signal),
        query.street.length >= 2 ? searchStreets(query.street, query.hasCityPart ? query.city : '', language, controller.signal) : Promise.resolve([]),
      ]).then(([cities, streets]) => {
        if (controller.signal.aborted) return;
        const cityPool = cities.slice(0, 4);
        const streetSuggestions = streets.flatMap((street) => {
          if (street.includes(',')) return [street];
          return cityPool.length > 0 ? cityPool.map((city) => `${street}, ${city}`) : [];
        });
        const citySuggestions = cityPool.map((city) =>
          query.hasCityPart && query.street ? `${query.street}, ${city}` : city,
        );
        setSuggestions(unique([...streetSuggestions, ...citySuggestions, ...fallback]).slice(0, 6));
      }).catch(() => { if (!controller.signal.aborted) setSuggestions(fallback); });
    }, 180);
    return () => { controller.abort(); globalThis.clearTimeout(timer); };
  }, [address, language]);

  const participant: DemoParticipant = useMemo(() => ({
    id: session?.user.id ?? 'user-a',
    name: leaderName.trim() || 'Anonymous',
    joinedAt: Date.now(),
  }), [leaderName, session?.user.id]);

  const launchOrder = () => {
    if (createdOrderId) return createdOrderId;
    const nextBrand = brand ?? 'amazon';
    const orderId = createNewOrder(nextBrand, participant, timerToMinutes(timerValue, timerUnit));
    updateDeliveryAddress(orderId, completeAddress ? address.trim() : '');
    selectBrand(nextBrand);
    setActiveParticipant(participant.id);
    setCreatedOrderId(orderId);
    return orderId;
  };

  const handleWhatsApp = () => {
    if (!createdOrder) return;
    const msg = buildInviteMessage(displayName, storeName, timerLabel(timerValue, timerUnit, isHe), inviteLink, createdOrder.inviteCode, isHe);
    Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`).catch(() => {});
  };

  const handleCopy = async () => {
    if (!createdOrder) return;
    const msg = buildInviteMessage(displayName, storeName, timerLabel(timerValue, timerUnit, isHe), inviteLink, createdOrder.inviteCode, isHe);
    await Clipboard.setStringAsync(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGoToOrder = () => {
    if (brand) selectBrand(brand);
    router.replace('/(tabs)/merchant');
  };

  const currentStepValid =
    currentStep === 'yourname'  ? leaderNameValid :
    currentStep === 'store'     ? brand !== null :
    currentStep === 'address'   ? completeAddress :
    currentStep === 'orderName' ? orderNameValid :
    true;

  const goNext = () => {
    if (!currentStepValid) return;
    if (currentStep === 'orderName') {
      launchOrder();
      setStepIndex(STEP_KEYS.indexOf('launched'));
      return;
    }
    setStepIndex((v) => Math.min(v + 1, STEP_KEYS.length - 1));
  };

  const goBack = () => {
    if (stepIndex > 0) setStepIndex((v) => v - 1);
    else router.replace('/(tabs)/merchant');
  };

  const questionStepIndex = QUESTION_STEPS.indexOf(currentStep as StepKey);
  const isQuestionStep = questionStepIndex !== -1;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.phoneFrame}>

        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" onPress={goBack} style={({ pressed }) => [styles.iconButton, pressed && demoStyles.pressed]}>
            <Text style={styles.iconText}>‹</Text>
          </Pressable>
          <View style={styles.brandMark}>
            <Text style={styles.brandText}>shakana</Text>
          </View>
          {currentStep === 'launched' ? (
            <View style={[styles.iconButton, styles.livePip]}>
              <Text style={styles.livePipText}>LIVE</Text>
            </View>
          ) : (
            <View style={styles.iconButton}>
              <Text style={styles.iconText}>{isQuestionStep ? `${questionStepIndex + 1}/4` : ''}</Text>
            </View>
          )}
        </View>

        {/* Step rail — only for question steps */}
        {isQuestionStep ? (
          <View style={styles.stepRail}>
            {QUESTION_STEPS.map((key, index) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                onPress={() => { if (index < questionStepIndex) setStepIndex(STEP_KEYS.indexOf(key)); }}
                style={styles.stepItem}
              >
                <View style={[styles.stepDot, index <= questionStepIndex && styles.stepDotActive]}>
                  <Text style={[styles.stepDotText, index <= questionStepIndex && styles.stepDotTextActive]}>{index + 1}</Text>
                </View>
                <Text style={[styles.stepLabel, index === questionStepIndex && styles.stepLabelActive]}>{stepLabels[key]}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* ── STEP 1: YOUR NAME ──────────────────────────────────── */}
        {currentStep === 'yourname' ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'שלב 1 / 4' : 'Step 1 / 4'}</Text>
            <Text style={styles.cardTitle}>{isHe ? 'מה שמך?' : 'What\'s your name?'}</Text>
            <Text style={styles.cardBody}>{isHe ? 'השכנים יראו את שמך כמארגן ההזמנה.' : 'Neighbors will see your name as the order organizer.'}</Text>
            <TextInput
              value={leaderName}
              onChangeText={setLeaderName}
              placeholder={isHe ? 'למשל: שרון, דוד, מיכל' : 'e.g. Sharon, David, Michal'}
              placeholderTextColor={colors.mu2}
              style={styles.input}
              autoCorrect={false}
              autoCapitalize="words"
            />
          </View>
        ) : null}

        {/* ── STEP 2: STORE ──────────────────────────────────────── */}
        {currentStep === 'store' ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'שלב 2 / 4' : 'Step 2 / 4'}</Text>
            <Text style={styles.cardTitle}>{isHe ? 'איזה חנות?' : 'Which store?'}</Text>
            <Text style={styles.cardBody}>{isHe ? 'לא ניתן לשנות לאחר פתיחת ההזמנה.' : 'Cannot be changed after the order is created.'}</Text>
            <View style={styles.storeList}>
              {BRAND_ORDER.map((brandId) => {
                const store = demoStores[brandId];
                const active = brand === brandId;
                return (
                  <Pressable key={brandId} accessibilityRole="button" onPress={() => setBrand(brandId)}
                    style={({ pressed }) => [styles.storeCard, active && styles.storeCardActive, pressed && demoStyles.pressed]}>
                    <ImageBackground source={{ uri: store.heroImage }} resizeMode="cover" style={styles.storeImage}>
                      <BrandPill brand={brandId} />
                    </ImageBackground>
                    <View style={styles.storeCopy}>
                      <Text style={styles.storeName}>{store.name}</Text>
                      <Text style={styles.storeTagline}>{store.tagline}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* ── STEP 3: ADDRESS ────────────────────────────────────── */}
        {currentStep === 'address' ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'שלב 3 / 4' : 'Step 3 / 4'}</Text>
            <Text style={styles.cardTitle}>{isHe ? 'כתובת משלוח' : 'Delivery address'}</Text>
            <Text style={styles.cardBody}>{isHe ? 'רחוב, מספר בית ועיר.' : 'Street, house number, and city.'}</Text>
            <TextInput
              value={address}
              onChangeText={setAddress}
              placeholder={isHe ? 'לדוגמה: הרצל 12, פתח תקווה' : 'Example: Herzl 12, Petah Tikva'}
              placeholderTextColor={colors.mu2}
              style={[styles.input, address.length > 0 && !completeAddress && styles.inputWarning]}
              autoComplete="street-address"
              autoCorrect={false}
            />
            {address.length > 0 && !completeAddress ? (
              <Text style={styles.warning}>{isHe ? 'צריך רחוב, מספר בית ועיר.' : 'Street, house number, and city required.'}</Text>
            ) : null}
            {suggestions.length > 0 ? (
              <View style={styles.suggestions}>
                {suggestions.map((suggestion) => (
                  <Pressable key={suggestion} accessibilityRole="button" onPress={() => setAddress(suggestion)}
                    style={({ pressed }) => [styles.suggestionButton, pressed && demoStyles.pressed]}>
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* ── STEP 4: ORDER NAME + TIMER ─────────────────────────── */}
        {currentStep === 'orderName' ? (
          <View style={styles.card}>
            <Text style={styles.cardKicker}>{isHe ? 'שלב 4 / 4' : 'Step 4 / 4'}</Text>
            <Text style={styles.cardTitle}>{isHe ? 'שם ההזמנה' : 'Name your order'}</Text>
            <Text style={styles.cardBody}>{isHe ? 'השם יופיע בהודעת ההזמנה לשכנים.' : 'This name appears in the WhatsApp invite your neighbors receive.'}</Text>
            <TextInput
              value={orderName}
              onChangeText={setOrderName}
              placeholder={isHe ? 'למשל: זרא קומה 3, איקאה ביחד' : 'e.g. Floor 3 Zara Run, IKEA Together'}
              placeholderTextColor={colors.mu2}
              style={styles.input}
            />
            {orderName.trim().length > 0 ? (
              <View style={styles.namePreview}>
                <Text style={styles.namePreviewLabel}>{isHe ? 'תצוגה מקדימה:' : 'Preview:'}</Text>
                <Text style={styles.namePreviewValue}>"{orderName.trim()}" · {storeName}</Text>
              </View>
            ) : null}

            {/* Timer */}
            <View style={styles.timerBox}>
              <Text style={styles.timerTitle}>{isHe ? 'כמה זמן?' : 'How long?'}</Text>
              <Text style={styles.timerSub}>{isHe ? 'כמה זמן שכנים יוכלו להצטרף.' : 'How long neighbors can join.'}</Text>
              <View style={styles.timerDisplay}>
                <Text style={styles.timerNum}>{timerLabel(timerValue, timerUnit, isHe)}</Text>
              </View>
              <View style={styles.timerUnitRow}>
                {(['minutes', 'hours', 'days'] as TimerUnit[]).map((u) => (
                  <Pressable key={u} onPress={() => setTimerUnit(u)}
                    style={[styles.timerUnitChip, timerUnit === u && styles.timerUnitChipActive]}>
                    <Text style={[styles.timerUnitChipText, timerUnit === u && styles.timerUnitChipTextActive]}>
                      {u === 'minutes' ? (isHe ? 'דקות' : 'min') : u === 'hours' ? (isHe ? 'שעות' : 'hrs') : (isHe ? 'ימים' : 'days')}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.timerTrack}>
                <ScrollView
                  ref={timerRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={TIMER_SLOT}
                  decelerationRate="fast"
                  contentContainerStyle={styles.timerRow}
                  scrollEventThrottle={16}
                  onScroll={(e) => {
                    const idx = Math.round(e.nativeEvent.contentOffset.x / TIMER_SLOT);
                    const v = TIMER_VALUES[Math.max(0, Math.min(idx, TIMER_VALUES.length - 1))] ?? 1;
                    if (v !== timerValue) setTimerValue(v);
                  }}
                  onMomentumScrollEnd={(e) => {
                    const idx = Math.round(e.nativeEvent.contentOffset.x / TIMER_SLOT);
                    setTimerValue(TIMER_VALUES[Math.max(0, Math.min(idx, TIMER_VALUES.length - 1))] ?? 1);
                  }}
                >
                  <View style={{ width: (Math.min(SCREEN_WIDTH - 28, 460) - TIMER_SLOT) / 2 }} />
                  {TIMER_VALUES.map((v) => {
                    const on = timerValue === v;
                    return (
                      <Pressable key={v} onPress={() => {
                        setTimerValue(v);
                        timerRef.current?.scrollTo({ x: (v - 1) * TIMER_SLOT, animated: true });
                      }} style={[styles.timerChip, on && styles.timerChipActive]}>
                        <Text style={[styles.timerChipText, on && styles.timerChipTextActive]}>{v}</Text>
                      </Pressable>
                    );
                  })}
                  <View style={{ width: (Math.min(SCREEN_WIDTH - 28, 460) - TIMER_SLOT) / 2 }} />
                </ScrollView>
              </View>
            </View>
          </View>
        ) : null}

        {/* ── LAUNCHED ───────────────────────────────────────────── */}
        {currentStep === 'launched' ? (
          <View style={styles.launchedPage}>
            <View style={styles.launchedHero}>
              <View style={styles.launchedHeroTop}>
                <Text style={styles.launchedKicker}>{isHe ? 'ההזמנה נפתחה' : 'Order launched'}</Text>
                <View style={styles.launchedCodePill}>
                  <Text style={styles.launchedCodeText}>{createdOrder ? createdOrder.inviteCode : '----'}</Text>
                </View>
              </View>
              <Text style={styles.launchedTitle}>{displayName}</Text>
              <Text style={styles.launchedSubtitle}>
                {isHe
                  ? `${storeName} נעולה להזמנה הזאת. שכנים יכולים להצטרף רק לחנות הזאת.`
                  : `${storeName} is locked for this order. Friends can only add products from this store.`}
              </Text>
              <View style={styles.launchedStatRow}>
                <View style={styles.launchedStat}>
                  <Text style={styles.launchedStatValue}>{timerLabel(timerValue, timerUnit, isHe)}</Text>
                  <Text style={styles.launchedStatLabel}>{isHe ? 'זמן להצטרפות' : 'join window'}</Text>
                </View>
                <View style={styles.launchedStat}>
                  <Text style={styles.launchedStatValue}>{createdOrder?.participants.length ?? 1}</Text>
                  <Text style={styles.launchedStatLabel}>{isHe ? 'משתתפים' : 'members'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.launchedChecklist}>
              {[
                { label: isHe ? 'כתובת' : 'Address', value: address },
                { label: isHe ? 'חנות' : 'Store', value: storeName },
                { label: isHe ? 'מארגן' : 'Leader', value: leaderName.trim() },
                { label: isHe ? 'שם הזמנה' : 'Order name', value: displayName },
              ].map((item, index) => (
                <View key={item.label} style={styles.launchedCheckRow}>
                  <View style={styles.launchedCheckIndex}>
                    <Text style={styles.launchedCheckIndexText}>{index + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.launchedCheckLabel}>{item.label}</Text>
                    <Text style={styles.launchedCheckValue} numberOfLines={1}>{item.value}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Participants */}
            {createdOrder ? (
              <View style={styles.participantsBox}>
                <Text style={styles.participantsLabel}>{isHe ? 'משתתפים' : 'PARTICIPANTS'}</Text>
                {createdOrder.participants.map((p) => {
                  const isFounder = p.id === createdOrder.createdBy;
                  return (
                    <View key={p.id} style={styles.participantRow}>
                      <View style={styles.participantAvatar}>
                        <Text style={styles.participantAvatarText}>{p.name.slice(0, 1).toUpperCase()}</Text>
                      </View>
                      <Text style={styles.participantName} numberOfLines={1}>{p.name}</Text>
                      {isFounder ? (
                        <View style={styles.founderBadge}>
                          <Text style={styles.founderBadgeText}>{isHe ? 'מייסד' : 'Founder'}</Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Invite link */}
            {createdOrder ? (
              <View style={styles.inviteBox}>
                <Text style={styles.inviteLabel}>{isHe ? 'קישור להזמנה' : 'INVITE LINK'}</Text>
                <View style={styles.inviteRow}>
                  <Text style={styles.inviteLinkText} numberOfLines={1}>{inviteLink}</Text>
                  <Pressable onPress={handleCopy} style={styles.copyBtn}>
                    <Text style={styles.copyBtnTx}>{copied ? '✓' : (isHe ? 'העתק' : 'Copy')}</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Footer */}
        <View style={styles.footer}>
          {currentStep === 'launched' ? (
            <>
              <Pressable accessibilityRole="button" onPress={handleWhatsApp}
                style={({ pressed }) => [styles.primaryButton, styles.primaryButtonDark, pressed && demoStyles.pressed]}>
                <Text style={styles.primaryButtonText}>{isHe ? 'שתף ב-WhatsApp' : 'Share via WhatsApp'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={handleGoToOrder}
                style={({ pressed }) => [styles.secondaryButton, pressed && demoStyles.pressed]}>
                <Text style={styles.secondaryButtonText}>{isHe ? 'לדף ההזמנה ←' : 'Go to order →'}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={goNext} disabled={!currentStepValid}
              style={({ pressed }) => [styles.primaryButton, !currentStepValid && styles.primaryButtonOff, pressed && currentStepValid && demoStyles.pressed]}>
              <Text style={styles.primaryButtonText}>
                {currentStep === 'orderName' ? (isHe ? 'פתח הזמנה' : 'Launch Order') : (isHe ? 'המשך' : 'Next')}
              </Text>
            </Pressable>
          )}
        </View>

        {!currentStepValid && currentStep !== 'launched' ? (
          <Text style={styles.validationHint}>
            {currentStep === 'yourname'  ? (isHe ? 'יש להזין שם' : 'Please enter your name') :
             currentStep === 'store'     ? (isHe ? 'יש לבחור חנות' : 'Please choose a store') :
             currentStep === 'address'   ? (isHe ? 'יש להזין כתובת מלאה עם מספר בית ועיר' : 'Enter a full address with street number and city') :
             (isHe ? 'יש להזין לפחות 2 תווים' : 'At least 2 characters required')}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: colors.bg },
  content: { minHeight: '100%', alignItems: 'center', padding: 14, paddingBottom: 34 },
  phoneFrame: { width: '100%', maxWidth: 460, gap: 16 },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 },
  iconButton: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.s1, borderWidth: 1, borderColor: colors.br },
  iconText: { color: colors.tx, fontFamily: fontFamily.bodyBold, fontSize: 18 },
  livePip: { backgroundColor: colors.accLight, borderColor: colors.acc },
  livePipText: { fontSize: 10, fontFamily: fontFamily.bodyBold, letterSpacing: 1, color: colors.acc },
  brandMark: { minWidth: 116, minHeight: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  brandText: { color: colors.white, fontFamily: fontFamily.display, fontSize: 19, lineHeight: 22 },

  stepRail: { flexDirection: 'row', gap: 8, padding: 6, borderRadius: radii.pill, backgroundColor: colors.s2 },
  stepItem: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 4 },
  stepDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.s1, borderWidth: 1, borderColor: colors.br },
  stepDotActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  stepDotText: { color: colors.mu, fontFamily: fontFamily.bodyBold, fontSize: 11 },
  stepDotTextActive: { color: colors.white },
  stepLabel: { color: colors.mu, fontFamily: fontFamily.bodyBold, fontSize: 10 },
  stepLabelActive: { color: colors.tx },

  card: { borderRadius: 30, padding: 18, backgroundColor: colors.s1, borderWidth: 1, borderColor: colors.br, gap: 14, ...shadow.card },
  cardKicker: { color: colors.acc, fontFamily: fontFamily.bodyBold, fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase' },
  cardTitle: { color: colors.tx, fontFamily: fontFamily.display, fontSize: 31, lineHeight: 34 },
  cardBody: { color: colors.mu, fontFamily: fontFamily.bodySemi, fontSize: 13, lineHeight: 19 },

  input: { minHeight: 54, borderRadius: 18, borderWidth: 1, borderColor: colors.brBr, backgroundColor: colors.s2, paddingHorizontal: 16, color: colors.tx, fontFamily: fontFamily.bodyBold, fontSize: 15 },
  inputWarning: { borderColor: colors.acc, backgroundColor: colors.accLight },
  warning: { color: colors.acc, fontFamily: fontFamily.bodyBold, fontSize: 12 },
  suggestions: { gap: 7 },
  suggestionButton: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: colors.br, backgroundColor: colors.s2 },
  suggestionText: { color: colors.tx, fontFamily: fontFamily.bodySemi, fontSize: 13 },

  storeList: { gap: 10 },
  storeCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.br, backgroundColor: colors.s2, padding: 8 },
  storeCardActive: { borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.s2 },
  storeImage: { width: 94, height: 78, borderRadius: 17, overflow: 'hidden', alignItems: 'flex-end', justifyContent: 'flex-start', padding: 8 },
  storeCopy: { flex: 1, minWidth: 0 },
  storeName: { color: colors.tx, fontFamily: fontFamily.display, fontSize: 26 },
  storeTagline: { color: colors.mu, fontFamily: fontFamily.bodySemi, fontSize: 12, lineHeight: 17 },

  namePreview: { backgroundColor: colors.accLight, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: colors.acc, gap: 4 },
  namePreviewLabel: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 1.4, color: colors.acc, textTransform: 'uppercase' },
  namePreviewValue: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.tx },

  timerBox: { borderRadius: 22, backgroundColor: colors.s2, borderWidth: 1, borderColor: colors.br, padding: 12, gap: 10 },
  timerTitle: { color: colors.tx, fontFamily: fontFamily.display, fontSize: 22 },
  timerSub: { color: colors.mu, fontFamily: fontFamily.bodySemi, fontSize: 13, lineHeight: 19 },
  timerDisplay: { alignItems: 'center', marginBottom: 4 },
  timerNum: { fontFamily: fontFamily.display, fontSize: 56, color: colors.tx, lineHeight: 60 },
  timerUnitRow: { flexDirection: 'row', gap: 8, marginBottom: 4, justifyContent: 'center' },
  timerUnitChip: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: radii.xl, borderWidth: 1.5, borderColor: colors.br, backgroundColor: colors.s1 },
  timerUnitChipActive: { borderColor: colors.acc, backgroundColor: colors.accLight },
  timerUnitChipText: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.mu },
  timerUnitChipTextActive: { color: colors.acc },
  timerTrack: { position: 'relative' },
  timerRow: { alignItems: 'center' },
  timerChip: { width: TIMER_CHIP_W, height: 48, borderRadius: radii.xl, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.br, backgroundColor: colors.s1, marginHorizontal: 4 },
  timerChipActive: { borderColor: colors.acc, backgroundColor: colors.accLight },
  timerChipText: { fontFamily: fontFamily.display, fontSize: 18, color: colors.mu },
  timerChipTextActive: { color: colors.acc },

  launchedPage: { gap: 14 },
  launchedHero: { borderRadius: 30, padding: 20, gap: 16, backgroundColor: colors.ink, ...shadow.cta },
  launchedHeroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  launchedKicker: { color: 'rgba(255,255,255,0.55)', fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase' },
  launchedCodePill: { minHeight: 34, paddingHorizontal: 13, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.s1 },
  launchedCodeText: { color: colors.tx, fontFamily: fontFamily.bodyBold, fontSize: 12, letterSpacing: 1.2 },
  launchedTitle: { color: colors.white, fontFamily: fontFamily.display, fontSize: 36, lineHeight: 40 },
  launchedSubtitle: { color: 'rgba(255,255,255,0.68)', fontFamily: fontFamily.bodySemi, fontSize: 14, lineHeight: 20 },
  launchedStatRow: { flexDirection: 'row', gap: 10 },
  launchedStat: { flex: 1, borderRadius: 20, padding: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  launchedStatValue: { color: colors.white, fontFamily: fontFamily.display, fontSize: 22 },
  launchedStatLabel: { color: 'rgba(255,255,255,0.55)', fontFamily: fontFamily.bodyBold, fontSize: 10, textTransform: 'uppercase' },
  launchedChecklist: { gap: 8, borderRadius: 24, padding: 12, backgroundColor: colors.s1, borderWidth: 1, borderColor: colors.br, ...shadow.card },
  launchedCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderRadius: 18, paddingHorizontal: 12, backgroundColor: colors.s2 },
  launchedCheckIndex: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  launchedCheckIndexText: { color: colors.white, fontFamily: fontFamily.bodyBold, fontSize: 12 },
  launchedCheckLabel: { color: colors.mu, fontFamily: fontFamily.bodyBold, fontSize: 10, textTransform: 'uppercase' },
  launchedCheckValue: { color: colors.tx, fontFamily: fontFamily.bodyBold, fontSize: 13 },

  summaryCard: { backgroundColor: colors.ink, borderRadius: radii.xl, padding: 16, gap: 12, ...shadow.cta },
  summaryLabel: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 2, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase' },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center', gap: 4 },
  summaryItemLabel: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 1.4, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase' },
  summaryItemValue: { fontFamily: fontFamily.display, fontSize: 15, color: colors.white, lineHeight: 20 },
  summaryDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.12)' },

  liveCard: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  liveTitle: { fontFamily: fontFamily.display, fontSize: 36, color: colors.tx, textAlign: 'center', lineHeight: 40 },
  liveSub: { fontFamily: fontFamily.body, fontSize: 14, color: colors.mu, textAlign: 'center' },
  liveLockBadge: { backgroundColor: colors.s2, borderRadius: radii.pill, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1, borderColor: colors.br, marginTop: 4 },
  liveLockTx: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: colors.mu },

  participantsBox: { borderRadius: 18, backgroundColor: colors.s2, borderWidth: 1, borderColor: colors.br, padding: 14, gap: 10 },
  participantsLabel: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 1.8, color: colors.mu, textTransform: 'uppercase' },
  participantRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  participantAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  participantAvatarText: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.white },
  participantName: { flex: 1, fontFamily: fontFamily.bodySemi, fontSize: 14, color: colors.tx },
  founderBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.pill, backgroundColor: colors.accLight, borderWidth: 1, borderColor: colors.acc },
  founderBadgeText: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: colors.acc, letterSpacing: 0.5 },

  inviteBox: { borderRadius: 18, backgroundColor: colors.s2, borderWidth: 1, borderColor: colors.br, padding: 14, gap: 8 },
  inviteLabel: { fontFamily: fontFamily.bodyBold, fontSize: 10, letterSpacing: 1.8, color: colors.mu, textTransform: 'uppercase' },
  inviteLinkText: { flex: 1, fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.tx, letterSpacing: 0.3 },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  copyBtn: { backgroundColor: colors.accLight, borderRadius: radii.pill, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: colors.acc },
  copyBtnTx: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: colors.acc },

  footer: { gap: 10 },
  primaryButton: { minHeight: 58, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.acc, borderWidth: 1, borderColor: colors.acc, ...shadow.cta },
  primaryButtonDark: { backgroundColor: colors.ink, borderColor: colors.ink },
  primaryButtonText: { color: colors.white, fontFamily: fontFamily.bodyBold, fontSize: 14, textAlign: 'center' },
  primaryButtonOff: { opacity: 0.35 },
  secondaryButton: { minHeight: 52, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.brBr, backgroundColor: colors.s1 },
  secondaryButtonText: { color: colors.tx, fontFamily: fontFamily.bodyBold, fontSize: 14 },
  validationHint: { textAlign: 'center', color: colors.mu, fontFamily: fontFamily.body, fontSize: 13, marginTop: -8 },
});
