import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { Field } from '@/components/primitives/Field';
import { NumField } from '@/components/primitives/NumField';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAddOrderItem, useCloseOrder, useOrder } from '@/api/orders';
import { useGenerateInvite } from '@/api/invites';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { Sentry } from '@/lib/sentry';
import { formatAgorot } from '@/utils/format';
import { formatCompactDuration } from '@/utils/timer';
import { useLocale } from '@/i18n/locale';
import { buildInviteUrl } from '@/lib/deeplinks';
import { loadSharedProductInsights, parseSharedProduct, type SharedProductInsights } from '@/lib/sharedProduct';
import { fetchProductPageHtml } from '@/api/productInsights';

const DEFAULT_DELIVERY_FEE_AGOROT = 3000;
const DEFAULT_FREE_SHIPPING_THRESHOLD_AGOROT = 19900;

const AVATAR_COLORS = ['#D72638', '#D72638', '#111111', '#767676', '#767676'];

function ShareIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8" />
      <Path d="M16 6l-4-4-4 4" />
      <Path d="M12 2v13" />
    </Svg>
  );
}

function CircularProgress({ pct }: { pct: number }) {
  const r = 31;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(1, Math.max(0, pct / 100)));
  return (
    <Svg width={74} height={74} viewBox="0 0 74 74">
      <Circle cx={37} cy={37} r={r} stroke="rgba(251,245,234,0.18)" strokeWidth={6} fill="none" />
      <Circle
        cx={37} cy={37} r={r}
        stroke="#FBF5EA"
        strokeWidth={6}
        fill="none"
        strokeDasharray={`${circ}`}
        strokeDashoffset={`${offset}`}
        strokeLinecap="round"
        transform="rotate(-90 37 37)"
      />
    </Svg>
  );
}

export default function OrderShell() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHebrew = language === 'he';
  const userId = useAuthStore((s) => s.user?.id);
  const pushToast = useUiStore((s) => s.pushToast);
  const { data, isLoading, error } = useOrder(id);
  const closeOrder = useCloseOrder();
  const addItem = useAddOrderItem();
  const generateInvite = useGenerateInvite();
  const [now, setNow] = useState(Date.now());
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSize, setItemSize] = useState('');
  const [itemColor, setItemColor] = useState('');
  const [itemRef, setItemRef] = useState('');
  const [detectedSizes, setDetectedSizes] = useState<string[]>([]);
  const [detectedColors, setDetectedColors] = useState<string[]>([]);
  const [itemInsights, setItemInsights] = useState<SharedProductInsights | null>(null);
  const [itemInsightsLoading, setItemInsightsLoading] = useState(false);
  const [itemStoreError, setItemStoreError] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const order = data?.order;
  const me = data?.participants.find((p) => p.user_id === userId);
  const participantCount = data?.participants.length ?? 0;
  const cartItems = data?.items ?? [];
  const myItems = cartItems.filter((item) => item.participant_id === me?.id);

  useEffect(() => {
    if (!order || !me) return;
    if (order.status === 'completed') router.replace(`/order/${order.id}/complete`);
    else if (order.status === 'escrow' || order.status === 'delivered') router.replace(`/order/${order.id}/escrow`);
  }, [order, me, router]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!order) return;
    setItemTitle((prev) => prev || order.product_title || '');
    setItemPrice((prev) => prev || (order.product_price_agorot / 100).toFixed(2).replace(/\.00$/, ''));
    setItemRef((prev) => prev || order.product_url);
  }, [order]);

  useEffect(() => {
    if (!order?.product_url) return;
    const draft = parseSharedProduct({ url: order.product_url, title: order.product_title, manualStoreLabel: order.store_label });
    if (!draft) return;
    let active = true;
    void loadSharedProductInsights(draft, fetchProductPageHtml)
      .then((insights) => {
        if (!active) return;
        setDetectedSizes(insights.availableSizes);
        setDetectedColors(insights.availableColors);
      })
      .catch(() => { if (!active) return; setDetectedSizes([]); setDetectedColors([]); });
    return () => { active = false; };
  }, [order?.product_title, order?.product_url, order?.store_label]);

  useEffect(() => {
    const draft = parseSharedProduct({ url: itemRef, title: itemTitle, manualStoreLabel: order?.store_label });
    if (!draft || !order) { setItemStoreError(''); setItemInsights(null); return; }
    const sameStore = !order.store_key || order.store_key === 'manual' || draft.source === order.store_key;
    if (!sameStore) { setItemStoreError(isHebrew ? 'הלינק חייב להיות מאותה חנות.' : 'The link must be from the same store.'); setItemInsights(null); setDetectedSizes([]); setDetectedColors([]); return; }
    let active = true;
    setItemStoreError('');
    setItemInsightsLoading(true);
    void loadSharedProductInsights(draft, fetchProductPageHtml)
      .then((insights) => {
        if (!active) return;
        setItemInsights(insights);
        setDetectedSizes(insights.availableSizes);
        setDetectedColors(insights.availableColors);
        setItemTitle((prev) => prev.trim() ? prev : insights.title);
        if (insights.priceAgorot) setItemPrice((insights.priceAgorot / 100).toFixed(2).replace(/\.00$/, ''));
      })
      .catch(() => { if (!active) return; setItemInsights(null); })
      .finally(() => { if (active) setItemInsightsLoading(false); });
    return () => { active = false; };
  }, [isHebrew, itemRef, order?.store_key, order?.store_label]);

  useEffect(() => {
    if (!order?.closes_at || !['open', 'paying'].includes(order.status) || closeOrder.isPending) return;
    if (new Date(order.closes_at).getTime() <= now) {
      void closeOrder.mutateAsync(order.id).catch((err) => Sentry.captureException(err));
    }
  }, [closeOrder, now, order]);

  if (isLoading) {
    return (
      <ScreenBase style={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </ScreenBase>
    );
  }
  if (error || !data || !order) {
    return (
      <ScreenBase style={{ padding: 24, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={styles.errorTitle}>{isHebrew ? 'לא הצלחנו לטעון את ההזמנה.' : 'Unable to load order.'}</Text>
        <Pressable onPress={() => router.replace('/(tabs)/orders')} style={styles.errorBtn}>
          <Text style={styles.errorBtnText}>{isHebrew ? 'חזרה להזמנות' : 'Back to orders'}</Text>
        </Pressable>
      </ScreenBase>
    );
  }

  const freeShippingThreshold =
    typeof order.free_shipping_threshold_agorot === 'number' && order.free_shipping_threshold_agorot > 0
      ? order.free_shipping_threshold_agorot
      : DEFAULT_FREE_SHIPPING_THRESHOLD_AGOROT;
  const estimatedShipping =
    typeof order.estimated_shipping_agorot === 'number' && order.estimated_shipping_agorot > 0
      ? order.estimated_shipping_agorot
      : order.product_price_agorot >= freeShippingThreshold ? 0 : DEFAULT_DELIVERY_FEE_AGOROT;
  const shippingSaved = Math.max(0, estimatedShipping * Math.max(0, participantCount - 1));
  const closesAtMs = order.closes_at ? new Date(order.closes_at).getTime() : null;
  const editLocksAtMs = order.edit_locks_at ? new Date(order.edit_locks_at).getTime() : null;
  const remainingMs = closesAtMs ? Math.max(0, closesAtMs - now) : null;
  const editLocked = Boolean(editLocksAtMs && editLocksAtMs <= now);
  const timerLabel = remainingMs == null ? (isHebrew ? 'ללא טיימר' : 'No timer') : formatCompactDuration(remainingMs);

  const maxMs = closesAtMs && order.created_at
    ? closesAtMs - new Date(order.created_at).getTime()
    : null;
  const timerPct = remainingMs != null && maxMs && maxMs > 0
    ? Math.round((remainingMs / maxMs) * 100)
    : 0;

  const splitShippingAgorot = Math.round(estimatedShipping / Math.max(1, participantCount));
  const myItemsTotal = myItems.reduce((s, i) => s + i.price_agorot, 0);
  const myTotal = myItemsTotal + splitShippingAgorot;

  const sizeOptions = detectedSizes;
  const colorOptions = detectedColors;
  const requiresSize = sizeOptions.length > 0;
  const requiresColor = colorOptions.length > 0;
  const hasSelectedOptions = (!requiresSize || itemSize.trim().length > 0) && (!requiresColor || itemColor.trim().length > 0);
  const hasSavedOptions = cartItems.some((item) => Boolean(item.size?.trim()));
  const needsAnyOptions = requiresSize || requiresColor;
  const canShareOrder = hasSavedOptions || !needsAnyOptions || hasSelectedOptions;
  const itemPriceAgorot = Math.floor(Number(itemPrice) * 100);
  const canAddItem =
    Boolean(me?.id) && !editLocked && ['open', 'paying'].includes(order.status) &&
    itemTitle.trim().length > 1 && (!requiresSize || itemSize.trim().length > 0) &&
    (!requiresColor || itemColor.trim().length > 0) && !itemStoreError &&
    Number.isFinite(itemPriceAgorot) && itemPriceAgorot > 0;

  const onAddItem = async () => {
    if (!me?.id || !canAddItem) return;
    await addItem.mutateAsync({
      orderId: order.id, participantId: me.id, title: itemTitle, ref: itemRef,
      size: [
        itemSize.trim() ? `${isHebrew ? 'מידה' : 'Size'}: ${itemSize.trim()}` : null,
        itemColor.trim() ? `${isHebrew ? 'צבע' : 'Color'}: ${itemColor.trim()}` : null,
      ].filter(Boolean).join(' | ') || null,
      priceAgorot: itemPriceAgorot,
    });
    setItemTitle(''); setItemPrice(''); setItemSize(''); setItemColor(''); setItemRef('');
    setAddOpen(false);
    pushToast(isHebrew ? 'המוצר נוסף לסל המשותף.' : 'Product added to the shared cart.', 'success');
  };

  const onShareOrder = async () => {
    if (!canShareOrder) { pushToast(isHebrew ? 'בחר מידה וצבע לפני שיתוף' : 'Choose size and color before sharing', 'error'); return; }
    try {
      const invite = await generateInvite.mutateAsync(order.id);
      const inviteUrl = buildInviteUrl(invite.token);
      const cartTotal = cartItems.reduce((s, i) => s + i.price_agorot, 0);
      const cartFreeShippingGap = Math.max(0, freeShippingThreshold - cartTotal);
      const message = isHebrew
        ? `פתחתי הזמנה ב-Shakana: ${order.product_title ?? order.product_url}. דמי משלוח: ${formatAgorot(estimatedShipping)}. חסר למשלוח חינם: ${formatAgorot(cartFreeShippingGap)}. ${inviteUrl}`
        : `I opened a Shakana order: ${order.product_title ?? order.product_url}. Delivery: ${formatAgorot(estimatedShipping)}. Missing for free ship.: ${formatAgorot(cartFreeShippingGap)}. ${inviteUrl}`;
      await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : isHebrew ? 'לא הצלחנו לפתוח שיתוף.' : 'Could not open sharing.', 'error');
    }
  };

  const orderName = order.product_title ?? (isHebrew ? 'הזמנה' : 'Order');
  const hostName = data.participants.find((p) => p.user_id === order.creator_id);

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* TopBar */}
      <View style={styles.header}>
        <BackBtn onPress={() => router.back()} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{orderName}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {isHebrew ? `מארגן: ${hostName?.user_id?.slice(0, 6) ?? '—'}` : `Hosted by ${hostName?.user_id?.slice(0, 6) ?? '—'}`}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => void onShareOrder()} style={styles.shareBtn}>
          <ShareIcon />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Timer Hero Card */}
        {(order.closes_at || remainingMs != null) && (
          <View style={styles.timerHero}>
            <View style={styles.timerDecorCircle} />
            <View style={styles.timerLeft}>
              <Text style={styles.timerKicker}>{isHebrew ? 'ההזמנה נסגרת בעוד' : 'ORDER CLOSES IN'}</Text>
              <Text style={styles.timerDisplay}>
                {order.status === 'locked' ? (isHebrew ? 'נעול' : 'LOCKED') : timerLabel}
              </Text>
              <Text style={styles.timerHint}>
                {isHebrew ? 'הוסף פריטים לפני הנעילה.' : 'Add more items before it locks.'}
              </Text>
            </View>
            <View style={styles.timerRingWrap}>
              <CircularProgress pct={timerPct} />
              <View style={styles.timerRingLabel}>
                <Text style={styles.timerRingPct}>{timerPct}%</Text>
              </View>
            </View>
          </View>
        )}

        {/* Action Buttons Row */}
        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/order/${order.id}/chat`)}
            style={styles.softBtn}
          >
            <Text style={styles.softBtnText}>{isHebrew ? 'צ׳אט קבוצתי' : 'Group chat'}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/order/${order.id}/invite`)}
            style={styles.softBtn}
          >
            <Text style={styles.softBtnText}>{isHebrew ? 'הזמן' : 'Invite'}</Text>
          </Pressable>
        </View>

        {/* Members Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{isHebrew ? 'חברים' : 'Members'}</Text>
            <Text style={styles.sectionAction}>{participantCount} {isHebrew ? 'הצטרפו' : 'joined'}</Text>
          </View>
          <View style={styles.membersList}>
            {data.participants.map((p) => {
              const isMe = p.user_id === userId;
              const isHost = p.user_id === order.creator_id;
              const pItems = cartItems.filter((i) => i.participant_id === p.id);
              const pTotal = pItems.reduce((s, i) => s + i.price_agorot, 0);
              const initial = (p.user_id ?? '?').slice(0, 1).toUpperCase();
              return (
                <View key={p.id} style={styles.memberRow}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>{initial}</Text>
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>
                      {isMe ? (isHebrew ? 'אתה' : 'You') : p.user_id?.slice(0, 8) ?? '—'}
                    </Text>
                    <View style={styles.memberTagRow}>
                      {isMe && <View style={styles.tag}><Text style={styles.tagText}>{isHebrew ? 'אתה' : 'YOU'}</Text></View>}
                      {isHost && <View style={[styles.tag, styles.tagHost]}><Text style={[styles.tagText, styles.tagHostText]}>{isHebrew ? 'מארגן' : 'HOST'}</Text></View>}
                      {p.status === 'paid' && <View style={[styles.tag, styles.tagPaid]}><Text style={[styles.tagText, styles.tagPaidText]}>{isHebrew ? 'שולם' : 'PAID'}</Text></View>}
                      {p.status !== 'paid' && <View style={[styles.tag, styles.tagPending]}><Text style={[styles.tagText, styles.tagPendingText]}>{isHebrew ? 'ממתין' : 'PENDING'}</Text></View>}
                    </View>
                  </View>
                  <View style={styles.memberRight}>
                    <Text style={styles.memberItemCount}>{pItems.length} {isHebrew ? 'פריטים' : 'items'}</Text>
                    {pTotal > 0 && <Text style={styles.memberAmount}>{formatAgorot(pTotal)}</Text>}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{isHebrew ? 'סכום פריטים' : 'Items subtotal'}</Text>
            <Text style={styles.summaryValue}>{formatAgorot(myItemsTotal || order.product_price_agorot)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {isHebrew ? `משלוח (÷ ${participantCount})` : `Shipping (split ÷ ${participantCount})`}
            </Text>
            <Text style={styles.summaryValue}>{formatAgorot(splitShippingAgorot)}</Text>
          </View>
          {shippingSaved > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{isHebrew ? 'חיסכון לעומת יחיד' : 'Saved vs solo'}</Text>
              <Text style={[styles.summaryValue, styles.summaryValueLeaf]}>− {formatAgorot(shippingSaved)}</Text>
            </View>
          )}
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabelBold}>{isHebrew ? 'סה״כ שלך' : 'Your total'}</Text>
            <Text style={styles.summaryTotal}>{formatAgorot(myTotal)}</Text>
          </View>
        </View>

        {/* Add item form */}
        {['open', 'paying'].includes(order.status) && me ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setAddOpen((o) => !o)}
            style={styles.addItemToggle}
          >
            <Text style={styles.addItemToggleText}>
              {addOpen ? (isHebrew ? 'סגור' : 'Close') : (isHebrew ? '+ הוסף פריט' : '+ Add item')}
            </Text>
          </Pressable>
        ) : null}

        {addOpen && me && (
          <View style={styles.addCard}>
            <Text style={styles.addCardTitle}>{isHebrew ? 'הוסף את הפריט שלך' : 'Add your item'}</Text>
            <Field label={isHebrew ? 'קישור מוצר' : 'Product link'} value={itemRef} onChange={setItemRef} placeholder="https://..." ltr />
            {itemInsightsLoading ? <Text style={styles.hintText}>{isHebrew ? 'קורא את הלינק...' : 'Reading link...'}</Text> : null}
            {itemStoreError ? <Text style={styles.errorText}>{itemStoreError}</Text> : null}
            {itemInsights ? (
              <View style={styles.detectedCard}>
                <Text style={styles.detectedStore}>{itemInsights.sourceLabel}</Text>
                <Text style={styles.detectedTitle}>{itemInsights.title}</Text>
              </View>
            ) : null}
            <Field label={isHebrew ? 'שם מוצר' : 'Product name'} value={itemTitle} onChange={setItemTitle} placeholder={isHebrew ? 'חולצה מזארה...' : 'Zara shirt...'} />
            <NumField label={isHebrew ? 'מחיר' : 'Price'} value={itemPrice} onChange={setItemPrice} placeholder="99" />
            {requiresSize ? (
              <View style={styles.optionGroup}>
                <Text style={styles.optionLabel}>{isHebrew ? 'בחר מידה' : 'Choose size'}</Text>
                <View style={styles.optionRow}>
                  {sizeOptions.map((size) => (
                    <Pressable key={size} accessibilityRole="button" onPress={() => setItemSize(size)}
                      style={[styles.optionChip, itemSize === size && styles.optionChipActive]}>
                      <Text style={[styles.optionChipText, itemSize === size && styles.optionChipTextActive]}>{size}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <Field label={isHebrew ? 'מידה / גרסה' : 'Size / variant'} value={itemSize} onChange={setItemSize} placeholder="M, XL, 42..." />
            )}
            {requiresColor ? (
              <View style={styles.optionGroup}>
                <Text style={styles.optionLabel}>{isHebrew ? 'בחר צבע' : 'Choose color'}</Text>
                <View style={styles.optionRow}>
                  {colorOptions.map((color) => (
                    <Pressable key={color} accessibilityRole="button" onPress={() => setItemColor(color)}
                      style={[styles.optionChip, itemColor === color && styles.optionChipActive]}>
                      <Text style={[styles.optionChipText, itemColor === color && styles.optionChipTextActive]}>{color}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <Field label={isHebrew ? 'צבע / הערה' : 'Color / note'} value={itemColor} onChange={setItemColor} placeholder={isHebrew ? 'שחור, לבן...' : 'Black, white...'} />
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => void onAddItem().catch((e) => pushToast(e instanceof Error ? e.message : 'Error', 'error'))}
              style={[styles.addBtn, !canAddItem && styles.addBtnDisabled]}
              disabled={!canAddItem || addItem.isPending}
            >
              <Text style={styles.addBtnText}>
                {addItem.isPending ? (isHebrew ? 'מוסיף...' : 'Adding...') : (editLocked ? (isHebrew ? 'הסל ננעל' : 'Cart locked') : (isHebrew ? 'הוסף לסל' : 'Add to cart'))}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Close order (creator only, no timer) */}
        {!order.closes_at && order.creator_id === userId && ['open', 'paying'].includes(order.status) ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void closeOrder.mutateAsync(order.id).catch((e: unknown) => pushToast(e instanceof Error ? e.message : 'Error', 'error'))}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText}>
              {closeOrder.isPending ? (isHebrew ? 'סוגר...' : 'Closing...') : (isHebrew ? 'סגור הזמנה' : 'Close order')}
            </Text>
          </Pressable>
        ) : null}

        {/* Checkout (founder, locked) */}
        {order.status === 'locked' && order.creator_id === userId ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void Linking.openURL(order.founder_checkout_url || order.product_url)}
            style={styles.checkoutBtn}
          >
            <Text style={styles.checkoutBtnText}>{isHebrew ? 'פתח Checkout למייסד' : 'Open founder checkout'}</Text>
          </Pressable>
        ) : null}

      </ScrollView>

      {/* Bottom bar */}
      <View style={styles.bottom}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setAddOpen((o) => !o)}
          style={styles.ghostBtn}
        >
          <Text style={styles.ghostBtnText}>{isHebrew ? '+ הוסף פריטים' : '+ Add items'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/order/${order.id}/pay`)}
          disabled={me?.status === 'paid'}
          style={[styles.primaryBtn, me?.status === 'paid' && styles.primaryBtnDim]}
        >
          <Text style={styles.primaryBtnText}>
            {me?.status === 'paid'
              ? (isHebrew ? 'שולם' : 'Paid')
              : `${isHebrew ? 'שלם פריטים שלי ·' : 'Pay my items ·'} ${formatAgorot(myTotal)}`}
          </Text>
        </Pressable>
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  headerSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    marginTop: 1,
  },
  shareBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingBottom: 120,
    gap: 14,
  },
  timerHero: {
    marginHorizontal: 18,
    borderRadius: 22,
    paddingVertical: 20,
    paddingHorizontal: 18,
    backgroundColor: colors.primary,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadow.cta,
  },
  timerDecorCircle: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(251,245,234,0.08)',
  },
  timerLeft: {
    flex: 1,
    gap: 4,
  },
  timerKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors.primaryInk,
    opacity: 0.7,
    textTransform: 'uppercase',
  },
  timerDisplay: {
    fontFamily: fontFamily.display,
    fontSize: 44,
    color: colors.primaryInk,
  },
  timerHint: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.primaryInk,
    opacity: 0.75,
    marginTop: 6,
  },
  timerRingWrap: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerRingLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerRingPct: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    color: colors.primaryInk,
  },
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
  },
  softBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  softBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primary,
  },
  section: {
    paddingHorizontal: 18,
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 19,
    color: colors.ink,
  },
  sectionAction: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 13,
    color: colors.ink3,
  },
  membersList: {
    gap: 2,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 10,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  memberInfo: {
    flex: 1,
    gap: 4,
  },
  memberName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  memberTagRow: {
    flexDirection: 'row',
    gap: 4,
  },
  tag: {
    backgroundColor: colors.bgSoft,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tagText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.ink3,
  },
  tagHost: { backgroundColor: colors.bgTint },
  tagHostText: { color: colors.primary },
  tagPaid: { backgroundColor: 'rgba(111,122,74,0.12)' },
  tagPaidText: { color: colors.leaf },
  tagPending: { backgroundColor: colors.bgSoft },
  tagPendingText: { color: colors.ink3 },
  memberRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  memberItemCount: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  memberAmount: {
    fontFamily: fontFamily.display,
    fontSize: 15,
    color: colors.ink,
  },
  summaryCard: {
    marginHorizontal: 18,
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 14,
    gap: 10,
    ...shadow.card,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink3,
  },
  summaryValue: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  summaryValueLeaf: {
    color: colors.leaf,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 2,
  },
  summaryLabelBold: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.ink,
  },
  summaryTotal: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
    backgroundColor: colors.bgPage,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  ghostBtn: {
    flex: 1,
    height: 50,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  primaryBtn: {
    flex: 2,
    height: 50,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  primaryBtnDim: {
    opacity: 0.5,
  },
  primaryBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primaryInk,
    letterSpacing: 0.3,
  },
  addItemToggle: {
    marginHorizontal: 18,
    backgroundColor: colors.bgTint,
    borderRadius: radii.pill,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  addItemToggleText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  addCard: {
    marginHorizontal: 18,
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 12,
    ...shadow.card,
  },
  addCardTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
    marginBottom: 4,
  },
  hintText: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink3,
  },
  errorText: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 13,
    color: colors.error,
  },
  detectedCard: {
    backgroundColor: colors.bgTint,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  detectedStore: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.primary,
    textTransform: 'uppercase',
  },
  detectedTitle: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  optionGroup: { gap: 8 },
  optionLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.ink3,
    letterSpacing: 0.6,
  },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
  },
  optionChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionChipText: { fontFamily: fontFamily.bodySemi, fontSize: 13, color: colors.ink3 },
  optionChipTextActive: { color: colors.primaryInk },
  addBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    ...shadow.cta,
  },
  addBtnDisabled: { backgroundColor: colors.line2 },
  addBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
  closeBtn: {
    marginHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink3,
  },
  checkoutBtn: {
    marginHorizontal: 18,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 16,
    alignItems: 'center',
    ...shadow.cta,
  },
  checkoutBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
  errorTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
    textAlign: 'center',
    marginBottom: 20,
  },
  errorBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  errorBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primaryInk,
  },
});
